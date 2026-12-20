# Generates deterministic placeholder/preview rasters for widgets, Open Graph,
# and the Google Play feature graphic using System.Drawing (Windows).
# Replace these with real screenshots/design exports before store submission.
Add-Type -AssemblyName System.Drawing

function New-RoundedRect {
    param([float]$x, [float]$y, [float]$w, [float]$h, [float]$r)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $path.AddArc($x, $y, $d, $d, 180, 90)
    $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function New-CardCanvas {
    param([int]$w, [int]$h, [string]$title, [string]$headline, [string]$subline, [string]$accentHex, [string]$outPath)
    $dir = Split-Path -Parent $outPath
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    $rect = New-Object System.Drawing.Rectangle(0, 0, $w, $h)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, [System.Drawing.ColorTranslator]::FromHtml('#090B10'), [System.Drawing.ColorTranslator]::FromHtml('#171B2A'), 45)
    $g.FillRectangle($bgBrush, $rect)

    $accent = [System.Drawing.ColorTranslator]::FromHtml($accentHex)
    $glowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(40, $accent))
    $g.FillEllipse($glowBrush, [float]($w * 0.55), [float](-$h * 0.35), [float]($w * 0.9), [float]($w * 0.9))

    $cardX = [float]($w * 0.10); $cardY = [float]($h * 0.12)
    $cardW = [float]($w * 0.80); $cardH = [float]($h * 0.76)
    $cardPath = New-RoundedRect $cardX $cardY $cardW $cardH ([float]($h * 0.09))
    $cardBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(220, 22, 27, 40))
    $g.FillPath($cardBrush, $cardPath)
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(55, 255, 255, 255), [float]1.5)
    $g.DrawPath($pen, $cardPath)

    $smallFontSize = [float]($h * 0.065)
    $bigFontSize = [float]($h * 0.20)
    $subFontSize = [float]($h * 0.065)
    $titleFont = New-Object System.Drawing.Font('Segoe UI', $smallFontSize, [System.Drawing.FontStyle]::Bold)
    $bigFont = New-Object System.Drawing.Font('Segoe UI', $bigFontSize, [System.Drawing.FontStyle]::Bold)
    $subFont = New-Object System.Drawing.Font('Segoe UI', $subFontSize, [System.Drawing.FontStyle]::Regular)
    $white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(245, 248, 250, 252))
    $muted = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(190, 203, 213, 225))
    $accentBrush = New-Object System.Drawing.SolidBrush($accent)

    $left = [float]($cardX + $cardW * 0.09)
    $g.DrawString($title.ToUpperInvariant(), $titleFont, $accentBrush, $left, [float]($cardY + $cardH * 0.12))
    $g.DrawString($headline, $bigFont, $white, $left, [float]($cardY + $cardH * 0.28))
    $g.DrawString($subline, $subFont, $muted, $left, [float]($cardY + $cardH * 0.68))

    $g.Dispose()
    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

$root = Split-Path -Parent $PSScriptRoot
$widgets = Join-Path $root 'assets\widgets'
New-CardCanvas 320 320 'Next Alarm' '07:30' 'In 8h 12m · Mon–Fri' '#FF3B5C' (Join-Path $widgets 'next-alarm-small.png')
New-CardCanvas 320 320 'Timer' '05:00' 'Running · Tap to pause' '#3B82F6' (Join-Path $widgets 'timer-small.png')
New-CardCanvas 680 320 'Focus' '25:00' 'Deep Work · Session 2 of 4' '#8B5CF6' (Join-Path $widgets 'focus-medium.png')
New-CardCanvas 360 360 'Next Alarm' '07:30' 'Wake up with Math challenge' '#FF3B5C' (Join-Path $widgets 'next-alarm-ios.png')
New-CardCanvas 360 360 'Timer' '05:00' 'Running · Tap to pause' '#3B82F6' (Join-Path $widgets 'timer-ios.png')
New-CardCanvas 720 360 'Focus' '25:00' 'Deep Work · Session 2 of 4' '#8B5CF6' (Join-Path $widgets 'focus-ios.png')
New-CardCanvas 1200 630 'ByDrop Alarm' 'Wake up on your terms' 'Smart alarms, wake-up challenges, focus timer' '#FF3B5C' (Join-Path $root 'website\public\og-image.png')
New-CardCanvas 1024 500 'ByDrop Alarm' 'Wake up on your terms' 'Smart alarms · Wake-up challenges · Focus timer' '#FF3B5C' (Join-Path $root 'store-assets\play-feature-graphic-1024x500.png')
Write-Output 'Generated widget previews, OG image, and Play feature graphic.'
