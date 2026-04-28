# AI Lead Manager - Complete Startup Script
# Location: C:\Users\KIDDIES CLOUDS\ai-lead-manager\startup.ps1
param(
    [switch]$Setup,
    [switch]$Clean
)

$ErrorActionPreference = "Stop"

function Write-Step {
    param($message)
    Write-Host ""
    Write-Host "═══════════════════════════════════════════" -ForegroundColor Cyan
    Write-Host "  $message" -ForegroundColor White
    Write-Host "═══════════════════════════════════════════" -ForegroundColor Cyan
    Write-Host ""
}

function Write-Success {
    param($message)
    Write-Host "SUCCESS: $message" -ForegroundColor Green
}

function Write-Error-Custom {
    param($message)
    Write-Host "ERROR: $message" -ForegroundColor Red
}

function Write-Info {
    param($message)
    Write-Host "INFO: $message" -ForegroundColor Cyan
}

Set-Location "C:\Users\KIDDIES CLOUDS\ai-lead-manager"

if ($Clean) {
    Write-Step "CLEANING PROJECT"

    Write-Host "Stopping Docker containers..." -ForegroundColor Yellow
    docker-compose down -v

    Write-Host "Removing node_modules..." -ForegroundColor Yellow
    if (Test-Path "node_modules") { Remove-Item -Recurse -Force "node_modules" }
    if (Test-Path "apps\api\node_modules") { Remove-Item -Recurse -Force "apps\api\node_modules" }
    if (Test-Path "apps\web\node_modules") { Remove-Item -Recurse -Force "apps\web\node_modules" }

    Write-Host "Removing build files..." -ForegroundColor Yellow
    if (Test-Path "apps\api\dist") { Remove-Item -Recurse -Force "apps\api\dist" }
    if (Test-Path "apps\web\.next") { Remove-Item -Recurse -Force "apps\web\.next" }

    Write-Success "Project cleaned!"
    Write-Host ""
    Write-Host "Run with -Setup to reinstall everything" -ForegroundColor Cyan
    exit 0
}

if ($Setup) {
    Write-Step "FIRST-TIME SETUP"

    Write-Step "Installing Dependencies"

    Write-Info "Installing root dependencies..."
    pnpm install
    Write-Success "Root dependencies installed"

    Write-Info "Installing API dependencies..."
    Set-Location apps\api
    pnpm install
    Write-Success "API dependencies installed"

    Write-Info "Installing Web dependencies..."
    Set-Location ..\web
    pnpm install
    Write-Success "Web dependencies installed"

    Set-Location ..\..

    Write-Step "Environment Configuration"

    if (-not (Test-Path .env)) {
        Write-Error-Custom ".env file not found!"
        Write-Host "Creating from template..." -ForegroundColor Yellow
        Copy-Item .env.example .env

        Write-Host ""
        Write-Host "IMPORTANT: Please edit .env file with your values." -ForegroundColor Yellow
        Write-Host ""
        Write-Host "Press any key to open .env file..." -ForegroundColor Cyan
        $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
        code .env
        exit 1
    }

    Write-Success ".env file exists"

    Write-Step "Starting Docker Services"

    Write-Info "Starting PostgreSQL and Redis..."
    docker-compose up -d

    Write-Info "Waiting for services to be ready (15 seconds)..."
    Start-Sleep -Seconds 15

    $postgres = docker ps | Select-String "lead-manager-db"
    $redis = docker ps | Select-String "lead-manager-redis"

    if ($postgres -and $redis) {
        Write-Success "PostgreSQL is running"
        Write-Success "Redis is running"
    } else {
        Write-Error-Custom "Docker containers failed to start"
        Write-Host "Check logs: docker-compose logs" -ForegroundColor Yellow
        exit 1
    }

    Write-Step "Setting Up Database"

    Set-Location apps\api

    Write-Info "Generating Prisma client..."
    npx prisma generate
    Write-Success "Prisma client generated"

    Write-Info "Running database migrations..."
    npx prisma migrate dev --name init
    Write-Success "Database migrated"

    Write-Info "Seeding database..."
    npx tsx prisma/seed.ts
    Write-Success "Database seeded"

    Set-Location ..\..

    Write-Step "Setup Complete"
    Write-Host ""
    Write-Host "Run this script without -Setup to start the project" -ForegroundColor Cyan
    exit 0
}

Write-Step "Starting AI Lead Manager"

Write-Info "Checking Docker..."
try {
    docker ps | Out-Null
    Write-Success "Docker is running"
} catch {
    Write-Error-Custom "Docker is not running"
    Write-Host "Please start Docker Desktop." -ForegroundColor Yellow
    exit 1
}

Write-Info "Starting Docker services..."
docker-compose up -d

Start-Sleep -Seconds 5

$postgres = docker ps | Select-String "lead-manager-db"
$redis = docker ps | Select-String "lead-manager-redis"

if (-not $postgres -or -not $redis) {
    Write-Error-Custom "Services not ready"
    exit 1
}

Write-Step "Starting Development Servers"

Write-Info "Starting API server..."
Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\KIDDIES CLOUDS\ai-lead-manager\apps\api'; Write-Host 'API Server Starting...'; pnpm dev"

Start-Sleep -Seconds 3

Write-Info "Starting Background Worker..."
Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\KIDDIES CLOUDS\ai-lead-manager\apps\api'; Write-Host 'Worker Starting...'; pnpm worker"

Start-Sleep -Seconds 3

Write-Info "Starting Frontend..."
Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\KIDDIES CLOUDS\ai-lead-manager\apps\web'; Write-Host 'Frontend Starting...'; pnpm dev"

Write-Step "All Services Started"

Write-Host "Frontend:  http://localhost:3000"
Write-Host "API:       http://localhost:4000"
Write-Host "Health:    http://localhost:4000/health"

Start-Sleep -Seconds 3
Start-Process "http://localhost:3000"
