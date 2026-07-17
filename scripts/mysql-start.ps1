$ErrorActionPreference = "Stop"

$mysqlBin = "C:\Program Files\MySQL\MySQL Server 8.4\bin"
$defaultsFile = "D:\mysql-dev-data\my.ini"
$logFile = "D:\mysql-dev-data\mysqld.log"
$pidFile = "D:\mysql-dev-data\mysqld.pid"

if (-not (Test-Path $defaultsFile)) {
  throw "Missing $defaultsFile. Re-run bootstrap docs in README."
}

$mysqld = Join-Path $mysqlBin "mysqld.exe"
$mysqladmin = Join-Path $mysqlBin "mysqladmin.exe"

if (Test-Path $pidFile) {
  $existing = Get-Content $pidFile | Select-Object -First 1
  if ($existing -and (Get-Process -Id $existing -ErrorAction SilentlyContinue)) {
    Write-Host "MySQL already running (pid=$existing)"
    exit 0
  }
}

# Quick ping if already up without pid file
& $mysqladmin --defaults-file=$defaultsFile -uroot ping --silent 2>$null
if ($LASTEXITCODE -eq 0) {
  Write-Host "MySQL already accepting connections"
  exit 0
}

Write-Host "Starting mysqld..."
$proc = Start-Process -FilePath $mysqld `
  -ArgumentList @("--defaults-file=$defaultsFile", "--console") `
  -RedirectStandardOutput $logFile `
  -RedirectStandardError $logFile `
  -WindowStyle Hidden `
  -PassThru

$proc.Id | Set-Content $pidFile

for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Seconds 1
  & $mysqladmin --defaults-file=$defaultsFile -uroot ping --silent 2>$null
  if ($LASTEXITCODE -eq 0) {
    Write-Host "MySQL is up (pid=$($proc.Id))"
    exit 0
  }
}

throw "MySQL failed to become ready. Check $logFile"
