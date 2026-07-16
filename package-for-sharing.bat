@echo off
setlocal
cd /d "%~dp0"

echo ============================================================
echo  Packaging project for sharing...
echo  Excluding: venv, node_modules, __pycache__, .next, uploads, outputs
echo ============================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0package-for-sharing.ps1"
if errorlevel 1 (
    echo [ERROR] Packaging failed.
    pause
    exit /b 1
)

echo.
echo ============================================================
echo  DONE. Share Bone-abnormality-project.zip with your junior.
echo  She unzips it and double-clicks start.bat.
echo ============================================================
pause
endlocal
