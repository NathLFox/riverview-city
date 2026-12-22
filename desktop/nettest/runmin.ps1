# host12 and guest12, with the host's window minimised for 12 s, then the guest's for 12 s
Add-Type 'using System;using System.Runtime.InteropServices;public class W{[DllImport("user32.dll")]public static extern bool ShowWindowAsync(IntPtr h,int c);}'
$d = Split-Path $PSScriptRoot; $t = $PSScriptRoot; $exe = "$d\node_modules\electron\dist\electron.exe"; $env:RV_TIMEOUT = "110"; $ps = @()
foreach ($a in @(@("h", "host12"), @("g", "guest12"))) { Remove-Item "$t\$($a[1]).json" -ErrorAction SilentlyContinue; $env:RV_PROFILE = $a[0]; $env:RV_SELFTEST = "$t\$($a[1]).json"; $env:RV_SCRIPT = "$t\$($a[1]).js"; $ps += Start-Process -FilePath $exe -ArgumentList "`"$d`"" -PassThru; Start-Sleep 2 }
Start-Sleep 14; $now = { [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() }; $log = @()
foreach ($i in 0, 1) { $ps[$i].Refresh(); $h = $ps[$i].MainWindowHandle; $a = & $now; $null = [W]::ShowWindowAsync($h, 6); Start-Sleep 12; $null = [W]::ShowWindowAsync($h, 4); $log += "[$a,$(& $now)]"; Start-Sleep 2 }
"[" + ($log -join ",") + "]" | Out-File -Encoding ascii "$t\min.json"
$n = 0; while ((-not (Test-Path "$t\host12.json") -or -not (Test-Path "$t\guest12.json")) -and $n -lt 60) { Start-Sleep 1; $n++ }; "done after $n"
