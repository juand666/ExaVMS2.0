# Script de monitoreo para servicios ExaVMS
# Ejecutar con: .\monitor-services.ps1

Write-Host "=== Monitor de Servicios ExaVMS ===" -ForegroundColor Cyan

function Test-Service {
    param(
        [string]$Url,
        [string]$ServiceName
    )

    try {
        $response = Invoke-WebRequest -Uri $Url -Method GET -TimeoutSec 5 -UseBasicParsing
        if ($response.StatusCode -eq 200) {
            Write-Host "✅ $ServiceName - OK" -ForegroundColor Green
            return $true
        } else {
            Write-Host "❌ $ServiceName - Error $($response.StatusCode)" -ForegroundColor Red
            return $false
        }
    } catch {
        Write-Host "❌ $ServiceName - No responde" -ForegroundColor Red
        return $false
    }
}

function Get-NodeMemoryUsage {
    try {
        $nodeProcess = Get-Process -Name "node" -ErrorAction SilentlyContinue | Where-Object {
            $_.CommandLine -like "*vite*" -or $_.CommandLine -like "*8899*"
        } | Select-Object -First 1

        if ($nodeProcess) {
            $memoryMB = [math]::Round($nodeProcess.WorkingSet64 / 1MB, 2)
            return $memoryMB
        }
    } catch {
        # Ignorar errores
    }
    return 0
}

function Restart-Frontend {
    Write-Host "🔄 Reiniciando servidor frontend..." -ForegroundColor Yellow

    # Detener procesos existentes
    taskkill /F /IM node.exe /T 2>$null | Out-Null

    # Pequeña pausa para liberar recursos
    Start-Sleep -Seconds 2

    # Iniciar nuevo servidor con límites de memoria
    $env:NODE_OPTIONS = "--max-old-space-size=4096"
    Start-Job -ScriptBlock {
        try {
            Set-Location $using:PWD
            & npx vite --port 8899 --host --force 2>$null
        } catch {
            Write-Host "Error iniciando frontend: $_" -ForegroundColor Red
        }
    } | Out-Null

    # Limpiar variable de entorno
    Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue

    Start-Sleep -Seconds 5
}

function Get-RTSPMetrics {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:9701/api/rtsp/status" -Method GET -TimeoutSec 5 -UseBasicParsing
        if ($response.StatusCode -eq 200) {
            $status = $response.Content | ConvertFrom-Json
            
            # Extraer métricas del sistema
            $systemInfo = $status.'_system'
            $totalCameras = ($status.PSObject.Properties | Where-Object { $_.Name -ne '_system' }).Count
            $activeStreams = ($status.PSObject.Properties | Where-Object { $_.Name -ne '_system' -and $status.($_.Name).is_streaming }).Count
            
            return @{
                TotalCameras = $totalCameras
                ActiveStreams = $activeStreams
                MaxStreams = $systemInfo.max_active_streams
                AvailableSlots = $systemInfo.available_slots
                UtilizationPercent = if ($systemInfo.max_active_streams -gt 0) { 
                    [math]::Round(($activeStreams / $systemInfo.max_active_streams) * 100, 1) 
                } else { 0 }
                Status = "OK"
            }
        }
    } catch {
        return @{
            TotalCameras = 0
            ActiveStreams = 0
            MaxStreams = 0
            AvailableSlots = 0
            UtilizationPercent = 0
            Status = "ERROR"
        }
    }
}

# Verificar servicios Docker
Write-Host "`n--- Verificando servicios Docker ---" -ForegroundColor Yellow
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# Verificar conectividad y métricas detalladas
Write-Host "`n--- Verificando conectividad y métricas ---" -ForegroundColor Yellow

$rtspOk = Test-Service -Url "http://localhost:9701/api/rtsp/status" -ServiceName "RTSP Proxy"
$apiOk = Test-Service -Url "http://localhost:9700/api/health" -ServiceName "API Server"
$frontendOk = Test-Service -Url "http://localhost:8899" -ServiceName "Frontend"

