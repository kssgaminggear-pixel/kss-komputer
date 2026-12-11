# Dijalankan Task Scheduler. Chrome dibuka dengan jendela, jadi pengguna harus sedang login.
# Pemicu susulan (14:17 dan saat login) tidak mengulang bila sinkron hari ini (WIB) sudah sukses.
$ErrorActionPreference = 'Continue'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$logDir = Join-Path $env:USERPROFILE '.kss-sync\logs'
New-Item -ItemType Directory -Force $logDir | Out-Null
$log = Join-Path $logDir ("sync-{0}.log" -f (Get-Date -Format 'yyyy-MM-dd'))

function Write-SyncLog([string]$text) { Add-Content -Path $log -Value ("{0} {1}" -f (Get-Date -Format 'HH:mm:ss'), $text) }

$env:Path += ";$env:ProgramFiles\GitHub CLI"
Set-Location $repo

# Sudah sukses hari ini (WIB)? Data dibaca dari meta.json di branch main, tanpa mengubah apa pun.
try {
  git -c credential.helper= -c "credential.helper=!gh auth git-credential" fetch -q origin main 2>$null
  $meta = (git show origin/main:data/marketplace/meta.json 2>$null) | ConvertFrom-Json
  $wib = [TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow, 'SE Asia Standard Time').Date
  $sukses = [DateTime]::Parse($meta.lastSuccessAt).ToUniversalTime()
  $suksesWib = [TimeZoneInfo]::ConvertTimeBySystemTimeZoneId($sukses, 'SE Asia Standard Time').Date
  if ($suksesWib -eq $wib) { Write-SyncLog 'lewati: sinkron hari ini sudah sukses'; exit 0 }
} catch { Write-SyncLog "penjaga harian dilewati: $($_.Exception.Message)" }

Write-SyncLog 'mulai'
cmd /c "node scripts\sync\run.mjs >> `"$log`" 2>&1"
$code = $LASTEXITCODE
Write-SyncLog "selesai (kode $code)"

Get-ChildItem $logDir -Filter 'sync-*.log' |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } |
  Remove-Item -Confirm:$false
exit $code
