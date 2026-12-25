$ErrorActionPreference = 'Stop'
$envf = Join-Path $PSScriptRoot '..\..\tools\env.ps1'; if (Test-Path $envf) { . $envf }
Set-Location (Join-Path $PSScriptRoot '..')
npm ci; if ($LASTEXITCODE) { exit $LASTEXITCODE }; npm run build
if ($LASTEXITCODE) { exit $LASTEXITCODE }
