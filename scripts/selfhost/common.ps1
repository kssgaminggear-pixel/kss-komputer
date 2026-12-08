# Fungsi bersama skrip hosting sendiri. Dijalankan dari folder server (bukan folder kerja dev).
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$EnvFile = Join-Path $Root '.env.production.local'
$LogDir = Join-Path $Root '.selfhost\logs'
New-Item -ItemType Directory -Force $LogDir | Out-Null

function Read-ServerEnv {
  if (-not (Test-Path $EnvFile)) { throw "Berkas $EnvFile belum ada. Lihat docs/SELF_HOSTING.md." }
  $values = @{}
  foreach ($line in Get-Content $EnvFile) {
    if ($line -match '^\s*([A-Z0-9_]+)\s*=\s*(.*)$') {
      $values[$Matches[1]] = $Matches[2].Trim().Trim('"').Trim("'")
    }
  }
  return $values
}

function Write-ServerLog([string]$Name, [string]$Text) {
  $stamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
  Add-Content -Encoding utf8 -Path (Join-Path $LogDir "$Name.log") -Value "[$stamp] $Text"
}

function Get-ServerPort {
  $port = (Read-ServerEnv)['PORT']
  if ($port) { return [int]$port }
  return 3100
}
