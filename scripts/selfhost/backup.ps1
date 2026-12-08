# Cadangan harian: dump database + salinan folder unggahan. Menyimpan 14 cadangan terakhir.
. (Join-Path $PSScriptRoot 'common.ps1')
$envs = Read-ServerEnv
$target = $envs['BACKUP_DIR']
if (-not $target) { $target = Join-Path $Root '.selfhost\backups' }
New-Item -ItemType Directory -Force $target | Out-Null

$pgDump = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\pg_dump.exe' -ErrorAction SilentlyContinue |
  Sort-Object FullName -Descending | Select-Object -First 1
if (-not $pgDump) { throw 'pg_dump tidak ditemukan. Pasang PostgreSQL dulu.' }

$stamp = Get-Date -Format 'yyyyMMdd-HHmm'
$file = Join-Path $target "db-$stamp.dump"
# --no-password: gagal cepat, tidak pernah menunggu ketikan sandi di tugas latar.
& $pgDump.FullName --no-password --format=custom --no-owner "--file=$file" "--dbname=$($envs['DATABASE_URL'])"
if ($LASTEXITCODE -ne 0) { Write-ServerLog 'backup' 'pg_dump gagal'; throw 'pg_dump gagal.' }

if ($envs['MEDIA_DIR'] -and (Test-Path $envs['MEDIA_DIR'])) {
  robocopy $envs['MEDIA_DIR'] (Join-Path $target 'media') /MIR /NFL /NDL /NJH /NJS | Out-Null
}

Get-ChildItem $target -Filter 'db-*.dump' | Sort-Object Name -Descending | Select-Object -Skip 14 | Remove-Item -Force
Write-ServerLog 'backup' "Selesai: $file"
