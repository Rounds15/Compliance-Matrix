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
    - a page's custom.js contains {{, {% or }} (Power Pages may run Liquid
      over a page's custom JavaScript and swallow them)
    - a .js file imports a web file that is not in web-files
    - a file the templates or the stylesheet refer to is not in web-files,
      or is referred to at an address its parent page does not serve
    - a web file has no parent page in README.md, or a CSS web file has
      parent page Home (Power Pages would add it to every page's head too)
    - README.md gives a ComplianceMatrix/Flow/* setting a value, has
      registration on, or a table permission with more than Read
    - a table permission names a role other than Authenticated Users or
      Administrators, or README.md names a testers role
    - a color value (#hex, rgb(), rgba(), hsl()) appears outside the token
      section (2. tokens) of cm-matrix.css, in a template, in a page's files,
      or in cm-core.js, cm-ui.js or cm-site.js. The DDS snapshot (3. dds)
      is checked too: its own greys are named tokens in section 2.
    - the separate-pages CSS (section 8 of cm-matrix.css, each page's
      custom.css, and style="" in page copy and templates) sets a font-family
      or a margin, padding or gap without a token
    - a font size anywhere in cm-matrix.css (outside 2. tokens), a page's
      custom.css, a style="" or a script's fontSize is not a type token
      (--text-xs and up). Allowed besides: inherit, a clamp() whose ends
      are tokens, and the DDS reset's relative sizes for h1, small,
      sub, sup, code and kbd.
    - a page copy has Liquid inside a tag, markup inside a capture, an
      angle bracket in a Liquid string, or "<" followed by a letter or "/"
      inside Liquid (Design Studio's canvas would show an empty page or
      print the tags as text)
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
foreach ($f in Get-ChildItem (Join-Path $Path "pages") -Recurse -Filter custom.js) {
  if ([System.IO.File]::ReadAllText($f.FullName) -match '\{\{|\{%|\}\}') { $problems.Add("$($f.FullName) contains {{, {% or }}: Power Pages may run Liquid over it. Put a space between the braces.") }
}


$readme = [System.IO.File]::ReadAllText((Join-Path $Path "README.md"))
# the README's web files table: web file name -> parent page
$parents = @{}
foreach ($row in [regex]::Matches($readme, '(?m)^\| (`[^|]+`) \| `web-files/[^`]*` [^|]*\| ([^|]+) \|')) {
  foreach ($n in [regex]::Matches($row.Groups[1].Value, '`([^`]+)`')) { $parents[$n.Groups[1].Value] = $row.Groups[2].Value.Trim() }
}
foreach ($f in Get-ChildItem -Path $webFiles -File) {
  if (-not $parents.ContainsKey($f.Name)) { $problems.Add("README.md lists no parent page for web file $($f.Name)") }
  elseif ($f.Extension -eq ".css" -and $parents[$f.Name] -eq "Home") { $problems.Add("$($f.Name) has parent page Home: Power Pages would add it to the head as well as the header's link") }
}

$refs = @(Get-ChildItem -Path (Join-Path $Path "web-templates") -File) + @(Get-Item (Join-Path $webFiles "cm-matrix.css"))
foreach ($f in $refs) {
  $t = [System.IO.File]::ReadAllText($f.FullName)
  foreach ($m in [regex]::Matches($t, '(?:href|src)="/((?:[a-z0-9-]+/)?cm-[^"?/]+)|url\("/([^")]+)"\)')) {
    $ref = if ($m.Groups[1].Success) { $m.Groups[1].Value } else { $m.Groups[2].Value }
    $name = Split-Path $ref -Leaf
    $folder = if ($ref.Contains("/")) { $ref.Substring(0, $ref.LastIndexOf("/")) } else { "" }
    if (-not (Test-Path (Join-Path $webFiles $name))) { $problems.Add("$($f.Name) refers to /$ref, which is not in web-files") }
    elseif ($parents.ContainsKey($name)) {
      $want = if ($parents[$name] -eq "Home") { "" } else { "cm-assets" }
      if ($folder -ne $want) { $problems.Add("$($f.Name) refers to /$ref, but its parent page $($parents[$name]) serves it at /$(if ($want) { "$want/" })$name") }
    }
  }
}

$flowRows = [regex]::Matches($readme, '(?m)^\| `(ComplianceMatrix/Flow/[^`]+)` \| (.*?) \|$')
if ($flowRows.Count -ne 6) { $problems.Add("README.md should list the six ComplianceMatrix/Flow/* settings; found $($flowRows.Count)") }
foreach ($m in $flowRows) {
  if ($m.Groups[2].Value.Trim() -ne "(empty)") { $problems.Add("README.md gives $($m.Groups[1].Value) a value; on the preview it must be empty") }
}
if ($readme -notmatch '(?m)^\| `Authentication/Registration/Enabled` \| `false` \|$') { $problems.Add("README.md: Authentication/Registration/Enabled must be false") }
$perms = $readme.Split(@("### Table permissions"), [StringSplitOptions]::None)[1].Split(@("###"), [StringSplitOptions]::None)[0]
foreach ($m in [regex]::Matches($perms, '(?m)^\| (CM Preview[^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|$')) {
  if ($m.Groups[4].Value.Trim() -ne "Read") { $problems.Add("table permission $($m.Groups[1].Value.Trim()) on $($m.Groups[2].Value.Trim()) is not Read only") }
  foreach ($role in $m.Groups[5].Value.Split(",")) {
    if (@("Authenticated Users", "Administrators") -notcontains $role.Trim()) { $problems.Add("table permission $($m.Groups[1].Value.Trim()) on $($m.Groups[2].Value.Trim()) names role '$($role.Trim())'; use Authenticated Users or Administrators") }
  }
}
if ($readme -match 'Testers') { $problems.Add("README.md names a testers role; the preview uses the site's own Authenticated Users role") }

# Syracuse University Digital Design System: colors, fonts and spacing from the tokens
$colorRx = '(?<![&\w])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?)\(\s*\d'
$css = [System.IO.File]::ReadAllText((Join-Path $webFiles "cm-matrix.css"))
$heads = [regex]::Matches($css, '/\* =+\n {3}(\d+\. [a-z]+):')
if ($heads.Count -lt 8) { $problems.Add("cm-matrix.css: expected its 8 numbered sections, found $($heads.Count)") }
$sections = @{}
for ($i = 0; $i -lt $heads.Count; $i++) {
  $end = if ($i + 1 -lt $heads.Count) { $heads[$i + 1].Index } else { $css.Length }
  $sections[$heads[$i].Groups[1].Value] = $css.Substring($heads[$i].Index, $end - $heads[$i].Index)
}
foreach ($name in $sections.Keys) {
  if ($name -eq "2. tokens") { continue }
  foreach ($m in [regex]::Matches($sections[$name], $colorRx)) { $problems.Add("cm-matrix.css section ${name}: color value $($m.Value) outside the token section") }
}
$noColor = @(Get-ChildItem -Path (Join-Path $Path "web-templates") -File) + @(Get-ChildItem -Path (Join-Path $Path "pages") -Recurse -File) + @("cm-core.js", "cm-ui.js", "cm-site.js" | ForEach-Object { Get-Item (Join-Path $webFiles $_) })
foreach ($f in $noColor) {
  foreach ($m in [regex]::Matches([System.IO.File]::ReadAllText($f.FullName), $colorRx)) { $problems.Add("$($f.Name): color value $($m.Value); use a token") }
}
# font sizes: a type token (--text-xs and up) outside the token definitions;
# also allowed: inherit, a clamp() whose ends are tokens, and the DDS reset's
# relative sizes, by selector
$fontExceptions = @{ "h1" = @("2em"); "small" = @("80%", "90%"); "sub,sup" = @("75%"); "code,kbd" = @("1em"); "code" = @(".88em") }
$rawLength = '(?<![\w-])\d*\.?\d+(?:px|rem|em|pt|%)(?![\w-])'
function Test-FontSize([string]$sel, [string]$prop, [string]$value) {
  $v = ($value -replace '\s*!important\s*$', '').Trim()
  if ($v -eq "inherit") { return $true }
  $key = $sel -replace '\s+', ''
  if ($prop -eq "font-size" -and $fontExceptions.ContainsKey($key) -and ($fontExceptions[$key] -contains $v)) { return $true }
  return ($v -match 'var\(--text-[a-z0-9]+\)') -and ($v -notmatch $rawLength)
}
$sheets = @()
foreach ($name in $sections.Keys) { if ($name -ne "2. tokens") { $sheets += @{ Name = "cm-matrix.css section $name"; Css = $sections[$name] } } }
foreach ($f in Get-ChildItem -Path (Join-Path $Path "pages") -Recurse -Filter custom.css -File) { $sheets += @{ Name = $f.FullName; Css = [System.IO.File]::ReadAllText($f.FullName) } }
foreach ($sh in $sheets) {
  $text = [regex]::Replace($sh.Css, '/\*[\s\S]*?\*/', '')
  foreach ($r in [regex]::Matches($text, '([^{}]+)\{([^{}]*)\}')) {
    foreach ($d in [regex]::Matches($r.Groups[2].Value, '(?:^|;)\s*(font-size|font)\s*:\s*([^;]*)')) {
      if (-not (Test-FontSize $r.Groups[1].Value.Trim() $d.Groups[1].Value $d.Groups[2].Value)) { $problems.Add("$($sh.Name): $($r.Groups[1].Value.Trim()) { $($d.Groups[1].Value): $($d.Groups[2].Value.Trim()) }; use a type token") }
    }
  }
}
$fontFiles = @(Get-ChildItem -Path (Join-Path $Path "pages") -Recurse -File | Where-Object { $_.Extension -in ".html", ".js" }) + @(Get-ChildItem -Path (Join-Path $Path "web-templates") -File) + @("cm-ui.js", "cm-site.js", "cm-core.js" | ForEach-Object { Get-Item (Join-Path $webFiles $_) })
foreach ($f in $fontFiles) {
  $text = [System.IO.File]::ReadAllText($f.FullName)
  foreach ($m in [regex]::Matches($text, 'style="([^"]*)"')) {
    foreach ($d in [regex]::Matches($m.Groups[1].Value, '(?:^|;)\s*(font-size|font)\s*:\s*([^;]*)')) {
      if (-not (Test-FontSize "style attribute" $d.Groups[1].Value $d.Groups[2].Value)) { $problems.Add("$($f.Name): style attribute $($d.Groups[1].Value): $($d.Groups[2].Value.Trim()); use a type token") }
    }
  }
  if ($f.Extension -eq ".js") {
    foreach ($m in [regex]::Matches($text, '\bfontSize\s*:\s*([^,}\n]+)')) {
      if (-not (Test-FontSize "style object" "font-size" ($m.Groups[1].Value -replace '"', ''))) { $problems.Add("$($f.Name): fontSize: $($m.Groups[1].Value.Trim()); use a type token") }
    }
  }
}
$pageCss = @(@{ Name = "cm-matrix.css section 8. pages"; Css = $sections["8. pages"] })
foreach ($f in Get-ChildItem -Path (Join-Path $Path "pages") -Recurse -Filter custom.css -File) { $pageCss += @{ Name = $f.FullName; Css = [System.IO.File]::ReadAllText($f.FullName) } }
foreach ($f in @(Get-ChildItem -Path (Join-Path $Path "pages") -Recurse -Filter *.html -File) + @(Get-ChildItem -Path (Join-Path $Path "web-templates") -File)) {
  $inline = ([regex]::Matches([System.IO.File]::ReadAllText($f.FullName), 'style="([^"]*)"') | ForEach-Object { $_.Groups[1].Value }) -join ";"
  $pageCss += @{ Name = $f.FullName; Css = $inline }
}
foreach ($p in $pageCss) {
  $p.Css = [regex]::Replace($p.Css, '/\*[\s\S]*?\*/', '')   # comments are not rules
  foreach ($m in [regex]::Matches($p.Css, 'font-family\s*:\s*([^;}]*)')) {
    if ($m.Groups[1].Value.Trim() -notmatch '^(var\(--[a-z0-9-]+\)|inherit)$') { $problems.Add("$($p.Name): font-family $($m.Groups[1].Value.Trim()); use a font token") }
  }
  foreach ($m in [regex]::Matches($p.Css, '(?:^|[;{\s])((?:margin|padding|gap|row-gap|column-gap)(?:-[a-z]+)?)\s*:\s*([^;}]*)')) {
    if ($m.Groups[2].Value -match '(?<![\w-])(?:[2-9]|\d{2,})(?:\.\d+)?(?:px|rem|em)\b') { $problems.Add("$($p.Name): $($m.Groups[1].Value): $($m.Groups[2].Value.Trim()); use a spacing token") }
  }
}

