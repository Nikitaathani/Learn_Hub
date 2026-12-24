# LearnHub visual Selenium demo - one command runner.
# Usage: npm run demo   (from D:\learn_hub, in a normal Windows PowerShell window)

$root = 'D:\learn_hub'
$serverDir = Join-Path $root 'server'
$clientDir = Join-Path $root 'client'
$seleniumDir = Join-Path $root 'selenium'
$apiUrl = 'http://localhost:3000/api/home'
$siteUrl = 'http://localhost:5173'

Write-Host '--- LearnHub visual demo ---' -ForegroundColor Cyan

# Step a: check the MySQL80 service.
Write-Host '[1/6] Checking the MySQL80 service ...' -ForegroundColor Cyan
$svc = Get-Service -Name MySQL80 -ErrorAction SilentlyContinue
if (-not $svc) {
  Write-Host 'MySQL80 service was not found. Install MySQL 8 and run the demo again.' -ForegroundColor Red
  exit 1
}
if ($svc.Status -ne 'Running') {
  Write-Host 'MySQL80 is stopped. Trying Start-Service MySQL80 ...' -ForegroundColor Yellow
  try {
    Start-Service -Name MySQL80 -ErrorAction Stop
    Start-Sleep -Seconds 2
  } catch {
    Write-Host 'Could not start MySQL80 because administrator rights are required.' -ForegroundColor Red
    Write-Host 'Open PowerShell as Administrator (right-click, Run as Administrator) and run this exact command:' -ForegroundColor Yellow
    Write-Host '    Start-Service MySQL80' -ForegroundColor White
    exit 1
  }
}
Write-Host 'MySQL80 is running.' -ForegroundColor Green

# Step b: ask for the three passwords. They stay in memory only and are passed
# to the tests through process environment variables for this run only.
Write-Host '[2/6] Enter the three passwords (input is hidden) ...' -ForegroundColor Cyan
$studentSecure = Read-Host 'Password for student vinay@kletech.ac.in' -AsSecureString
$teacherSecure = Read-Host 'Password for teacher nikita@kletech.ac.in' -AsSecureString
$adminSecure = Read-Host 'Password for admin admin1@kletech.ac.in' -AsSecureString

$studentPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($studentSecure)
$teacherPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($teacherSecure)
$adminPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($adminSecure)

$env:BASE_URL = $siteUrl
$env:STUDENT_EMAIL = 'vinay@kletech.ac.in'
$env:STUDENT_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto($studentPtr)
$env:TEACHER_EMAIL = 'nikita@kletech.ac.in'
$env:TEACHER_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto($teacherPtr)
$env:ADMIN_EMAIL = 'admin1@kletech.ac.in'
$env:ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto($adminPtr)

