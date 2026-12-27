@echo off
setlocal enabledelayedexpansion
echo DEBUG: START >> D:\\GitHub_智能记账\\temp\\dbg.txt
echo DEBUG: dp0=[%~dp0] >> D:\\GitHub_智能记账\\temp\\dbg.txt
echo DEBUG: time=[%TIME%] >> D:\\GitHub_智能记账\\temp\\dbg.txt
@echo off
chcp 65001 >nul
title Smart Accounting System

set BACKEND_DIR=%~dp0backend
pushd %~dp0..
set PROJECT_ROOT=%CD%
popd

set PYTHON_EXE=%PROJECT_ROOT%\.venv\Scripts\python.exe

echo ========================================
echo   Smart Accounting System Launcher
echo ========================================
echo.

if not exist %PYTHON_EXE% (
    echo [ERROR] Python venv not found
    pause
    exit /b 1
)

echo [INFO] Python: %PYTHON_EXE%
%PYTHON_EXE% --version
echo.

cd /d %BACKEND_DIR%

if not exist __pycache__ (
    echo [WARN] Dependencies may not be installed
    echo.
    set /p install=Install dependencies?
    if /i %install%==Y (
        echo [INFO] Installing dependencies...
        %PYTHON_EXE% %PROJECT_ROOT%\check_deps.py --os=win --install
        if errorlevel 1 (
            echo [ERROR] Dependency installation failed
            pause
            exit /b 1
        )
        echo [OK] Dependencies installed
    ) else (
        echo [ERROR] Dependencies required
        pause
        exit /b 1
    )
)

echo.
echo [INFO] Starting server on port 18923...
start /B %PYTHON_EXE% app.py

timeout /t 4 /nobreak >nul

echo [INFO] Opening browser...
start http://127.0.0.1:18923

echo.
echo [INFO] Done. Server running on http://127.0.0.1:18923
echo        Close this window - server keeps running.
timeout /t 2 /nobreak >nul
exit
