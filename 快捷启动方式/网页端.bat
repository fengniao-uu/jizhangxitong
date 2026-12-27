@echo off
chcp 65001 >nul
title Smart Accounting Launcher (Windows)

set SCRIPT_DIR=%~dp0
set PROJECT_ROOT=%SCRIPT_DIR%..
set BACKEND_DIR=%PROJECT_ROOT%\web\backend
set VENV_PYTHON=%PROJECT_ROOT%\.venv\Scripts\python.exe
set REQ_FILE=%BACKEND_DIR%\requirements.txt
set SSL_CERT=%BACKEND_DIR%\ssl_certs\server.crt
set SSL_KEY=%BACKEND_DIR%\ssl_certs\server.key
set PORT=18923

echo ========================================
echo   Smart Accounting - Windows Launcher
echo ========================================
echo.

if not exist "%BACKEND_DIR%\app.py" (
    echo [ERROR] Backend not found: %BACKEND_DIR%\app.py
    pause
    exit /b 1
)

REM --- Step 1: Python ---
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python 3 not found.
    echo Install from https://www.python.org/downloads/ and re-run.
    pause
    exit /b 1
)
echo [OK] Python installed

REM --- Step 2: Create venv if missing ---
if not exist "%VENV_PYTHON%" (
    echo [INFO] Creating virtual environment...
    python -m venv "%PROJECT_ROOT%\.venv"
    if errorlevel 1 (
        echo [ERROR] Failed to create virtual environment.
        pause
        exit /b 1
    )
    echo [OK] Virtual environment created
)

REM --- Step 3: Install dependencies ---
echo [INFO] Checking dependencies...
"%VENV_PYTHON%" -m pip install --upgrade pip -q
if exist "%REQ_FILE%" (
    "%VENV_PYTHON%" -m pip install -r "%REQ_FILE%" -q
) else (
    "%VENV_PYTHON%" -m pip install flask flask-cors PyJWT python-dotenv openpyxl Pillow werkzeug
)
"%VENV_PYTHON%" -c "import flask, dotenv, jwt, PIL, openpyxl, werkzeug" >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Dependency check failed.
    pause
    exit /b 1
)
echo [OK] Dependencies ready

REM --- Step 4: TLS certificate ---
if not exist "%SSL_CERT%" (
    echo [INFO] Generating TLS certificate...
    "%VENV_PYTHON%" "%BACKEND_DIR%\generate_cert.py" >nul 2>&1
)
echo [INFO] Importing TLS certificate into user trust store...
powershell -NoProfile -Command "try { $c = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2 '%SSL_CERT%'; $s = New-Object System.Security.Cryptography.X509Certificates.X509Store 'Root','CurrentUser'; $s.Open('ReadWrite'); $s.Add($c) | Out-Null; $s.Close(); Write-Host '[OK] Certificate trusted' } catch { Write-Host '[WARN] Certificate already trusted or import skipped' }"

REM --- Step 5: Stop previous instance ---
echo [INFO] Stopping previous instance (if any)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr /C:":%PORT%" ^| findstr /C:"LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
)
timeout /t 1 /nobreak >nul

REM --- Step 6: Start server ---
cd /d "%BACKEND_DIR%"
set SSL_CERTFILE=%SSL_CERT%
set SSL_KEYFILE=%SSL_KEY%
set PORT=%PORT%
echo [INFO] Starting server on https://127.0.0.1:%PORT% ...
start "" /B "%VENV_PYTHON%" app.py

REM --- Step 7: Wait for port ---
set /a TRY=0
:WAIT
timeout /t 1 /nobreak >nul 2>nul
set /a TRY+=1
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort %PORT% -State Listen -ErrorAction SilentlyContinue" >nul 2>&1
if not errorlevel 1 goto READY
if %TRY% LSS 20 goto WAIT

echo.
echo [ERROR] Server failed to start.
pause
exit /b 1

:READY
echo.
echo ========================================
echo   [OK] Server is running.
echo.
echo   Login URL : https://127.0.0.1:%PORT%
echo   Account   : 100000
echo   Password  : 123456
echo.
echo   This window shows live server logs.
echo   Press Ctrl+C to stop the server.
echo ========================================
pause
