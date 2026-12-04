$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$public = Join-Path $PSScriptRoot '../../public'
$images = @{}
$sizes = @(16, 24, 32, 48, 64, 128, 192, 256, 512)
foreach ($size in $sizes) {
    $bitmap = [Drawing.Bitmap]::new($size, $size)
    $canvas = [Drawing.Graphics]::FromImage($bitmap)
    $canvas.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $canvas.ScaleTransform($size / 64, $size / 64)
    $navy = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(19, 34, 57))
    $blue = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(66, 153, 235))
    $mint = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(108, 255, 207))
    $fold = [Drawing.Pen]::new([Drawing.Color]::FromArgb(30, 78, 131), 2)
    $memory = [IO.MemoryStream]::new()
    try {
        $canvas.FillEllipse($navy, 1, 1, 62, 62)
        $canvas.FillPolygon($blue, [Drawing.Point[]]@(
            [Drawing.Point]::new(9, 24), [Drawing.Point]::new(24, 19), [Drawing.Point]::new(40, 24),
            [Drawing.Point]::new(55, 19), [Drawing.Point]::new(55, 45), [Drawing.Point]::new(40, 50),
            [Drawing.Point]::new(24, 45), [Drawing.Point]::new(9, 50)))
        $canvas.DrawLine($fold, 24, 19, 24, 45)
        $canvas.DrawLine($fold, 40, 24, 40, 50)
        $canvas.FillPolygon($mint, [Drawing.Point[]]@(
            [Drawing.Point]::new(20, 29), [Drawing.Point]::new(44, 29), [Drawing.Point]::new(32, 46)))
        $canvas.FillEllipse($mint, 19, 10, 26, 28)
        $canvas.FillEllipse($navy, 27, 18, 10, 10)
        $bitmap.Save($memory, [Drawing.Imaging.ImageFormat]::Png)
        $images[$size] = $memory.ToArray()
    } finally {
        foreach ($resource in @($memory, $fold, $mint, $blue, $navy, $canvas, $bitmap)) { $resource.Dispose() }
    }
}
foreach ($size in @(192, 512)) {
    [IO.File]::WriteAllBytes((Join-Path $public "icon-$size.png"), $images[$size])
}
$iconSizes = @($sizes | Where-Object { $_ -le 256 })
$writer = [IO.BinaryWriter]::new([IO.File]::Create((Join-Path $public 'archive.ico')))
try {
    $writer.Write([uint16]0)
    $writer.Write([uint16]1)
    $writer.Write([uint16]$iconSizes.Count)
    $offset = 6 + 16 * $iconSizes.Count
    foreach ($size in $iconSizes) {
        $writer.Write([byte]($size % 256))
        $writer.Write([byte]($size % 256))
        $writer.Write([uint16]0)
        $writer.Write([uint16]1)
        $writer.Write([uint16]32)
        $writer.Write([uint32]$images[$size].Length)
        $writer.Write([uint32]$offset)
        $offset += $images[$size].Length
    }
    foreach ($size in $iconSizes) { $writer.Write([byte[]]$images[$size]) }
} finally { $writer.Dispose() }
