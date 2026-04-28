# AI Lead Manager - Native Windows Startup
# No Docker Required!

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
    Write-Host "✅ $message" -ForegroundColor Green
}

function Write-Error-Custom {
    param($message)
    Write-Host "❌ $message" -ForegroundColor Red
}

function Write-Info {
    param($message)
    Write-Host "ℹ️  $message" -ForegroundColor Cyan
}

# PostgreSQL path
$psqlPath = "C:\Program Files\PostgreSQL\16\bin\psql.exe"

# Go to project root
Set-Location "C:\Users\KIDDIES CLOUDS\ai-lead-manager"

if ($Clean) {
    Write-Step "CLEANING PROJECT"
    
    Write-Host "Removing node_modules..." -ForegroundColor Yellow
    if (Test-Path "node_modules") { Remove-Item -Recurse -Force "node_modules" }
    if (Test-Path "apps\api\node_modules") { Remove-Item -Recurse -Force "apps\api\node_modules" }
    if (Test-Path "apps\web\node_modules") { Remove-Item -Recurse -Force "apps\web\node_modules" }
    
    Write-Host "Removing build files..." -ForegroundColor Yellow
    if (Test-Path "apps\api\dist") { Remove-Item -Recurse -Force "apps\api\dist" }
    if (Test-Path "apps\web\dist") { Remove-Item -Recurse -Force "apps\web\dist" }
    if (Test-Path "apps\web\.next") { Remove-Item -Recurse -Force "apps\web\.next" }
    
    Write-Success "Project cleaned!"
    exit 0
}

Write-Step "🚀 AI Lead Manager (Native Mode)"

# Test PostgreSQL connection directly (skip Windows service check)
Write-Info "Checking PostgreSQL connection..."
try {
    if (-not (Test-Path $psqlPath)) {
        Write-Error-Custom "psql.exe not found at: $psqlPath"
        Write-Host "Please verify your PostgreSQL installation path" -ForegroundColor Yellow
        exit 1
    }
    
    $env:PGPASSWORD = "postgres"
    $result = & $psqlPath -U postgres -h localhost -p 5432 -d postgres -c "SELECT 1;" 2>&1
    $env:PGPASSWORD = $null
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "PostgreSQL is running and accepting connections (port 5432)"
    } else {
        Write-Error-Custom "Cannot connect to PostgreSQL on port 5432"
        Write-Host "Error: $result" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "To start PostgreSQL manually, run:" -ForegroundColor Yellow
        Write-Host "& 'C:\Program Files\PostgreSQL\16\bin\pg_ctl.exe' -D 'C:\Program Files\PostgreSQL\16\data' start" -ForegroundColor Gray
        exit 1
    }
} catch {
    Write-Error-Custom "PostgreSQL connection failed: $_"
    Write-Host "Make sure PostgreSQL is running on port 5432" -ForegroundColor Yellow
    exit 1
}

# Check Redis
Write-Info "Checking Redis..."
try {
    $redisService = Get-Service Redis -ErrorAction SilentlyContinue
    if ($redisService -and $redisService.Status -eq 'Running') {
        Write-Success "Redis is running"
    } else {
        Write-Info "Redis service status: $($redisService.Status)"
        Write-Host "Checking if Redis is actually responding..." -ForegroundColor Yellow
    }
} catch {
    Write-Info "Redis service not found, checking connection..."
}

# Test Redis connection
Write-Info "Testing Redis connection..."
try {
    $redisCliLocations = @(
        "C:\Program Files\Redis\redis-cli.exe",
        "C:\Redis\redis-cli.exe",
        (Get-Command redis-cli -ErrorAction SilentlyContinue).Source
    )
    
    $redisCliPath = $redisCliLocations | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
    
    if ($redisCliPath) {
        $result = & $redisCliPath ping 2>&1
        if ($result -match "PONG") {
            Write-Success "Redis connection verified"
        } else {
            Write-Error-Custom "Redis not responding"
            Write-Host "Please start Redis manually" -ForegroundColor Yellow
            exit 1
        }
    } else {
        Write-Error-Custom "redis-cli not found"
        Write-Host "Install from: https://github.com/tporadowski/redis/releases" -ForegroundColor Yellow
        exit 1
    }
} catch {
    Write-Error-Custom "Cannot connect to Redis: $_"
    exit 1
}

if ($Setup) {
    Write-Step "🎯 FIRST-TIME SETUP"
    
    Write-Step "📦 Installing Dependencies"
    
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
    
    Write-Step "🔐 Environment Configuration"
    
    if (-not (Test-Path .env)) {
        Write-Error-Custom ".env file not found!"
        Write-Host "Creating from template..." -ForegroundColor Yellow
        Copy-Item .env.example .env
        Write-Host ""
        Write-Host "Please edit .env file and run setup again" -ForegroundColor Yellow
        code .env
        exit 1
    }
    
    Write-Success ".env file exists"
    
    Write-Step "🗄️  Setting Up Database"
    
    Set-Location apps\api
    
    Write-Info "Generating Prisma client..."
    npx prisma generate
    Write-Success "Prisma client generated"
    
    Write-Info "Running database migrations..."
    npx prisma migrate dev --name init
    Write-Success "Database migrated"
    
    Write-Info "Seeding database with sample data..."
    npx tsx prisma/seed.ts
    Write-Success "Database seeded"
    
    Set-Location ..\..
    
    Write-Step "✨ Setup Complete!"
    Write-Host ""
    Write-Host "Run: .\startup-native.ps1 (without -Setup)" -ForegroundColor Cyan
    Write-Host ""
    
    exit 0
}

Write-Step "🎯 Starting Development Servers"

Write-Info "Starting API server..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\KIDDIES CLOUDS\ai-lead-manager\apps\api'; Write-Host '🔧 API Server Starting...' -ForegroundColor Green; Write-Host ''; pnpm dev"

Start-Sleep -Seconds 3

Write-Info "Starting Background Worker..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\KIDDIES CLOUDS\ai-lead-manager\apps\api'; Write-Host '⚙️ Worker Starting...' -ForegroundColor Green; Write-Host ''; pnpm worker"

Start-Sleep -Seconds 3

Write-Info "Starting Frontend..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\KIDDIES CLOUDS\ai-lead-manager\apps\web'; Write-Host '🎨 Frontend Starting...' -ForegroundColor Green; Write-Host ''; pnpm dev"

Write-Host ""
Write-Step "✨ All Services Started!"

Write-Host ""
Write-Host "📱 Access Points:" -ForegroundColor Cyan
Write-Host "   Frontend:  http://localhost:3000" -ForegroundColor White
Write-Host "   API:       http://localhost:4000" -ForegroundColor White
Write-Host "   Health:    http://localhost:4000/health" -ForegroundColor White
Write-Host ""
Write-Host "🔐 Test Credentials:" -ForegroundColor Cyan
Write-Host "   Admin:   admin@example.com / Admin123!" -ForegroundColor White
Write-Host "   Manager: manager@example.com / Manager123!" -ForegroundColor White
Write-Host "   Rep:     rep@example.com / Rep123!" -ForegroundColor White
Write-Host ""
Write-Host "⏹️  To Stop:" -ForegroundColor Yellow
Write-Host "   Close all PowerShell windows" -ForegroundColor White
Write-Host ""

Write-Host "Opening browser in 3 seconds..." -ForegroundColor Cyan
Start-Sleep -Seconds 3
Start-Process "http://localhost:3000"

Write-Host ""
Write-Host "🎉 Happy Testing!" -ForegroundColor Magenta
Write-Host ""
