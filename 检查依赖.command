#!/bin/bash
# 智能记账系统 - 平台选择菜单（macOS 侧入口）
cd "$(dirname "$0")"
echo "========================================"
echo "  智能记账系统 - 依赖检查"
echo "========================================"
echo ""
echo "  [1] 检查/安装 macOS 依赖"
echo "  [2] 检查 Windows 依赖（需 Windows 环境）"
echo "  [Q] 退出"
echo ""
read -rp "请选择: " choice
case $choice in
    1)
        if [ -f "macos/检查依赖.command" ]; then
            exec bash "macos/检查依赖.command"
        else
            echo "[ERROR] 找不到 macos/检查依赖.command"
            exit 1
        fi
        ;;
    2)
        echo "[INFO] 请在 Windows 上双击 检查依赖.bat 运行。"
        ;;
    q|Q)
        exit 0
        ;;
    *)
        echo "无效选项"
        exit 1
        ;;
esac
