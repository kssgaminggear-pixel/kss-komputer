# Memasang gerbang Antigravity untuk CS web: tugas terjadwal saat login akun ini + nilai env server.
# Aman diulang. Tidak menulis kunci apa pun. Jalankan sebagai akun yang login ke agy (bukan SYSTEM).
param([string]$Server = 'C:\kss-server')
$ErrorActionPreference = 'Stop'
$node = (Get-Command node).Source
$gerbang = Join-Path $Server 'scripts\cs-agy-gateway.mjs'
if (-not (Test-Path $gerbang)) { throw "Belum ada $gerbang. Jalankan update.ps1 dulu." }

# Pembungkus: hidupkan lagi bila gerbang berhenti.
$home1 = Join-Path $env:USERPROFILE '.kss-web-agy'
New-Item -ItemType Directory -Force $home1 | Out-Null
$pembungkus = Join-Path $home1 'jalankan-gerbang.ps1'
@"
while (`$true) {
  & '$node' '$gerbang' *>> (Join-Path '$home1' 'gerbang-output.log')
  Start-Sleep -Seconds 5
}
"@ | Set-Content -Path $pembungkus -Encoding UTF8

$aksi = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$pembungkus`""
$pemicu = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$atur = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1)
$pokok = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName 'KSS CS Agy Gateway' -Action $aksi -Trigger $pemicu -Settings $atur -Principal $pokok -Force | Out-Null
Start-ScheduledTask -TaskName 'KSS CS Agy Gateway'

# Env server (bukan rahasia). Berlaku setelah situs dijalankan ulang oleh update.ps1.
$envFile = Get-ChildItem $Server -Force -Filter '.env.production*' | Select-Object -First 1
$isi = Get-Content $envFile.FullName
foreach ($pasang in @('CS_AGY_GATEWAY_URL=http://127.0.0.1:20131/v1', 'CS_AI_PROVIDER=agy')) {
  $kunci = $pasang.Split('=')[0]
  if (-not ($isi | Where-Object { $_ -match "^$kunci=" })) { Add-Content -Path $envFile.FullName -Value $pasang }
}
Write-Host 'Terpasang. Cek: http://127.0.0.1:20131/health. Lalu jalankan update.ps1 agar situs membaca env baru.'
