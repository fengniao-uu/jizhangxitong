@echo off
chcp 65001 >nul
title 智能记账系统 - 启动
cd /d "%~dp0"
echo ========================================
echo   智能记账系统
echo ========================================
echo.
echo 请选择平台:
echo   [1] Windows
echo   [2] macOS
echo   [Q] 退出
echo.
set /p choice="请输入选项: "
if /i "%choice%"=="1" (
    call :uninstall_windows
    goto :end
) else if /i "%choice%"=="2" (
    echo [INFO] 请在 macOS 上运行：
    echo        bash macos/卸载依赖.command
    goto :end
) else if /i "%choice%"=="q" (
    exit
) else (
    echo 无效选项
    pause
)

:uninstall_windows
set SCRIPT_DIR=%~dp0
set PROJECT_ROOT=%SCRIPT_DIR%..
set VENV_DIR=%PROJECT_ROOT%\.venv
echo [INFO] 正在卸载 Windows 依赖（删除虚拟环境）...
if not exist "%VENV_DIR%" (
    echo [INFO] 虚拟环境不存在，无需卸载
) else (
    rmdir /s /q "%VENV_DIR%"
    echo [OK] 虚拟环境已删除
)
goto :end
