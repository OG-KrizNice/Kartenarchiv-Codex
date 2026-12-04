$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '../..')
try {
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Der Web-Build ist fehlgeschlagen.' }
    $version = (Get-Content -Raw -LiteralPath 'package.json' | ConvertFrom-Json).version
    $output = Join-Path (Get-Location) 'windows-build'
    New-Item -ItemType Directory -Force -Path $output | Out-Null
    $assets = Join-Path $output 'archive-web.zip'
    Compress-Archive -Path 'dist/*' -DestinationPath $assets -Force
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
    $exe = Join-Path $output "Mein-Kartenarchiv-$version-Windows-x64.exe"
    & $compiler /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /reference:System.IO.Compression.dll /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /win32icon:public/archive.ico "/resource:$assets,archive-web.zip" "/out:$exe" (Join-Path $PSScriptRoot 'Launcher.cs')
    if ($LASTEXITCODE -ne 0) { throw 'Die EXE konnte nicht kompiliert werden.' }
    Get-Item -LiteralPath $exe
} finally { Pop-Location }
