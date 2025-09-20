# Script para iniciar servicios ExaVMS de manera robusta
# Ejecutar con: .\start-services.ps1

Write-Host "=== Iniciando Servicios ExaVMS ===" -ForegroundColor Cyan

# Función para verificar si un puerto está en uso
function Test-Port {
    param([int]$Port)
    $connection = Test-NetConnection -ComputerName localhost -Port $Port -WarningAction SilentlyContinue
    return $connection.TcpTestSucceeded
}

# Función para esperar a que un servicio esté disponible
function Wait-ForService {
    param([string]$Url, [string]$ServiceName, [int]$Timeout = 30)

    Write-Host "Esperando $ServiceName..." -ForegroundColor Yellow
    $startTime = Get-Date

    while ((Get-Date) - $startTime).TotalSeconds -lt $Timeout) {
        try {
            $response = Invoke-WebRequest -Uri $Url -Method GET -TimeoutSec 2 -UseBasicParsing -ErrorAction Stop
            if ($response.StatusCode -eq 200 -or $response.StatusCode -eq 401) {
                Write-Host "✅ $ServiceName listo!" -ForegroundColor Green
                return $true
            }
        } catch {
            # Ignorar errores de conexión
        }
        Start-Sleep -Seconds 1
    }

    Write-Host "❌ Timeout esperando $ServiceName" -ForegroundColor Red
    return $false
}

# 1. Verificar y detener procesos existentes
Write-Host "`n--- Limpiando procesos existentes ---" -ForegroundColor Yellow
taskkill /F /IM node.exe /T 2>$null | Out-Null
taskkill /F /IM python.exe /T 2>$null | Out-Null

# 2. Verificar servicios Docker
Write-Host "`n--- Verificando servicios Docker ---" -ForegroundColor Yellow
$dockerRunning = docker ps --format "{{.Names}}" | Select-String -Pattern "exavms20"
if (-not $dockerRunning) {
    Write-Host "Iniciando servicios Docker..." -ForegroundColor Yellow
    docker compose up -d
    Start-Sleep -Seconds 10
}

# 3. Iniciar frontend
Write-Host "`n--- Iniciando frontend ---" -ForegroundColor Yellow
$frontendJob = Start-Job -ScriptBlock {
    try {
        Set-Location $using:PWD
        & npx vite --port 8899 --host 2>$null
    } catch {
        Write-Host "Error iniciando frontend: $_" -ForegroundColor Red
    }
}

# 4. Esperar a que los servicios estén disponibles
Write-Host "`n--- Verificando disponibilidad de servicios ---" -ForegroundColor Yellow

$rtspReady = Wait-ForService -Url "http://localhost:9701/api/rtsp/status" -ServiceName "RTSP Proxy"
$apiReady = Wait-ForService -Url "http://localhost:9700/api/auth/me" -ServiceName "API Server"
$frontendReady = Wait-ForService -Url "http://localhost:8899" -ServiceName "Frontend"

# 5. Resumen final
Write-Host "`n=== Estado Final ===" -ForegroundColor Cyan
Write-Host "RTSP Proxy: $(if ($rtspReady) { '✅ OK' } else { '❌ FAIL' })"
Write-Host "API Server: $(if ($apiReady) { '✅ OK' } else { '❌ FAIL' })"
Write-Host "Frontend: $(if ($frontendReady) { '✅ OK' } else { '❌ FAIL' })"

if ($rtspReady -and $apiReady -and $frontendReady) {
    Write-Host "`n🎉 ¡Todos los servicios iniciados correctamente!" -ForegroundColor Green
    Write-Host "Accede a la aplicación en: http://localhost:8899" -ForegroundColor Cyan

    # Mantener el script corriendo para monitorear
    Write-Host "`nPresiona Ctrl+C para detener todos los servicios..." -ForegroundColor Yellow
    try {
        while ($true) {
            Start-Sleep -Seconds 30

            # Verificación periódica rápida
            try {
                $frontendCheck = Invoke-WebRequest -Uri "http://localhost:8899" -Method GET -TimeoutSec 2 -UseBasicParsing -ErrorAction Stop
                if ($frontendCheck.StatusCode -ne 200) {
                    Write-Host "⚠️  Frontend parece tener problemas" -ForegroundColor Yellow
                }
            } catch {
                Write-Host "❌ Frontend no responde, reiniciando..." -ForegroundColor Red
                Stop-Job $frontendJob -ErrorAction SilentlyContinue
                Remove-Job $frontendJob -ErrorAction SilentlyContinue

                $frontendJob = Start-Job -ScriptBlock {
                    try {
                        Set-Location $using:PWD
                        & npx vite --port 8899 --host 2>$null
                    } catch {
                        Write-Host "Error reiniciando frontend: $_" -ForegroundColor Red
                    }
                }
            }
        }
    } finally {
        Write-Host "`n--- Deteniendo servicios ---" -ForegroundColor Yellow
        Stop-Job $frontendJob -ErrorAction SilentlyContinue
        Remove-Job $frontendJob -ErrorAction SilentlyContinue
        taskkill /F /IM node.exe /T 2>$null | Out-Null
        Write-Host "✅ Servicios detenidos" -ForegroundColor Green
    }
} else {
    Write-Host "`n❌ Error: No se pudieron iniciar todos los servicios" -ForegroundColor Red
    Write-Host "Revisa los logs de Docker con: docker compose logs" -ForegroundColor Yellow

    # Limpiar job si existe
    if ($frontendJob) {
        Stop-Job $frontendJob -ErrorAction SilentlyContinue
        Remove-Job $frontendJob -ErrorAction SilentlyContinue
    }
}