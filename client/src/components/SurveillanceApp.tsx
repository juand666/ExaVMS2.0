import { useState, useEffect, useCallback } from "react";
import { ThemeProvider } from "next-themes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import CameraTile from "@/components/CameraTile";
import { 
  SidebarProvider, 
  Sidebar, 
  SidebarContent, 
  SidebarGroup, 
  SidebarGroupContent, 
  SidebarGroupLabel, 
  SidebarMenu, 
  SidebarMenuButton, 
  SidebarMenuItem,
  SidebarTrigger
} from "@/components/ui/sidebar";
import { 
  Server, 
  Camera, 
  Eye, 
  Plus, 
  Settings,
  User,
  LogOut,
  AlertTriangle,
  Video,
  X
} from "lucide-react";
import HostCard from "./HostCard";
import CameraGrid from "./CameraGrid";
import DragDropGrid from "./DragDropGrid";
import AddHostDialog from "./AddHostDialog";
import ThemeToggle from "./ThemeToggle";
import LanguageToggle from "./LanguageToggle";
import StatusIndicator from "./StatusIndicator";
import ServerTree from "./ServerTree";
import AdminSettings from "./AdminSettings";
import HostsPage from "@/pages/HostsPage";
import ViewEditorPage from "@/pages/ViewEditorPage";
import EventsPage from "@/pages/EventsPage";
import RecordingsPage from "@/pages/RecordingsPage";
import { I18nProvider, useI18n } from "@/contexts/I18nContext";
import { useAuth } from "@/contexts/AuthContext";
import { getAllCameras, Hosts as HostsAPI } from "@/lib/api";
import type { Host } from "@shared/schema";
import SystemStatusIndicator from "./SystemStatusIndicator";

const mockViews = [
  { id: '1', name: 'Security Overview', cameraCount: 4, isPublic: false },
  { id: '2', name: 'Parking Monitor', cameraCount: 2, isPublic: true },
  { id: '3', name: 'Perimeter Check', cameraCount: 6, isPublic: false },
];

type ViewType = "dashboard" | "hosts" | "cameras" | "views" | "editor" | "events" | "recordings";

