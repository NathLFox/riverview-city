# Runs a host copy and a guest copy of the desktop app side by side, each playing out a script; reports land in this folder.
param([string]$Host1 = "host", [string]$Guest1 = "guest")
$d = Split-Path $PSScriptRoot; $t = $PSScriptRoot; $exe = "$d\node_modules\electron\dist\electron.exe"
Remove-Item "$t\$Host1.json","$t\$Host1.png","$t\$Guest1.json","$t\$Guest1.png" -ErrorAction SilentlyContinue
$env:RV_TIMEOUT = "120"
$env:RV_PROFILE = "h"; $env:RV_SELFTEST = "$t\$Host1.json"; $env:RV_SCRIPT = "$t\$Host1.js"; $h = Start-Process -FilePath $exe -ArgumentList "`"$d`"" -PassThru
Start-Sleep 4
$env:RV_PROFILE = "g"; $env:RV_SELFTEST = "$t\$Guest1.json"; $env:RV_SCRIPT = "$t\$Guest1.js"; $g = Start-Process -FilePath $exe -ArgumentList "`"$d`"" -PassThru
$n = 0; while ((-not (Test-Path "$t\$Host1.json") -or -not (Test-Path "$t\$Guest1.json")) -and $n -lt 130) { Start-Sleep 2; $n += 2 }
"waited $n s; host done $($h.HasExited), guest done $($g.HasExited)"
