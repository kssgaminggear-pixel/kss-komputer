# Menjalankan website produksi dan menyalakannya lagi bila berhenti.
# Hanya mendengar di 127.0.0.1: pengunjung masuk lewat Cloudflare Tunnel, bukan port terbuka.
. (Join-Path $PSScriptRoot 'common.ps1')
Set-Location $Root
$env:NODE_ENV = 'production'
$port = Get-ServerPort
$next = Join-Path $Root 'node_modules\next\dist\bin\next'

while ($true) {
  Write-ServerLog 'server' "Mulai di 127.0.0.1:$port"
  & node $next start -H 127.0.0.1 -p $port *>> (Join-Path $LogDir 'server-output.log')
  Write-ServerLog 'server' "Berhenti (kode $LASTEXITCODE), mulai lagi dalam 5 detik"
  Start-Sleep -Seconds 5
}
