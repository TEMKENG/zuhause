$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$icons = Join-Path $PSScriptRoot '../src-tauri/icons'
$logo = [Drawing.Image]::FromFile((Resolve-Path "$icons/icon.png").Path)
try {
    foreach ($layout in @(@('sidebar',164,314,112),@('header',150,57,48))) {
        $name, $width, $height, $size = $layout
        $bitmap = [Drawing.Bitmap]::new($width, $height, [Drawing.Imaging.PixelFormat]::Format24bppRgb)
        $g = [Drawing.Graphics]::FromImage($bitmap)
        try {
            $g.Clear([Drawing.Color]::White)
            $g.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $g.DrawImage($logo, [int](($width-$size)/2), [int](($height-$size)/2), $size, $size)
            $bitmap.Save("$icons/nsis-$name.bmp", [Drawing.Imaging.ImageFormat]::Bmp)
        } finally { $g.Dispose(); $bitmap.Dispose() }
    }
} finally { $logo.Dispose() }
