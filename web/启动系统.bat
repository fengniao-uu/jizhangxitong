@echo off
chcp 65001 >nul
title Smart Accounting System

set SCRIPT_DIR=%~dp0
set PROJECT_ROOT=%SCRIPT_DIR%..
set BACKEND_DIR=%SCRIPT_DIR%backend
set VENV_PYTHON=%PROJECT_ROOT%\.venv\Scripts\python.exe
set REQ_FILE=%BACKEND_DIR%\requirements.txt
set SSL_CERT=%BACKEND_DIR%\ssl_certs\server.crt
set SSL_KEY=%BACKEND_DIR%\ssl_certs\server.key
set PORT=18923

echo ========================================
echo   Smart Accounting System Launcher
echo ========================================
echo.

REM --- Step 1: Check system Python ---
python --version >nul 2>&1
if errorlevel 1 (
    python3 --version >nul 2>&1
    if errorlevel 1 (
        echo [ERROR] Python 3.8+ not found.
        echo        Please install from https://www.python.org/downloads/
        echo        Then re-run this script.
        pause
        exit /b 1
    ) else (
        set PY=python3
    )
) else (
    set PY=python
)
for /f "tokens=*" %%i in ('%PY% --version 2^>^&1') do set PY_VER=%%i
echo [OK] %PY_VER%

REM --- Step 2: Create venv if missing ---
if not exist "%VENV_PYTHON%" (
    echo.
    echo [INFO] Creating virtual environment...
    %PY% -m venv "%PROJECT_ROOT%\.venv"
    if errorlevel 1 (
        echo [ERROR] Failed to create venv
        pause
        exit /b 1
    )
    echo [OK] Virtual environment created
)

REM --- Step 3: Install/upgrade pip ---
"%VENV_PYTHON%" -m pip install --upgrade pip -q

REM --- Step 4: Install requirements ---
if not exist "%BACKEND_DIR%\__pycache__" (
    echo [INFO] Installing Python dependencies...
) else (
    "%VENV_PYTHON%" -c "import flask; import dotenv" >nul 2>&1
    if errorlevel 1 (
        echo [INFO] Dependencies incomplete, installing...
    ) else (
        echo [OK] Dependencies already installed
        goto START_SERVER
    )
)

if exist "%REQ_FILE%" (
    "%VENV_PYTHON%" -m pip install -r "%REQ_FILE%"
) else (
    "%VENV_PYTHON%" -m pip install flask flask-cors PyJWT python-dotenv openpyxl Pillow werkzeug
)
if errorlevel 1 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)
echo [OK] Dependencies installed

REM --- Step 5: Ensure SSL certs ---
if not exist "%SSL_CERT%" (
    echo [INFO] Generating SSL certificate...
    "%VENV_PYTHON%" "%BACKEND_DIR%\generate_cert.py"
)

:START_SERVER
cd /d "%BACKEND_DIR%"
echo.
echo [INFO] Starting backend on port %PORT%...
start "" /B "%VENV_PYTHON%" "%BACKEND_DIR%\app.py"

set /a TRY=0
:WAIT_SERVER
timeout /t 1 /nobreak >nul 2>nul
set /a TRY+=1
netstat -ano | findstr /C:":%PORT%" | findstr /C:"LISTENING" >nul 2>nul
if not errorlevel 1 goto SERVER_READY
if %TRY% LSS 20 goto WAIT_SERVER

echo.
echo [WARN] Backend did not report ready yet.
echo        Check the log window or re-run the shortcut.
pause
goto :EOF
:SERVER_READY
echo.
echo [OK] Backend auto-started.
echo [INFO] Login URL: https://127.0.0.1:%PORT%
echo [INFO] Default account: 100000  Password: 123456
echo [INFO] Keep this window open while using the system.
pause
