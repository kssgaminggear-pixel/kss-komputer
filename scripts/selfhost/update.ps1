# Memperbarui website ke versi terbaru di GitHub: tarik kode, pasang paket, migrasi, build, nyalakan ulang.
# Butuh hak administrator: proses server milik tugas terjadwal hanya bisa dihentikan admin.
$principal = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`""
  exit
}
. (Join-Path $PSScriptRoot 'common.ps1')
Set-Location $Root
Start-Transcript -Path (Join-Path $LogDir 'update-output.log') -Append | Out-Null
$null = Read-ServerEnv  # gagal cepat bila berkas env belum ada

function Stop-Website {
  if (Get-ScheduledTask -TaskName 'KSS Website' -ErrorAction SilentlyContinue) { Stop-ScheduledTask -TaskName 'KSS Website' }
  Get-NetTCPConnection -LocalPort (Get-ServerPort) -State Listen -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
}

Write-ServerLog 'update' 'Mulai pembaruan'
git pull --ff-only
if ($LASTEXITCODE -ne 0) { throw 'git pull gagal. Folder server tidak boleh diubah manual.' }

# npm ci hanya bila package-lock berubah: server yang berjalan mengunci modul native di node_modules.
$stampFile = Join-Path $Root '.selfhost\package-lock.sha256'
$lockHash = (Get-FileHash (Join-Path $Root 'package-lock.json') -Algorithm SHA256).Hash
$stopped = $false
if (-not (Test-Path (Join-Path $Root 'node_modules')) -or -not (Test-Path $stampFile) -or (Get-Content $stampFile -Raw).Trim() -ne $lockHash) {
  Stop-Website
  $stopped = $true
  npm ci
  if ($LASTEXITCODE -ne 0) { throw 'npm ci gagal.' }
  Set-Content -Path $stampFile -Value $lockHash
}

$env:NODE_ENV = 'production'
# prebuild menjalankan migrasi database sebelum build.
npm run build
if ($LASTEXITCODE -ne 0) {
  if ($stopped) { Start-ScheduledTask -TaskName 'KSS Website' }
  throw 'Build gagal; jalankan ulang setelah diperbaiki.'
}

Stop-Website
if (Get-ScheduledTask -TaskName 'KSS Website' -ErrorAction SilentlyContinue) { Start-ScheduledTask -TaskName 'KSS Website' }
Write-ServerLog 'update' "Selesai: $(git rev-parse --short HEAD)"
Write-Output "Website diperbarui ke $(git rev-parse --short HEAD)."
