# one run of the packaged app with a script: packed.ps1 -Out name -Script name
param([string]$Out, [string]$Script)
$r = Split-Path (Split-Path $PSScriptRoot); $o = "$r/dev/rv/$Out.json"; if (Test-Path $o) { Remove-Item $o }
$env:RV_PROFILE = 'pk'; $env:RV_SELFTEST = $o; $env:RV_SCRIPT = "$PSScriptRoot/$Script.js"
Start-Process "$r/desktop/dist/Riverview City 1996.exe"; $n = 0; while (-not (Test-Path $o) -and $n -lt 110) { Start-Sleep 1; $n++ }; "$Out waited $n s"
