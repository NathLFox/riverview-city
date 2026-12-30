# how a never-seen-before copy of the packaged app starts: a timeline of its processes and of the virus scanner
param([string]$Tag = 'a')
$r = Split-Path (Split-Path $PSScriptRoot); $exe = "$r/dev/rv/first-$Tag.exe"; $o = "$r/dev/rv/first-$Tag.json"
Copy-Item "$r/desktop/dist/Riverview City 1996.exe" $exe -Force; $f = [IO.File]::Open($exe, 'Append'); $f.WriteByte((Get-Random -Maximum 255)); $f.Close(); if (Test-Path $o) { Remove-Item $o }
$env:RV_PROFILE = 'fr'; $env:RV_SELFTEST = $o; $env:RV_SCRIPT = "$PSScriptRoot/towncheck.js"
$t0 = Get-Date; Start-Process $exe; $last = ''
while (-not (Test-Path $o) -and ((Get-Date) - $t0).TotalSeconds -lt 240) {
  Start-Sleep 3; $p = Get-CimInstance Win32_Process | Where-Object { $_.Name -match "^first-$Tag|^Riverview City" }
  $kinds = ($p | ForEach-Object { $k = if ($_.CommandLine -match '--type=([a-z-]+)') { $matches[1] } else { 'main' }; "$k" + ' cpu' + [int](($_.UserModeTime + $_.KernelModeTime) / 1e7) }) -join ', '
  $av = Get-CimInstance Win32_PerfFormattedData_PerfProc_Process -Filter "Name='MsMpEng'" ; $line = "$kinds | scanner $($av.PercentProcessorTime)%"
  "{0,4} s  {1}" -f [int]((Get-Date) - $t0).TotalSeconds, $line
}