[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($studentPtr)
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($teacherPtr)
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($adminPtr)
Write-Host 'Passwords captured (not stored, not printed).' -ForegroundColor Green

# Step c: free the ports we need by stopping only the processes listening on them.
Write-Host '[3/6] Freeing ports 3000, 5173, 5174 ...' -ForegroundColor Cyan
foreach ($port in 3000, 5173, 5174) {
  $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  foreach ($conn in $conns) {
    Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
  }
}
Start-Sleep -Seconds 1

# Step d: start the API and the client, each in its own detached minimized window.
Write-Host '[4/6] Starting the API and the client ...' -ForegroundColor Cyan
$apiCmd = "Set-Location '$serverDir'; node src/server.js"
$clientCmd = "Set-Location '$clientDir'; npm run dev -- --port 5173 --strictPort"
$apiProc = Start-Process powershell -WindowStyle Minimized -ArgumentList '-NoProfile', '-Command', $apiCmd -PassThru
$clientProc = Start-Process powershell -WindowStyle Minimized -ArgumentList '-NoProfile', '-Command', $clientCmd -PassThru
Write-Host "API window PID $($apiProc.Id), client window PID $($clientProc.Id)." -ForegroundColor Green

# Step e: wait until both addresses answer 200 (up to 60 seconds each).
Write-Host '[5/6] Waiting for the API and the website ...' -ForegroundColor Cyan
$apiUp = $false
for ($i = 0; $i -lt 60; $i++) {
  try {
    $r = Invoke-WebRequest -Uri $apiUrl -UseBasicParsing -TimeoutSec 3
    if ($r.StatusCode -eq 200) { $apiUp = $true; break }
  } catch {}
  Start-Sleep -Seconds 1
}
$webUp = $false
for ($i = 0; $i -lt 60; $i++) {
  try {
    $r = Invoke-WebRequest -Uri $siteUrl -UseBasicParsing -TimeoutSec 3
    if ($r.StatusCode -eq 200) { $webUp = $true; break }
  } catch {}
  Start-Sleep -Seconds 1
}

if (-not $apiUp) {
  Write-Host "The API did not answer 200 at $apiUrl within 60 seconds." -ForegroundColor Red
  Write-Host 'Likely reason: MySQL is not reachable, the DB_* values in .env are wrong, or the server crashed.' -ForegroundColor Yellow
}
if (-not $webUp) {
  Write-Host "The website did not answer 200 at $siteUrl within 60 seconds." -ForegroundColor Red
  Write-Host 'Likely reason: Vite failed to start, port 5173 is taken, or client node_modules are missing.' -ForegroundColor Yellow
}
if (-not ($apiUp -and $webUp)) {
  foreach ($port in 3000, 5173, 5174) {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    foreach ($conn in $conns) {
      Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
    }
  }
  Stop-Process -Id $apiProc.Id -Force -ErrorAction SilentlyContinue
  Stop-Process -Id $clientProc.Id -Force -ErrorAction SilentlyContinue
  Write-Host 'Stopped the processes this script started. Fix the problem and run "npm run demo" again.' -ForegroundColor Yellow
  exit 1
}
Write-Host 'API is up (200). Website is up (200).' -ForegroundColor Green

# Step f: run the three test files, one after another.
Write-Host '[6/6] Running the Selenium demo tests ...' -ForegroundColor Cyan
$roles = @('student', 'teacher', 'admin')
$passCounts = @{}
$failCounts = @{}
foreach ($role in $roles) {
  $testFile = Join-Path $seleniumDir ($role + '-test.js')
  Write-Host ''
  Write-Host ('=================== ' + $role.ToUpper() + ' TESTS ===================') -ForegroundColor Magenta
  Push-Location $seleniumDir
  $lines = & node $testFile 2>&1 | ForEach-Object { $_.ToString() }
  Pop-Location
  foreach ($line in $lines) {
    Write-Host ('  ' + $line)
  }
  $passCounts[$role] = @($lines | Where-Object { $_ -match '^PASS' }).Count
  $failCounts[$role] = @($lines | Where-Object { $_ -match '^FAIL' }).Count
  Start-Sleep -Seconds 3
}

# Step g: summary, wait for Enter, then stop what this script started.
Write-Host ''
Write-Host '=================== SUMMARY ===================' -ForegroundColor Cyan
$totalPass = 0
$totalFail = 0
foreach ($role in $roles) {
  Write-Host ('  ' + $role + ': ' + $passCounts[$role] + ' PASS, ' + $failCounts[$role] + ' FAIL')
  $totalPass = $totalPass + $passCounts[$role]
  $totalFail = $totalFail + $failCounts[$role]
}
Write-Host ('  TOTAL: ' + $totalPass + ' PASS, ' + $totalFail + ' FAIL') -ForegroundColor Yellow
Write-Host ''
[void](Read-Host 'Press Enter to stop the API and the client and exit')

Write-Host 'Stopping the API and the client ...' -ForegroundColor Yellow
foreach ($port in 3000, 5173, 5174) {
  $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  foreach ($conn in $conns) {
    Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
  }
}
Stop-Process -Id $apiProc.Id -Force -ErrorAction SilentlyContinue
Stop-Process -Id $clientProc.Id -Force -ErrorAction SilentlyContinue
Write-Host 'Done. Demo finished.' -ForegroundColor Green
