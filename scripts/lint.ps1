# lint.ps1 - light audit without Node: verify ES module import graph and static assets.
# Checks that every relative import in src/*.js points to an existing file,
# and that index.html references existing resources.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $root 'src'

$errors = 0
$checked = 0

Get-ChildItem -LiteralPath $src -Filter '*.js' | ForEach-Object {
  $file = $_.FullName
  $content = Get-Content -LiteralPath $file -Raw
  $pattern = 'from\s+[''"](\.[^''"]+\.js)[''"]'
  $regexMatches = [regex]::Matches($content, $pattern)
  foreach ($m in $regexMatches) {
    $checked++
    $target = [System.IO.Path]::GetFullPath((Join-Path $_.DirectoryName $m.Groups[1].Value))
    if (-not (Test-Path -LiteralPath $target)) {
      Write-Output ('ERROR: {0} imports missing {1}' -f $_.Name, $m.Groups[1].Value)
      $errors++
    }
  }
}

$html = Get-Content -LiteralPath (Join-Path $root 'index.html') -Raw
foreach ($ref in @('./src/main.js', './styles.css')) {
  $checked++
  $p = [System.IO.Path]::GetFullPath((Join-Path $root $ref))
  if (-not (Test-Path -LiteralPath $p)) {
    Write-Output ('ERROR: index.html references missing {0}' -f $ref)
    $errors++
  }
}

Write-Output ('Checked refs: {0}, errors: {1}' -f $checked, $errors)
if ($errors -gt 0) { exit 1 } else { Write-Output 'Audit passed.' }

