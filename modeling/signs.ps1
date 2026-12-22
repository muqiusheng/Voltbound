# Base64 keeps the label text independent of the Windows console code page.
param([string]$Encoded)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$definitions = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Encoded)) | ConvertFrom-Json
foreach ($entry in $definitions) {
  $bmp = [Drawing.Bitmap]::new([int]$entry.w,192)
  $g = [Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $font = [Drawing.FontFamily]::new($entry.family)
  $path = [Drawing.Drawing2D.GraphicsPath]::new()
  $path.AddString($entry.label,$font,[int]$entry.bold,160,[Drawing.Point]::Empty,[Drawing.StringFormat]::GenericTypographic)
  $b = $path.GetBounds()
  $sx = ($bmp.Width-18)/$b.Width
  $sy = 164/$b.Height
  $matrix = [Drawing.Drawing2D.Matrix]::new($sx,0,0,$sy,(9-$b.X*$sx),(14-$b.Y*$sy))
  $path.Transform($matrix)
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
  $matrix.Dispose()
  $path.Dispose()
  $font.Dispose()
  $g.Dispose()
  $bmp.Dispose()
}
