# before/after sheet for one sports car: powershell -File dev\ba.ps1 <kind> <out.png>  (before pictures in dev\rv\before)
param($k,$out) Add-Type -AssemblyName System.Drawing; $d="$PSScriptRoot\rv\"; $o=New-Object Drawing.Bitmap 1500,2350; $g=[Drawing.Graphics]::FromImage($o); $y=0
foreach($n in 'up','hf','hr','f','r','s'){ $x=0; foreach($p in 'before\',''){ $im=[Drawing.Image]::FromFile("${d}${p}sp-$n-$k.jpg"); $g.DrawImage($im,(New-Object Drawing.Rectangle $x,$y,748,390),(New-Object Drawing.Rectangle 240,140,720,375),'Pixel'); $im.Dispose(); $x=752}; $y+=392 }
$o.Save($out)
