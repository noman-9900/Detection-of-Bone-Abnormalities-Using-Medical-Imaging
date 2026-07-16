$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$zipName = "Bone-abnormality-project.zip"
if (Test-Path $zipName) { Remove-Item $zipName -Force }

$excludeNames = @("node_modules", ".next", "out", "__pycache__", "venv", ".venv", "env",
                  "uploads", "outputs", "output", ".git", ".idea", ".vscode",
                  ".pytest_cache", ".next/cache", $zipName)

$top = Get-ChildItem -Path $PSScriptRoot -Force | Where-Object {
    $excludeNames -notcontains $_.Name
}

# Walk each top item; for directories, filter out excluded subdirs/files too.
$tempStage = Join-Path $env:TEMP ("bone-stage-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $tempStage | Out-Null

try {
    foreach ($item in $top) {
        $dest = Join-Path $tempStage $item.Name
        if ($item.PSIsContainer) {
            robocopy $item.FullName $dest /E /XD node_modules .next out __pycache__ venv .venv env .git .idea .vscode .pytest_cache /XF *.pyc /NFL /NDL /NJH /NJS /NC /NS /NP | Out-Null
        } else {
            Copy-Item $item.FullName $dest -Force
        }
    }

    Compress-Archive -Path (Join-Path $tempStage "*") -DestinationPath (Join-Path $PSScriptRoot $zipName) -Force
} finally {
    Remove-Item $tempStage -Recurse -Force -ErrorAction SilentlyContinue
}

$size = (Get-Item (Join-Path $PSScriptRoot $zipName)).Length / 1MB
Write-Host ""
Write-Host ("Created {0} ({1:N1} MB)" -f $zipName, $size) -ForegroundColor Green
