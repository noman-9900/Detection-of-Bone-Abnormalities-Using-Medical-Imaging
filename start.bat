@echo off
setlocal
cd /d "%~dp0"

echo ============================================================
echo  Bone Abnormality Detection - Starting Backend + Frontend
echo ============================================================
echo.

REM ---------- Pick Python interpreter ----------
REM Prefer local venv if it exists AND actually works (venvs copied from
REM another machine are broken because they hardcode absolute Python paths).
if not exist "venv\Scripts\python.exe" goto try_global

"venv\Scripts\python.exe" --version >nul 2>&1
if errorlevel 1 goto venv_broken

set "PY=venv\Scripts\python.exe"
echo [Backend] Using local venv.
goto check_backend_deps

:venv_broken
echo [Backend] Local venv exists but is BROKEN (likely copied from another machine).
echo           Removing it and using your system Python instead...
rmdir /s /q venv
goto try_global

:try_global
where python >nul 2>&1
if errorlevel 1 goto no_python

set "PY=python"
echo [Backend] Using GLOBAL Python.
goto check_backend_deps

:no_python
echo.
echo [ERROR] Python not found.
echo         Install Python 3.10+ from https://www.python.org/downloads/
echo         During install, tick "Add Python to PATH", then re-run this script.
pause
exit /b 1

REM ---------- Verify backend deps; install if missing ----------
:check_backend_deps
"%PY%" -c "import fastapi, uvicorn, torch, timm, cv2, PIL, numpy" >nul 2>&1
if not errorlevel 1 goto backend_ready

echo [Backend] Installing missing Python dependencies. This may take several minutes...
"%PY%" -m pip install --upgrade pip
"%PY%" -m pip install fastapi "uvicorn[standard]" python-multipart pillow numpy opencv-python timm loguru torch torchvision
if errorlevel 1 goto backend_install_failed
goto backend_ready

:backend_install_failed
echo.
echo [ERROR] Backend dependency install failed.
echo         Check your internet connection and try again.
pause
exit /b 1

:backend_ready
echo [Backend] Ready.

REM ---------- Frontend setup ----------
REM node_modules from another machine can contain platform-specific binaries
REM that may fail; safest is to (re)install if missing or broken.
if not exist "frontend\node_modules" goto install_frontend
if not exist "frontend\node_modules\next" goto install_frontend
goto frontend_ready

:install_frontend
where npm >nul 2>&1
if errorlevel 1 goto no_npm

echo [Frontend] Installing Node dependencies. This may take a few minutes...
pushd frontend
call npm install
if errorlevel 1 goto frontend_install_failed
popd
goto frontend_ready

:no_npm
echo.
echo [ERROR] Node.js / npm not found.
echo         Install Node.js 18+ from https://nodejs.org/ and re-run.
pause
exit /b 1

:frontend_install_failed
popd
echo.
echo [ERROR] Frontend dependency install failed.
pause
exit /b 1

:frontend_ready
echo [Frontend] Ready.

echo.
echo ============================================================
echo  Launching servers in separate windows...
echo  Backend  : http://127.0.0.1:8001   API docs at /docs
echo  Frontend : http://localhost:3000
echo  Close those windows to stop the servers.
echo ============================================================
echo.

start "Bone-API (backend)" cmd /k "cd /d ""%~dp0"" && %PY% -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload || pause"
start "Bone-UI (frontend)" cmd /k "cd /d ""%~dp0frontend"" && npm run dev || pause"

echo.
echo Both servers launched in their own windows.
echo Open http://localhost:3000 once they finish booting.
echo Frontend takes ~10-30s on first start.
echo.
echo You can close THIS window now.
pause
timeout /t 5
start chrome http://localhost:3000
endlocal
