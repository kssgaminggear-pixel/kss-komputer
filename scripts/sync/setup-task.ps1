# Memasang ulang tugas "KSS Toko Sync" dengan setelan yang andal. Aman diulang. Jalankan sebagai akun yang login.
# Tetap Interactive: Chrome berjendela perlu desktop (S4U tidak punya desktop).
$ErrorActionPreference = 'Stop'
$script = Join-Path $PSScriptRoot 'run-daily.ps1'
$aksi = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$script`""
$pemicu = @(
  (New-ScheduledTaskTrigger -Daily -At '10:17'),
  (New-ScheduledTaskTrigger -Daily -At '14:17'),
  (New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME)
)
$pemicu[2].Delay = 'PT15M'
$atur = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
  -ExecutionTimeLimit (New-TimeSpan -Hours 3) -MultipleInstances IgnoreNew
$pokok = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName 'KSS Toko Sync' -Action $aksi -Trigger $pemicu -Settings $atur -Principal $pokok -Force | Out-Null
Get-ScheduledTask -TaskName 'KSS Toko Sync' | Select-Object TaskName, State
