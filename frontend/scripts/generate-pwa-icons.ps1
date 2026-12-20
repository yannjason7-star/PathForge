# Generates the PathForge PWA icons (PNG) from the brand palette.
# Usage: powershell -ExecutionPolicy Bypass -File frontend/scripts/generate-pwa-icons.ps1
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $root "public\icons"
$appDir = Join-Path $root "app"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function New-PathForgeIcon {
  param(
    [int]$Size,
    [string]$OutputPath,
    [double]$ContentScale = 1.0
  )

  $bmp = New-Object System.Drawing.Bitmap $Size, $Size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

  # Full-bleed navy gradient background (safe for maskable cropping).
  $rect = New-Object System.Drawing.Rectangle 0, 0, $Size, $Size
  $navy = [System.Drawing.ColorTranslator]::FromHtml("#081e2c")
  $navyEnd = [System.Drawing.ColorTranslator]::FromHtml("#0c3042")
  $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $navy, $navyEnd, 45)
  $g.FillRectangle($bgBrush, $rect)

  # Ambient teal / gold glows.
  $teal = [System.Drawing.ColorTranslator]::FromHtml("#087f71")
  $gold = [System.Drawing.ColorTranslator]::FromHtml("#c5a059")
  $tealGlow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(85, $teal))
  $g.FillEllipse($tealGlow, [int]($Size * 0.42), [int](-$Size * 0.18), [int]($Size * 0.85), [int]($Size * 0.85))
  $goldGlow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(55, $gold))
  $g.FillEllipse($goldGlow, [int](-$Size * 0.22), [int]($Size * 0.52), [int]($Size * 0.8), [int]($Size * 0.8))

  # Scale the foreground around the center for maskable safe-zone.
  $cx = $Size / 2.0
  $cy = $Size / 2.0
  $g.TranslateTransform([float]$cx, [float]$cy)
  $g.ScaleTransform([float]$ContentScale, [float]$ContentScale)
  $g.TranslateTransform([float](-$cx), [float](-$cy))

  # "PF" monogram.
  $family = New-Object System.Drawing.FontFamily "Segoe UI"
  $font = New-Object System.Drawing.Font(
    $family,
    [float]($Size * 0.34),
    [System.Drawing.FontStyle]::Bold,
    [System.Drawing.GraphicsUnit]::Pixel
  )
  $format = New-Object System.Drawing.StringFormat
  $format.Alignment = [System.Drawing.StringAlignment]::Center
  $format.LineAlignment = [System.Drawing.StringAlignment]::Center
  $textRect = New-Object System.Drawing.RectangleF 0, ([float](-$Size * 0.02)), ([float]$Size), ([float]($Size * 0.74))
  $g.DrawString("PF", $font, [System.Drawing.Brushes]::White, $textRect, $format)

  # Forge path line + milestone nodes.
  $lineY = [float]($cy + $Size * 0.225)
  $linePenWidth = [float]($Size * 0.034)
  $linePen = New-Object System.Drawing.Pen $teal, $linePenWidth
  $linePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $linePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $leftX = [float]($cx - $Size * 0.2)
  $rightX = [float]($cx + $Size * 0.2)
  $g.DrawLine($linePen, $leftX, $lineY, $rightX, $lineY)

  $goldBrush = New-Object System.Drawing.SolidBrush $gold
  $whiteBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
  $dotR = [float]($Size * 0.034)
  $g.FillEllipse($goldBrush, [float]($leftX - $dotR), [float]($lineY - $dotR), [float]($dotR * 2), [float]($dotR * 2))
  $midR = [float]($Size * 0.026)
  $g.FillEllipse($whiteBrush, [float]($cx - $midR), [float]($lineY - $midR), [float]($midR * 2), [float]($midR * 2))
  $g.FillEllipse($goldBrush, [float]($rightX - $dotR), [float]($lineY - $dotR), [float]($dotR * 2), [float]($dotR * 2))

  $bmp.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
}

New-PathForgeIcon -Size 192 -OutputPath (Join-Path $outDir "icon-192.png")
New-PathForgeIcon -Size 512 -OutputPath (Join-Path $outDir "icon-512.png")
New-PathForgeIcon -Size 512 -OutputPath (Join-Path $outDir "icon-maskable-512.png") -ContentScale 0.72
New-PathForgeIcon -Size 180 -OutputPath (Join-Path $outDir "apple-touch-icon.png")
New-PathForgeIcon -Size 64 -OutputPath (Join-Path $appDir "icon.png")

Write-Output "PathForge PWA icons generated in $outDir"
