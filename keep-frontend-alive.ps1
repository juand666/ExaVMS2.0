# Script para mantener el frontend funcionando automáticamente
# Ejecutar con: .\keep-frontend-alive.ps1

Write-Host "=== Monitor de Frontend ExaVMS ===" -ForegroundColor Cyan
Write-Host "Monitoreando frontend en http://localhost:8899" -ForegroundColor Yellow
Write-Host "Presiona Ctrl+C para detener..." -ForegroundColor Gray

$frontendJob = $null

function Start-Frontend {
    Write-Host "$(Get-Date -Format 'HH:mm:ss') - Iniciando frontend..." -ForegroundColor Yellow

    $frontendJob = Start-Job -ScriptBlock {
        try {
            Set-Location $using:PWD
            & npx vite --port 8899 --host
        } catch {
            Write-Host "Error iniciando frontend: $_" -ForegroundColor Red
        }
    }
}

function Check-Frontend {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:8899" -Method GET -TimeoutSec 3 -UseBasicParsing -ErrorAction Stop
        return $response.StatusCode -eq 200
    } catch {
        return $false
    }
}

# Iniciar frontend inicialmente
Start-Frontend

# Monitoreo continuo
try {
    while ($true) {
        if (-not (Check-Frontend)) {
            Write-Host "$(Get-Date -Format 'HH:mm:ss') - Frontend caído, reiniciando..." -ForegroundColor Red

            # Detener job anterior si existe
            if ($frontendJob) {
                Stop-Job $frontendJob -ErrorAction SilentlyContinue
                Remove-Job $frontendJob -ErrorAction SilentlyContinue
            }

            # Reiniciar
            Start-Frontend
        }

        Start-Sleep -Seconds 10
    }
} finally {
    Write-Host "`nDeteniendo frontend..." -ForegroundColor Yellow
    if ($frontendJob) {
        Stop-Job $frontendJob -ErrorAction SilentlyContinue
        Remove-Job $frontendJob -ErrorAction SilentlyContinue
    }
    taskkill /F /IM node.exe /T 2>$null | Out-Null
    Write-Host "✅ Frontend detenido" -ForegroundColor Green
}