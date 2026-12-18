# Dijalankan Task Scheduler. Chrome dibuka dengan jendela, jadi pengguna harus sedang login.
# Pemicu susulan (14:17, 18:17) hanya mencoba lagi bila sinkron hari ini (WIB) belum selesai; maksimal 3 percobaan/hari.
$ErrorActionPreference = 'Continue'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$logDir = Join-Path $env:USERPROFILE '.kss-sync\logs'
New-Item -ItemType Directory -Force $logDir | Out-Null
$log = Join-Path $logDir ("sync-{0}.log" -f (Get-Date -Format 'yyyy-MM-dd'))

function Write-SyncLog([string]$text) { Add-Content -Path $log -Value ("{0} {1}" -f (Get-Date -Format 'HH:mm:ss'), $text) }

$env:Path += ";$env:ProgramFiles\GitHub CLI"
Set-Location $repo

# Penjaga harian ada di run.mjs (run-state.json): mode ringan/penuh, anggaran muat, selesai hari ini, berhenti sehari setelah blokir.

Write-SyncLog 'mulai'
cmd /c "node scripts\sync\run.mjs --mode auto >> `"$log`" 2>&1"
$code = $LASTEXITCODE
Write-SyncLog "selesai (kode $code)"

Get-ChildItem $logDir -Filter 'sync-*.log' |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } |
  Remove-Item -Confirm:$false
exit $code
