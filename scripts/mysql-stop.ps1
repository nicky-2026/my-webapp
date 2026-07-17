$ErrorActionPreference = "Stop"

$mysqlBin = "C:\Program Files\MySQL\MySQL Server 8.4\bin"
$defaultsFile = "D:\mysql-dev-data\my.ini"
$pidFile = "D:\mysql-dev-data\mysqld.pid"
$mysqladmin = Join-Path $mysqlBin "mysqladmin.exe"

if (Test-Path $defaultsFile) {
  & $mysqladmin --defaults-file=$defaultsFile -uroot shutdown 2>$null
}

if (Test-Path $pidFile) {
  $pid = Get-Content $pidFile | Select-Object -First 1
  if ($pid) {
    Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
  }
  Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
}

Write-Host "MySQL stop requested"
