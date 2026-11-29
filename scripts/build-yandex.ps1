# build-yandex.ps1 - builds dist-yandex.zip with index.html at the archive root.
# Includes only: index.html, styles.css, src/ (no node_modules, no configs).

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$staging = Join-Path $root 'dist-yandex'
$zip = Join-Path $root 'dist-yandex.zip'

if (Test-Path -LiteralPath $staging) { Remove-Item -LiteralPath $staging -Recurse -Force }
if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force }

New-Item -ItemType Directory -Force -Path $staging | Out-Null

Copy-Item -LiteralPath (Join-Path $root 'index.html') -Destination $staging
Copy-Item -LiteralPath (Join-Path $root 'styles.css') -Destination $staging
Copy-Item -LiteralPath (Join-Path $root 'src') -Destination $staging -Recurse

Compress-Archive -Path (Join-Path $staging '*') -DestinationPath $zip -Force

if (-not (Test-Path -LiteralPath $zip)) {
  Write-Error 'Failed to create dist-yandex.zip'
  exit 1
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$z = [System.IO.Compression.ZipFile]::OpenRead($zip)
try {
  $names = @($z.Entries | ForEach-Object { $_.FullName })
} finally {
  $z.Dispose()
}

if ($names -contains 'index.html') {
  Write-Output 'OK: index.html is at archive root'
} else {
  Write-Error 'ERROR: index.html is missing from archive root'
  exit 1
}

$size = [math]::Round((Get-Item -LiteralPath $zip).Length / 1KB, 1)
Write-Output ('OK: created {0} ({1} KB), files: {2}' -f $zip, $size, $names.Count)

