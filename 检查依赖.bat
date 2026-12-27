@echo off
chcp 65001 >nul
title Smart Accounting - Dependency Check
cd /d "%~dp0"
echo ========================================
echo   Smart Accounting System
echo ========================================
echo.
echo  Select platform:
echo   [1] Windows - check/install dependencies
echo   [2] macOS   - use check-deps.command on a Mac
echo   [Q] Exit
echo.
set /p choice="Enter choice: "
if /i "%choice%"=="1" (
    call :check_windows
    goto :end
) else if /i "%choice%"=="2" (
    echo [INFO] On macOS, double-click check-dependencies.command
    echo        or run: bash check-dependencies.command
    goto :end
) else if /i "%choice%"=="q" (
    exit
) else (
    echo Invalid option
    goto :end
)

:end
pause
exit /b

:check_windows
set SCRIPT_DIR=%~dp0
set PROJECT_ROOT=%SCRIPT_DIR%..
set BACKEND_DIR=%PROJECT_ROOT%\web\backend
set VENV_PYTHON=%PROJECT_ROOT%\.venv\Scripts\python.exe
set REQ_FILE=%BACKEND_DIR%\requirements.txt

echo [INFO] Checking Windows dependencies...
if not exist "%VENV_PYTHON%" (
    echo [INFO] Creating virtual environment...
    python -m venv "%PROJECT_ROOT%\.venv"
    if errorlevel 1 (
        echo [ERROR] Failed to create venv
        exit /b 1
    )
)
"%VENV_PYTHON%" -m pip install --upgrade pip -q
if exist "%REQ_FILE%" (
    "%VENV_PYTHON%" -m pip install -r "%REQ_FILE%"
) else (
    "%VENV_PYTHON%" -m pip install flask flask-cors PyJWT python-dotenv openpyxl Pillow werkzeug gunicorn
)
"%VENV_PYTHON%" -c "import flask, dotenv, jwt, PIL, openpyxl, werkzeug, gunicorn"
if errorlevel 1 (
    echo [ERROR] Dependency check failed.
) else (
    echo [OK] All dependencies installed successfully.
)