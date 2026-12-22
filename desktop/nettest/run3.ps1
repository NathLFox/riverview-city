# Three copies of the desktop app at once: a host and two guests.
param([string]$Host1 = "host9", [string]$Guest1 = "guest9", [string]$Guest2 = "guest9b")
$d = Split-Path $PSScriptRoot; $t = $PSScriptRoot; $exe = "$d\node_modules\electron\dist\electron.exe"; $all = @(@("h", $Host1), @("g", $Guest1), @("u", $Guest2)); $env:RV_TIMEOUT = "150"
foreach ($a in $all) { Remove-Item "$t\$($a[1]).json", "$t\$($a[1]).png" -ErrorAction SilentlyContinue; $env:RV_PROFILE = $a[0]; $env:RV_SELFTEST = "$t\$($a[1]).json"; $env:RV_SCRIPT = "$t\$($a[1]).js"; $null = Start-Process -FilePath $exe -ArgumentList "`"$d`"" -PassThru; Start-Sleep 2 }
$n = 0; while (($all | Where-Object { -not (Test-Path "$t\$($_[1]).json") }) -and $n -lt 160) { Start-Sleep 1; $n += 1 }; "waited $n s"