# page copy: written so Design Studio's canvas can draw it. The canvas reads
# a page copy as HTML before Liquid runs and shows Liquid output as escaped
# text, so: (1) no Liquid inside a tag; (2) Liquid never builds a tag: no
# markup inside a capture; (3) no "<" followed by a letter or "/" anywhere
# inside Liquid, and no angle bracket in a Liquid string. Write complete
# literal tags in if or case branches, and put values in hidden data-k spans.
foreach ($f in Get-ChildItem -Path (Join-Path $Path "pages") -Recurse -Filter page-copy.html -File) {
  $text = [System.IO.File]::ReadAllText($f.FullName)
  $text = [regex]::Replace($text, '\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}', '')
  $noHtmlComments = [regex]::Replace($text, '<!--[\s\S]*?-->', '')
  foreach ($m in [regex]::Matches($noHtmlComments, '</?[a-zA-Z][^>]*?(?:\{\{|\{%)')) {
    $snip = $m.Value; if ($snip.Length -gt 80) { $snip = $snip.Substring(0, 80) }
    $problems.Add("$($f.FullName): Liquid inside a tag ($snip); write the complete tag in an if or case branch, or put the value in a hidden data-k span")
  }
  $open = New-Object System.Collections.Generic.Stack[System.Text.RegularExpressions.Match]
  foreach ($m in [regex]::Matches($text, '\{%-?\s*(capture|endcapture)\b[^%]*%\}')) {
    if ($m.Groups[1].Value -eq 'capture') { $open.Push($m) }
    elseif ($open.Count) {
      $o = $open.Pop(); $start = $o.Index + $o.Length
      if ($text.Substring($start, $m.Index - $start) -match '</?[a-zA-Z]') { $problems.Add("$($f.FullName): markup in a capture ($($o.Value)); write the tags directly in the page") }
    }
  }
  foreach ($m in [regex]::Matches($text, '\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}')) {
    $snip = $m.Value; if ($snip.Length -gt 80) { $snip = $snip.Substring(0, 80) }
    if ($m.Value -match '"[^"]*[<>][^"]*"|''[^'']*[<>][^'']*''') { $problems.Add("$($f.FullName): an angle bracket in a Liquid string ($snip); use another marker, such as [High]") }
    if ($m.Value -match '<[a-zA-Z/]') { $problems.Add("$($f.FullName): a tag inside Liquid ($snip); Liquid must not write or build a tag") }
  }
}

if ($problems.Count) {
  Write-Host "FAILED: $($problems.Count) problem(s)" -ForegroundColor Red
  $problems | ForEach-Object { Write-Host "  $_" }
  exit 1
}
Write-Host "OK: $($js.Count) script files, no <script text, no em dashes, imports and file references resolve, preview settings Read only with no flows, colors, fonts, font sizes and spacing from the DDS tokens, page copy the Design Studio canvas can draw." -ForegroundColor Green
