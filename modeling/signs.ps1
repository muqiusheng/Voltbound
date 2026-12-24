# Base64 keeps the label text independent of the Windows console code page.
param([string]$Encoded)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$definitions = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Encoded)) | ConvertFrom-Json
foreach ($entry in $definitions) {
  $h = if ($entry.h) { [int]$entry.h } else { 192 }
  $bmp = [Drawing.Bitmap]::new([int]$entry.w,$h)
  $g = [Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $font = [Drawing.FontFamily]::new($entry.family)
  $path = [Drawing.Drawing2D.GraphicsPath]::new()
  $count = if ($entry.vertical) { $entry.label.Length } else { 1 }
  for ($i=0; $i -lt $count; $i++) {
    $text = if ($entry.vertical) { $entry.label.Substring($i,1) } else { $entry.label }
    $glyph = [Drawing.Drawing2D.GraphicsPath]::new()
    $glyph.AddString($text,$font,[int]$entry.bold,160,[Drawing.Point]::Empty,[Drawing.StringFormat]::GenericTypographic)
    $b = $glyph.GetBounds()
    $sx = ($bmp.Width-18)/$b.Width
    $sy = 164/$b.Height
    if ($entry.vertical) {
      $sx = $sy = [Math]::Min($sx,$sy)
    }
    $dx = $bmp.Width/2-($b.X+$b.Width/2)*$sx
    $dy = ($i+0.5)*$h/$count-($b.Y+$b.Height/2)*$sy
    $matrix = [Drawing.Drawing2D.Matrix]::new($sx,0,0,$sy,$dx,$dy)
    $glyph.Transform($matrix)
    $path.AddPath($glyph,$false)
    $glyph.Dispose()
    $matrix.Dispose()
  }
  $g.FillPath([Drawing.Brushes]::White,$path)
  if ($entry.stroke) {
    $pen = [Drawing.Pen]::new([Drawing.Color]::White, [float]$entry.stroke)
    $pen.LineJoin = 'Round'
    $g.DrawPath($pen,$path)
    $pen.Dispose()
  }
  $out = [IO.MemoryStream]::new()
  $bmp.Save($out,[Drawing.Imaging.ImageFormat]::Png)
  [Convert]::ToBase64String($out.ToArray())
  $out.Dispose()
  $path.Dispose()
  $font.Dispose()
  $g.Dispose()
  $bmp.Dispose()
}

# The archived job fair notice contains the circular seal centred at (199,216).
$source = [Drawing.Bitmap]::new((Resolve-Path 'references/round1/images/ref1_embedded_1.jpg').Path)
$seal = [Drawing.Bitmap]::new(80,80)
for ($y=0; $y -lt 80; $y++) {
  for ($x=0; $x -lt 80; $x++) {
    if (($x-39.5)*($x-39.5)+($y-39.5)*($y-39.5) -gt 1600) { continue }
    $pixel = $source.GetPixel($x+159,$y+176)
    $alpha = [Math]::Min(255,[Math]::Max(0,(245-[int]$pixel.G)*3))
    $seal.SetPixel($x,$y,[Drawing.Color]::FromArgb($alpha,255,255,255))
  }
}
$out = [IO.MemoryStream]::new()
$seal.Save($out,[Drawing.Imaging.ImageFormat]::Png)
[Convert]::ToBase64String($out.ToArray())
$out.Dispose()
$seal.Dispose()
$source.Dispose()
