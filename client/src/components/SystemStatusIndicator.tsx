import React, { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Camera, Server, Wifi, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface SystemStatus {
  rtsp: 'online' | 'offline' | 'checking' | 'limited';
  vms: 'online' | 'offline' | 'checking';
  rtspInfo?: {
    maxStreams: number;
    activeStreams: number;
    availableSlots: number;
  };
}

export default function SystemStatusIndicator() {
  const [status, setStatus] = useState<SystemStatus>({
    rtsp: 'checking',
    vms: 'checking'
  });

  const checkServiceStatus = async (url: string, service: 'rtsp' | 'vms') => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // Aumentar timeout a 5 segundos

      const response = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Cache-Control': 'no-cache',
        }
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        if (service === 'rtsp') {
          // Para RTSP, obtener información adicional del sistema
          const statusData = await response.json();
          const systemInfo = statusData._system;

          if (systemInfo) {
            setStatus(prev => ({
              ...prev,
              rtsp: systemInfo.availableSlots === 0 ? 'limited' : 'online',
              rtspInfo: {
                maxStreams: systemInfo.max_active_streams,
                activeStreams: systemInfo.current_active_streams,
                availableSlots: systemInfo.available_slots
              }
            }));
          } else {
            setStatus(prev => ({ ...prev, rtsp: 'online' }));
          }
        } else {
          // Para VMS, solo marcar online
          setStatus(prev => ({ ...prev, [service]: 'online' }));
        }
      } else {
        // Solo marcar como offline si es un error real (no 401 para auth)
        if (service === 'vms' && response.status === 401) {
          // Para VMS, 401 significa no autenticado, pero el servicio está online
          setStatus(prev => ({ ...prev, [service]: 'online' }));
        } else {
          setStatus(prev => ({ ...prev, [service]: 'offline' }));
        }
      }
    } catch (error) {
      // No marcar como offline inmediatamente, dar más oportunidades
      console.warn(`Error checking ${service} status:`, error);
      // Solo marcar como offline después de múltiples fallos consecutivos
      setStatus(prev => {
        const currentStatus = prev[service];
        if (currentStatus === 'online') {
          // Si estaba online, marcar como checking primero
          return { ...prev, [service]: 'checking' };
        } else if (currentStatus === 'checking') {
          // Si ya estaba checking, entonces marcar offline
          return { ...prev, [service]: 'offline' };
        }
        return prev;
      });
    }
  };

  useEffect(() => {
    // Check RTSP proxy status
    checkServiceStatus('http://localhost:9701/api/rtsp/status', 'rtsp');

    // Check VMS server status (ping a simple endpoint)
    checkServiceStatus('/api/auth/me', 'vms');

    // Check every 10 seconds for better responsiveness
    const interval = setInterval(() => {
      checkServiceStatus('http://localhost:9701/api/rtsp/status', 'rtsp');
      checkServiceStatus('/api/auth/me', 'vms');
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (serviceStatus: 'online' | 'offline' | 'checking' | 'limited') => {
    switch (serviceStatus) {
      case 'online': return 'text-green-500';
      case 'offline': return 'text-red-500';
      case 'checking': return 'text-yellow-500 animate-pulse';
      case 'limited': return 'text-orange-500 animate-pulse';
      default: return 'text-gray-500';
    }
  };

  const getStatusIcon = (serviceStatus: 'online' | 'offline' | 'checking' | 'limited') => {
    switch (serviceStatus) {
      case 'online': return <Wifi className="w-3 h-3" />;
      case 'offline': return <WifiOff className="w-3 h-3" />;
      case 'checking': return <div className="w-3 h-3 border border-current rounded-full animate-spin border-t-transparent" />;
      case 'limited': return <div className="w-3 h-3 border border-current rounded-full animate-pulse bg-current" />;
      default: return <WifiOff className="w-3 h-3" />;
    }
  };

  return (
    <div className="flex items-center gap-3 px-3 py-1 bg-muted/30 rounded-md border">
      {/* RTSP Status */}
      <div className="flex items-center gap-1">
        <Camera className={cn("w-4 h-4", getStatusColor(status.rtsp))} />
        <span className="text-xs font-medium">RTSP</span>
        {getStatusIcon(status.rtsp)}
        {status.rtspInfo && (
          <span className="text-xs text-muted-foreground ml-1">
            {status.rtspInfo.activeStreams}/{status.rtspInfo.maxStreams}
          </span>
        )}
      </div>

      {/* VMS Status */}
      <div className="flex items-center gap-1">
        <Server className={cn("w-4 h-4", getStatusColor(status.vms))} />
        <span className="text-xs font-medium">VMS</span>
        {getStatusIcon(status.vms)}
      </div>

      {/* Status tooltip/info */}
      {status.rtsp === 'limited' && status.rtspInfo && (
        <div className="text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded border">
          Límite alcanzado: {status.rtspInfo.activeStreams}/{status.rtspInfo.maxStreams} streams
        </div>
      )}
    </div>
  );
}