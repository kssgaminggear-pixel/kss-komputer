# Pengganti Vercel Cron: memanggil rekonsiliasi pembayaran dengan CRON_SECRET.
. (Join-Path $PSScriptRoot 'common.ps1')
$secret = (Read-ServerEnv)['CRON_SECRET']
if (-not $secret) { Write-ServerLog 'cron' 'CRON_SECRET kosong, dilewati'; exit 0 }
$url = "http://127.0.0.1:$(Get-ServerPort)/api/cron/payments"
try {
  $res = Invoke-WebRequest -UseBasicParsing -Uri $url -Headers @{ Authorization = "Bearer $secret" } -TimeoutSec 120
  Write-ServerLog 'cron' "payments $($res.StatusCode)"
} catch {
  Write-ServerLog 'cron' "payments gagal: $($_.Exception.Message)"
  exit 1
}
