$ErrorActionPreference = 'Stop'
$envf = Join-Path $PSScriptRoot '..\..\tools\env.ps1'; if (Test-Path $envf) { . $envf }
Set-Location (Join-Path $PSScriptRoot '..')
$env:NEXT_PUBLIC_USE_MOCKS = 'true'
npm run dev
if ($LASTEXITCODE) { exit $LASTEXITCODE }