function SurveillanceAppContent() {
  const { t } = useI18n();
  const { user, logout } = useAuth();
  const [hosts, setHosts] = useState<Host[]>([]);
  const [cameras, setCameras] = useState<any[]>([]);
  const [currentView, setCurrentView] = useState<ViewType>("dashboard");
  const [selectedCameras, setSelectedCameras] = useState<Set<string>>(new Set());
  const [isGridEditing, setIsGridEditing] = useState(true);
  const [isGridFullscreen, setIsGridFullscreen] = useState(false);
  const [showAdminSettings, setShowAdminSettings] = useState(false);
  const [maximizedCamera, setMaximizedCamera] = useState<any>(null);

  useEffect(() => {
    loadHostsAndCameras();
  }, []);

  const loadHostsAndCameras = async () => {
    try {
      const [hostsResponse, camerasData] = await Promise.all([
        HostsAPI.list(),
        getAllCameras()
      ]);
      setHosts(hostsResponse.data || []);
      setCameras(camerasData);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };
  
  // Reload data when view changes
  useEffect(() => {
    if (currentView === "dashboard" || currentView === "hosts" || currentView === "cameras") {
      loadHostsAndCameras();
    }
  }, [currentView]);
  
  const onlineHosts = hosts.filter(h => h.enabled).length;
  const totalCameras = cameras.length;
  
  const sidebarStyle = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  };

  const renderMainContent = () => {
    switch (currentView) {
      case "hosts":
        return <HostsPage onDataChange={loadHostsAndCameras} />;
      
      case "cameras":
        return (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold">{t('cameras.title')}</h1>
            <CameraGrid 
              cameras={cameras} 
              title={t('cameras.allAvailable')} 
              draggable={true}
            />
          </div>
        );
      
      case "views":
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">{t('views.title')}</h1>
              <Button onClick={() => setCurrentView("editor")} data-testid="button-create-view">
                <Plus className="w-4 h-4 mr-2" />
                {t('views.createView')}
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mockViews.map((view) => (
                <div key={view.id} className="border rounded-lg p-4 hover-elevate" data-testid={`view-card-${view.id}`}>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold">{view.name}</h3>
                    {view.isPublic && <Badge variant="secondary">{t('views.public')}</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    {view.cameraCount} {t('servers.cameras')}
                  </p>
                  <Button size="sm" className="w-full" data-testid={`button-open-view-${view.id}`}>
                    <Eye className="w-4 h-4 mr-2" />
                    {t('views.openView')}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        );
      
      case "editor":
        return <ViewEditorPage />;
      
      case "events":
        return <EventsPage />;
      
      case "recordings":
        return <RecordingsPage />;
      
      default:
        return (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold">{t('dashboard.title')}</h1>
            
            {/* Status Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{t('dashboard.activeServers')}</p>
                    <p className="text-2xl font-bold">{onlineHosts}/{hosts.length}</p>
                  </div>
                  <Server className="w-8 h-8 text-muted-foreground" />
                </div>
              </div>
              
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{t('dashboard.totalCameras')}</p>
                    <p className="text-2xl font-bold">{totalCameras}</p>
                  </div>
                  <Camera className="w-8 h-8 text-muted-foreground" />
                </div>
              </div>
              
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{t('dashboard.activeViews')}</p>
                    <p className="text-2xl font-bold">{mockViews.length}</p>
                  </div>
                  <Eye className="w-8 h-8 text-muted-foreground" />
                </div>
              </div>
            </div>
            
            {/* Main Camera Grid with Drag & Drop */}
            <DragDropGrid 
              cameras={cameras} 
              title={t('dashboard.liveTitle')} 
              editable={true}
              isEditing={isGridEditing}
              onEditingChange={setIsGridEditing}
              onSave={() => console.log('View saved')}
              onShare={() => console.log('View shared')}
              onAddCamera={() => console.log('Add camera')}
              onCameraPlay={handleCameraPlay}
              onCameraMaximize={handleCameraMaximize}
              onFullscreen={handleGridFullscreen}
              isFullscreen={isGridFullscreen}
            />
          </div>
        );
    }
  };

  const handleCameraPlay = (camera: any) => {
    console.log('Camera play requested:', camera.cameraName);
    // The DragDropGrid handles adding the camera to the grid automatically
  };

  const handleCameraMaximize = (camera: any) => {
    console.log('Camera maximize requested:', camera.cameraName);
    setMaximizedCamera(camera);
  };

  const handleCloseMaximizedCamera = () => {
    setMaximizedCamera(null);
  };

  const handleGridFullscreen = () => {
    setIsGridFullscreen(!isGridFullscreen);
  };

  const handleHostDoubleClick = useCallback((hostId: string) => {
    console.log('Host double-clicked, adding all cameras:', hostId);
    
    // Obtener todas las cámaras del host
    const hostCameras = cameras.filter(camera => camera.hostId === hostId);
    
    // Agregar todas las cámaras del host a la selección
    const newSelected = new Set(selectedCameras);
    hostCameras.forEach(camera => {
      const cameraKey = `${hostId}-${camera.id}`;
      newSelected.add(cameraKey);
    });
    
    setSelectedCameras(newSelected);
    
    // Mostrar mensaje de confirmación
    console.log(`Added ${hostCameras.length} cameras from host ${hostId} to selection`);
  }, [cameras, selectedCameras]);

  return (
    <ThemeProvider attribute="class" defaultTheme="dark">
      <SidebarProvider style={sidebarStyle as React.CSSProperties}>
        <div className="flex h-screen w-full">
          <Sidebar>
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupLabel>{t('sidebar.surveillanceSystem')}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setCurrentView("dashboard")}
                        data-testid="nav-dashboard"
                      >
                        <Eye className="w-4 h-4" />
                        <span>{t('nav.dashboard')}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setCurrentView("hosts")}
                        data-testid="nav-hosts"
                      >
                        <Server className="w-4 h-4" />
                        <span>{t('nav.hosts')}</span>
                        <Badge variant="outline" className="ml-auto">
                          {hosts.length}
                        </Badge>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setCurrentView("cameras")}
                        data-testid="nav-cameras"
                      >
                        <Camera className="w-4 h-4" />
                        <span>{t('nav.cameras')}</span>
                        <Badge variant="outline" className="ml-auto">
                          {totalCameras}
                        </Badge>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setCurrentView("views")}
                        data-testid="nav-views"
                      >
                        <Eye className="w-4 h-4" />
                        <span>{t('nav.views')}</span>
                        <Badge variant="outline" className="ml-auto">
                          {mockViews.length}
                        </Badge>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setCurrentView("events")}
                        data-testid="nav-events"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        <span>{t('nav.events')}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setCurrentView("recordings")}
                        data-testid="nav-recordings"
                      >
                        <Video className="w-4 h-4" />
                        <span>{t('nav.recordings')}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setShowAdminSettings(true)}
                        data-testid="nav-settings"
                      >
                        <Settings className="w-4 h-4" />
                        <span>{t('admin.settings')}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
              
              {/* Server Tree */}
              <SidebarGroup>
                <SidebarGroupLabel>{t('sidebar.serversAndCameras')}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <ServerTree 
                    hosts={hosts.map(host => ({
                      id: host.id,
                      name: host.name,
                      status: host.enabled ? 'online' as const : 'offline' as const,
                      cameras: cameras.filter(camera => camera.hostId === host.id).map(camera => ({
                        id: camera.id,
                        name: camera.cameraName,
                        status: camera.status,
                        kind: camera.kind
                      }))
                    }))}
                    selectedCameras={selectedCameras}
                    onCameraSelect={(hostId, cameraId) => {
                      const cameraKey = `${hostId}-${cameraId}`;
                      const newSelected = new Set(selectedCameras);
                      if (newSelected.has(cameraKey)) {
                        newSelected.delete(cameraKey);
                      } else {
                        newSelected.add(cameraKey);
                      }
                      setSelectedCameras(newSelected);
                    }}
                    onHostDoubleClick={handleHostDoubleClick}
                  />
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
          </Sidebar>
          
          <div className="flex flex-col flex-1">
            {/* Header */}
            <header className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-4">
                <SidebarTrigger data-testid="button-sidebar-toggle" />
                <h1 className="text-lg font-semibold">{t('header.title')}</h1>
              </div>
              
              <div className="flex items-center gap-2">
                <SystemStatusIndicator />
                <div className="flex items-center gap-2 text-sm">
                  <User className="w-4 h-4" />
                  <span>{user?.username}</span>
                  {user?.isAdmin && <Badge variant="secondary">Admin</Badge>}
                </div>
                <LanguageToggle />
                <ThemeToggle />
                <Button 
                  variant="ghost" 
                  size="icon"
                  data-testid="button-settings"
                >
                  <Settings className="w-4 h-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={logout}
                  data-testid="button-logout"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            </header>
            
            {/* Main Content */}
            <main className="flex-1 overflow-auto p-6">
              {showAdminSettings ? (
                <AdminSettings onClose={() => setShowAdminSettings(false)} />
              ) : (
                renderMainContent()
              )}
            </main>
          </div>
        </div>
      </SidebarProvider>

      {/* Maximized Camera Modal */}
      {maximizedCamera && (
        <div className="fixed inset-0 z-50 bg-black">
          <div className="relative w-full h-full">
            <Button
              variant="outline"
              size="icon"
              className="absolute top-4 right-4 z-10"
              onClick={handleCloseMaximizedCamera}
            >
              <X className="h-4 w-4" />
            </Button>
            <div className="w-full h-full">
              <CameraTile
                {...maximizedCamera}
                isMaximized={true}
                onMaximize={handleCloseMaximizedCamera}
                autoPlay={true}
              />
            </div>
          </div>
        </div>
      )}
    </ThemeProvider>
  );
}

export default function SurveillanceApp() {
  return (
    <I18nProvider defaultLocale="en">
      <SurveillanceAppContent />
    </I18nProvider>
  );
}