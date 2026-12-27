#!/bin/bash
# 智能记账系统 - macOS 依赖检查/安装
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
BACKEND_DIR="$PROJECT_ROOT/web/backend"
VENV_PYTHON="$PROJECT_ROOT/.venv/bin/python3"
REQ_FILE="$BACKEND_DIR/requirements.txt"

echo "========================================"
echo "  智能记账 - macOS 依赖检查"
echo "========================================"
echo ""

# 1. 检测 python3
if ! command -v python3 &> /dev/null; then
    echo "[ERROR] 未找到 python3"
    echo "请先安装 Python 3.11+："
    echo "  brew install python@3.11"
    echo "或从 https://www.python.org/downloads/ 下载安装"
    exit 1
fi
echo "[OK] $(python3 --version)"

# 2. 创建虚拟环境
if [ ! -f "$VENV_PYTHON" ]; then
    echo "[INFO] 正在创建虚拟环境..."
    python3 -m venv "$PROJECT_ROOT/.venv"
    echo "[OK] 虚拟环境已创建"
fi

# 3. 安装依赖
echo "[INFO] 正在安装依赖..."
"$VENV_PYTHON" -m pip install --upgrade pip -q
if [ -f "$REQ_FILE" ]; then
    "$VENV_PYTHON" -m pip install -r "$REQ_FILE"
else
    "$VENV_PYTHON" -m pip install flask flask-cors PyJWT python-dotenv openpyxl Pillow werkzeug gunicorn
fi

# 4. 验证
"$VENV_PYTHON" -c "import flask, dotenv, jwt, PIL, openpyxl, werkzeug, gunicorn" \
    && echo "[OK] 所有依赖安装成功" \
    || { echo "[ERROR] 依赖安装失败"; exit 1; }

echo ""
echo "========================================"
echo "  依赖检查完成"
echo "========================================"
read -p "按回车键退出."
