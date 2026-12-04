<#
  Check-ManualSetup.ps1: checks on the manual-setup folder before you paste
  or upload anything to the Compliance Matrix Preview site. Needs no Node.

  Run from PowerShell:
    .\Check-ManualSetup.ps1                 (in the manual-setup folder)
    .\Check-ManualSetup.ps1 -Path <folder>  (anywhere else)

  It reads files only. It runs no pac command and changes nothing.

  It fails (exit code 1) when:
    - any .js file (web-files\*.js, pages\*\custom.js) contains "<script"
      in any letter case: Power Pages would add a nonce to it
    - any file contains an em dash
    - a .js file imports a web file that is not in web-files
    - a file the templates or the stylesheet refer to is not in web-files
    - README.md gives a ComplianceMatrix/Flow/* setting a value, has
      registration on, or a table permission with more than Read
#>
param([string]$Path = $PSScriptRoot)

$ErrorActionPreference = "Stop"
$problems = New-Object System.Collections.Generic.List[string]
$webFiles = Join-Path $Path "web-files"
$emDash = [string][char]0x2014

$js = @(Get-ChildItem -Path $webFiles -Filter *.js -File) + @(Get-ChildItem -Path (Join-Path $Path "pages") -Recurse -Filter custom.js -File)
foreach ($f in $js) {
  $text = [System.IO.File]::ReadAllText($f.FullName)
  if ($text -match '(?i)<script') { $problems.Add("contains <script: $($f.FullName)") }
  foreach ($m in [regex]::Matches($text, '(?:from\s*|import\()\s*"(/[^"?]+)')) {
    $name = $m.Groups[1].Value.TrimStart("/")
    if (-not (Test-Path (Join-Path $webFiles $name))) { $problems.Add("$($f.Name) imports /$name, which is not in web-files") }
  }
}

$text = Get-ChildItem -Path $Path -Recurse -File -Include *.js, *.css, *.html, *.liquid, *.md, *.ps1
foreach ($f in $text) {
  if ([System.IO.File]::ReadAllText($f.FullName).Contains($emDash)) { $problems.Add("contains an em dash: $($f.FullName)") }
}

$refs = @(Get-ChildItem -Path (Join-Path $Path "web-templates") -File) + @(Get-Item (Join-Path $webFiles "cm-matrix.css"))
foreach ($f in $refs) {
  $t = [System.IO.File]::ReadAllText($f.FullName)
  foreach ($m in [regex]::Matches($t, '(?:href|src)="/(cm-[^"?]+)|url\("/([^")]+)"\)')) {
    $name = if ($m.Groups[1].Success) { $m.Groups[1].Value } else { $m.Groups[2].Value }
    if (-not (Test-Path (Join-Path $webFiles $name))) { $problems.Add("$($f.Name) refers to /$name, which is not in web-files") }
  }
}

$readme = [System.IO.File]::ReadAllText((Join-Path $Path "README.md"))
$flowRows = [regex]::Matches($readme, '(?m)^\| `(ComplianceMatrix/Flow/[^`]+)` \| (.*?) \|$')
if ($flowRows.Count -ne 6) { $problems.Add("README.md should list the six ComplianceMatrix/Flow/* settings; found $($flowRows.Count)") }
foreach ($m in $flowRows) {
  if ($m.Groups[2].Value.Trim() -ne "(empty)") { $problems.Add("README.md gives $($m.Groups[1].Value) a value; on the preview it must be empty") }
}
if ($readme -notmatch '(?m)^\| `Authentication/Registration/Enabled` \| `false` \|$') { $problems.Add("README.md: Authentication/Registration/Enabled must be false") }
$perms = $readme.Split(@("### Table permissions"), [StringSplitOptions]::None)[1].Split(@("###"), [StringSplitOptions]::None)[0]
foreach ($m in [regex]::Matches($perms, '(?m)^\| (CM Preview[^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|$')) {
  if ($m.Groups[4].Value.Trim() -ne "Read") { $problems.Add("table permission $($m.Groups[1].Value.Trim()) on $($m.Groups[2].Value.Trim()) is not Read only") }
}

if ($problems.Count) {
  Write-Host "FAILED: $($problems.Count) problem(s)" -ForegroundColor Red
  $problems | ForEach-Object { Write-Host "  $_" }
  exit 1
}
Write-Host "OK: $($js.Count) script files, no <script text, no em dashes, imports and file references resolve, preview settings Read only with no flows." -ForegroundColor Green
