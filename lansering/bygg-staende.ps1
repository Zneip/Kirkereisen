$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$env:ELECTRON_RUN_AS_NODE=$null
$env:KIRKEREISEN_FILM_ROOT='cache/game-0.41.1'
if (!(Test-Path -LiteralPath 'cache/game-0.41.1/src/game.js')) {
    throw 'Legg src og blender fra Kirkereisen 0.41.1 i cache/game-0.41.1 først.'
}
& .\node_modules\electron\dist\electron.exe .\capture.cjs movie alle 1440 30 portrait 2>&1 | ForEach-Object { "$_" }
if ($LASTEXITCODE -ne 0) {exit $LASTEXITCODE}
& .\eksporter-staende.ps1