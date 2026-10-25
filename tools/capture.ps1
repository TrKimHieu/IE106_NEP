# Capture the current emulator screen: screenshot + uiautomator XML + flat JSON of visible nodes.
# Usage:  .\tools\capture.ps1 -Name onboarding-1
#         .\tools\capture.ps1 -Name onboarding-1 -Tap 540,2185   # tap AFTER capturing, to move on
param(
  [Parameter(Mandatory)][string]$Name,
  [int[]]$Tap,
  [string]$Out = "$PSScriptRoot\..\reference"
)
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
$dir = Join-Path $Out $Name
New-Item -ItemType Directory -Force $dir | Out-Null

# adb pull (not `>`): PowerShell 5.1 redirection corrupts binary PNGs.
& $adb shell screencap -p /sdcard/_s.png
& $adb pull /sdcard/_s.png "$dir\screen.png" | Out-Null
& $adb shell uiautomator dump /sdcard/_u.xml | Out-Null
& $adb pull /sdcard/_u.xml "$dir\ui.xml" | Out-Null

# -Encoding UTF8 is required, otherwise Vietnamese/em-dash text turns into mojibake.
$xml = [xml](Get-Content "$dir\ui.xml" -Raw -Encoding UTF8)
$nodes = foreach ($n in $xml.SelectNodes("//node")) {
  if ($n.text -or $n.'content-desc' -or $n.clickable -eq 'true') {
    [pscustomobject]@{
      text      = $n.text
      desc      = $n.'content-desc'
      cls       = ($n.class -replace '^.*\.', '')
      id        = $n.'resource-id'
      bounds    = $n.bounds
      clickable = ($n.clickable -eq 'true')
      checked   = ($n.checked -eq 'true')
    }
  }
}
$nodes | ConvertTo-Json -Depth 3 | Set-Content "$dir\nodes.json" -Encoding UTF8
"{0}: {1} nodes -> {2}" -f $Name, @($nodes).Count, $dir

if ($Tap) { & $adb shell input tap $Tap[0] $Tap[1]; Start-Sleep -Milliseconds 1200 }
