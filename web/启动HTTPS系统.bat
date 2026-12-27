@echo off
chcp 65001 >nul
title Smart Accounting System - HTTPS

set "BACKEND_DIR=%~dp0backend"
pushd "%~dp0.."
set "PROJECT_ROOT=%CD%"
popd

set "PYTHON_EXE=%PROJECT_ROOT%\.venv\Scripts\python.exe"

echo ========================================
echo   Smart Accounting System - HTTPS
echo ========================================
echo.

if not exist "%PYTHON_EXE%" (
    echo [ERROR] Venv not found
    pause
    exit /b 1
)

echo [INFO] Python: %PYTHON_EXE%
"%PYTHON_EXE%" --version
echo.

cd /d "%BACKEND_DIR%"
if not exist "__pycache__" (
    echo [INFO] Installing dependencies...
    "%PYTHON_EXE%" "%PROJECT_ROOT%\check_deps.py" --os=win --install
    if errorlevel 1 (
        echo [ERROR] Dependency install failed
        pause
        exit /b 1
    )
)

REM 生成 SSL 证书（如果不存在）
if not exist "ssl_certs\server.crt" (
    echo [INFO] Generating SSL certificate...
    "%PYTHON_EXE%" generate_cert.py
)

REM 后台启动 HTTPS 服务器
echo.
echo [INFO] Starting HTTPS server in background...
set "SSL_CERTFILE=%BACKEND_DIR%\ssl_certs\server.crt"
set "SSL_KEYFILE=%BACKEND_DIR%\ssl_certs\server.key"
start "" /B "%PYTHON_EXE%" app.py

REM 等待服务器启动
timeout /t 3 /nobreak >nul

REM 自动打开浏览器
echo [INFO] Opening browser...
start "" "https://127.0.0.1:18923"

echo.
echo [INFO] Done. Server running in background.
echo        Close this window - server keeps running.
timeout /t 2 /nobreak >nul
exit
