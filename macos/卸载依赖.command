#!/bin/bash
# 智能记账系统 - macOS 依赖卸载（清除 venv）

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
VENV_DIR="$PROJECT_ROOT/.venv"

echo "========================================"
echo "  智能记账 - macOS 依赖卸载"
echo "========================================"
echo ""

if [ ! -d "$VENV_DIR" ]; then
    echo "[INFO] 虚拟环境不存在，无需卸载"
    read -p "按回车键退出."
    exit 0
fi

echo "[INFO] 正在卸载虚拟环境..."
rm -rf "$VENV_DIR"
echo "[OK] 虚拟环境已删除: $VENV_DIR"
echo ""
echo "提示：源码目录下的 logs、data 未受影响。"
read -p "按回车键退出."
