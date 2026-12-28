$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
npm.cmd ci --no-audit --no-fund
if ($LASTEXITCODE) { throw 'npm ci failed' }
npm.cmd run build
if ($LASTEXITCODE) { throw 'Web build failed' }
if (-not (Test-Path -LiteralPath '.venv\Scripts\python.exe')) {
    python -m venv .venv
    if ($LASTEXITCODE) { throw 'Python venv creation failed' }
}
.\.venv\Scripts\python.exe -m pip install PyYAML==6.0.5 PyInstaller==6.22.3
if ($LASTEXITCODE) { throw 'Python packages could not be installed' }
.\.venv\Scripts\python.exe -m PyInstaller --noconfirm --onefile --windowed --name SkillShelf --icon SkillShelf.ico --add-data 'index.html;.' --add-data 'app.js;.' --add-data 'app.css;.' --add-data 'THIRD_PARTY_NOTICES.txt;.' main.py
if ($LASTEXITCODE) { throw 'Windows build failed' }
Write-Output 'Built dist\SkillShelf.exe'