# Obtener métricas detalladas del RTSP proxy
$rtspMetrics = Get-RTSPMetrics
if ($rtspMetrics.Status -eq "OK") {
    Write-Host "RTSP Metrics:" -ForegroundColor Cyan
    Write-Host "  Cámaras totales: $($rtspMetrics.TotalCameras)" -ForegroundColor White
    Write-Host "  Streams activos: $($rtspMetrics.ActiveStreams)/$($rtspMetrics.MaxStreams)" -ForegroundColor $(if ($rtspMetrics.ActiveStreams -gt ($rtspMetrics.MaxStreams * 0.8)) { "Red" } elseif ($rtspMetrics.ActiveStreams -gt ($rtspMetrics.MaxStreams * 0.5)) { "Yellow" } else { "Green" })
    Write-Host "  Utilización: $($rtspMetrics.UtilizationPercent)%" -ForegroundColor $(if ($rtspMetrics.UtilizationPercent -gt 80) { "Red" } elseif ($rtspMetrics.UtilizationPercent -gt 50) { "Yellow" } else { "Green" })
    Write-Host "  Slots disponibles: $($rtspMetrics.AvailableSlots)" -ForegroundColor $(if ($rtspMetrics.AvailableSlots -eq 0) { "Red" } elseif ($rtspMetrics.AvailableSlots -lt 10) { "Yellow" } else { "Green" })
    
    # Alertas avanzadas
    if ($rtspMetrics.UtilizationPercent -gt 90) {
        Write-Host "  ⚠️  ALERTA: Utilización muy alta del RTSP proxy!" -ForegroundColor Red
    } elseif ($rtspMetrics.AvailableSlots -eq 0) {
        Write-Host "  🚨 ALERTA: No hay slots disponibles para nuevas cámaras!" -ForegroundColor Red
    }
} else {
    Write-Host "RTSP Metrics: No disponibles" -ForegroundColor Red
}

# Verificar uso de memoria del frontend
$nodeMemory = Get-NodeMemoryUsage
if ($nodeMemory -gt 0) {
    Write-Host "Memoria Node.js: ${nodeMemory}MB" -ForegroundColor $(if ($nodeMemory -gt 3000) { "Red" } elseif ($nodeMemory -gt 2000) { "Yellow" } else { "Green" })

    # Reiniciar si usa más de 3.5GB
    if ($nodeMemory -gt 3500) {
        Write-Host "Memoria alta detectada (${nodeMemory}MB), reiniciando frontend..." -ForegroundColor Red
        Restart-Frontend
        $frontendOk = Test-Service -Url "http://localhost:8899" -ServiceName "Frontend (reiniciado)"
    }
}

# Reiniciar frontend si es necesario
if (-not $frontendOk) {
    Write-Host "`n--- Reiniciando servicios ---" -ForegroundColor Yellow
    Restart-Frontend

    # Verificar nuevamente
    $frontendOk = Test-Service -Url "http://localhost:8899" -ServiceName "Frontend (restarted)"
}

# Obtener métricas RTSP
$rtspMetrics = Get-RTSPMetrics
Write-Host "`n--- Métricas RTSP Proxy ---" -ForegroundColor Yellow
Write-Host "Cámaras Totales: $($rtspMetrics.TotalCameras)"
Write-Host "Streams Activos: $($rtspMetrics.ActiveStreams)"
Write-Host "Máx. Streams: $($rtspMetrics.MaxStreams)"
Write-Host "Slots Disponibles: $($rtspMetrics.AvailableSlots)"
Write-Host "Utilización: $($rtspMetrics.UtilizationPercent)%"
Write-Host "Estado: $($rtspMetrics.Status)"

Write-Host "`n=== Resumen ===" -ForegroundColor Cyan
Write-Host "RTSP Proxy: $(if ($rtspOk) { '✅ OK' } else { '❌ FAIL' })"
Write-Host "API Server: $(if ($apiOk) { '✅ OK' } else { '❌ FAIL' })"
Write-Host "Frontend: $(if ($frontendOk) { '✅ OK' } else { '❌ FAIL' })"

if ($rtspOk -and $apiOk -and $frontendOk) {
    Write-Host "`n🎉 Todos los servicios funcionando correctamente!" -ForegroundColor Green
} else {
    Write-Host "`n⚠️  Algunos servicios requieren atención." -ForegroundColor Yellow
}