# Memperbarui website ke versi terbaru di GitHub: tarik kode, pasang paket, migrasi, build, nyalakan ulang.
. (Join-Path $PSScriptRoot 'common.ps1')
Set-Location $Root
$null = Read-ServerEnv  # gagal cepat bila berkas env belum ada

Write-ServerLog 'update' 'Mulai pembaruan'
git pull --ff-only
if ($LASTEXITCODE -ne 0) { throw 'git pull gagal. Folder server tidak boleh diubah manual.' }
npm ci
if ($LASTEXITCODE -ne 0) { throw 'npm ci gagal.' }

$env:NODE_ENV = 'production'
# prebuild menjalankan migrasi database sebelum build.
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Build gagal; website lama tetap berjalan sampai dinyalakan ulang.' }

$task = Get-ScheduledTask -TaskName 'KSS Website' -ErrorAction SilentlyContinue
if ($task) {
  Stop-ScheduledTask -TaskName 'KSS Website'
  Get-NetTCPConnection -LocalPort (Get-ServerPort) -State Listen -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
  Start-ScheduledTask -TaskName 'KSS Website'
}
Write-ServerLog 'update' "Selesai: $(git rev-parse --short HEAD)"
Write-Output "Website diperbarui ke $(git rev-parse --short HEAD)."
