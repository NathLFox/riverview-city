param([string]$Exe, [string]$Out, [string]$Script, [string]$Prof)
$r = Split-Path (Split-Path $PSScriptRoot); $o = "$r/dev/rv/$Out.json"; if (Test-Path $o) { Remove-Item $o }
$env:RV_PROFILE = $Prof; $env:RV_SELFTEST = $o; $env:RV_SCRIPT = "$PSScriptRoot/$Script.js"; $t0 = Get-Date; Start-Process "$r/$Exe"
while (-not (Test-Path $o) -and ((Get-Date) - $t0).TotalSeconds -lt 120) { Start-Sleep 1 }; "$Out took $([int]((Get-Date) - $t0).TotalSeconds) s"
