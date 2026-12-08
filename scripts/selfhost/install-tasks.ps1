# Mendaftarkan tugas Windows: website saat PC menyala, cadangan 02.30, cron pembayaran 03.00.
# Jalankan sekali dari PowerShell "Run as administrator" di folder server.
. (Join-Path $PSScriptRoot 'common.ps1')
$ps = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
$arg = { param($file) "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$(Join-Path $PSScriptRoot $file)`"" }
$user = "$env:USERDOMAIN\$env:USERNAME"
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero)
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType S4U -RunLevel Limited

$tasks = @(
  @{ Name = 'KSS Website'; File = 'run.ps1'; Trigger = New-ScheduledTaskTrigger -AtStartup },
  @{ Name = 'KSS Backup'; File = 'backup.ps1'; Trigger = New-ScheduledTaskTrigger -Daily -At '02:30' },
  @{ Name = 'KSS Cron Pembayaran'; File = 'cron.ps1'; Trigger = New-ScheduledTaskTrigger -Daily -At '03:00' }
)
foreach ($t in $tasks) {
  $action = New-ScheduledTaskAction -Execute $ps -Argument (& $arg $t.File) -WorkingDirectory $Root
  Register-ScheduledTask -TaskName $t.Name -Action $action -Trigger $t.Trigger -Settings $settings -Principal $principal -Force | Out-Null
  Write-Output "Terdaftar: $($t.Name)"
}
Start-ScheduledTask -TaskName 'KSS Website'
Write-Output "Website dinyalakan di http://127.0.0.1:$(Get-ServerPort)"
