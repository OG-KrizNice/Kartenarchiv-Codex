$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    npm.cmd start
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}
