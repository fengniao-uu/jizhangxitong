#!/bin/bash
# 智能记账系统 - macOS 网页端一键启动器
# 双点击启动，自动检测依赖、安装、启动服务器、显示地址
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
BACKEND_DIR="$PROJECT_ROOT/web/backend"
VENV_PYTHON="$PROJECT_ROOT/.venv/bin/python3"
REQ_FILE="$BACKEND_DIR/requirements.txt"
PORT=18923

echo "========================================"
echo "  智能记账系统 - macOS 网页端启动器"
echo "========================================"
echo ""

# 检查 Python3
if ! command -v python3 &> /dev/null; then
    echo "[错误] 未找到 Python3"
    echo ""
    echo "请先安装 Python 3.8+："
    echo "  brew install python3"
    echo ""
    read -p "是否一键安装 Python? (Y/N): " install
    if [[ "$install" =~ ^[Yy] ]]; then
        echo "[信息] 正在安装 Python..."
        brew install python3
        if [ $? -ne 0 ]; then
            echo "[错误] Python 安装失败"
            read -p "按回车键退出."
            exit 1
        fi
        echo "[OK] Python 安装完成"
    else
        read -p "按回车键退出."
        exit 1
    fi
fi
echo "[OK] Python3: $(python3 --version)"

# 检查虚拟环境
if [ ! -f "$VENV_PYTHON" ]; then
    echo ""
    echo "[WARN] 虚拟环境不存在"
    echo ""
    read -p "是否一键创建虚拟环境并安装依赖? (Y/N): " create_venv
    if [[ "$create_venv" =~ ^[Yy] ]]; then
        echo "[信息] 正在创建虚拟环境..."
        python3 -m venv "$PROJECT_ROOT/.venv"
        if [ $? -ne 0 ]; then
            echo "[错误] 虚拟环境创建失败"
            read -p "按回车键退出."
            exit 1
        fi
        echo "[OK] 虚拟环境已创建"
    else
        echo "[错误] 需要创建虚拟环境后才能启动"
        read -p "按回车键退出."
        exit 1
    fi
fi

# 安装依赖
echo "[信息] 正在检查/安装依赖..."
"$VENV_PYTHON" -m pip install --upgrade pip -q
if [ -f "$REQ_FILE" ]; then
    "$VENV_PYTHON" -m pip install -r "$REQ_FILE" -q
else
    "$VENV_PYTHON" -m pip install flask flask-cors PyJWT python-dotenv openpyxl Pillow werkzeug gunicorn -q
fi
"$VENV_PYTHON" -c "import flask, dotenv, jwt, PIL, openpyxl, werkzeug"
if [ $? -ne 0 ]; then
    echo "[ERROR] 依赖安装失败，请检查网络或 requirements.txt"
    read -p "按回车键退出."
    exit 1
fi
echo "[OK] 依赖已就绪"

# 生成 SSL 证书
if [ ! -f "$BACKEND_DIR/ssl_certs/server.crt" ] || ! grep -q "IP Address" "$BACKEND_DIR/ssl_certs/server.crt" 2>/dev/null; then
    echo "[信息] 正在生成 SSL 证书..."
    "$VENV_PYTHON" "$BACKEND_DIR/generate_cert.py" >/dev/null 2>&1
fi

# 从 .env 读取端口
if [ -f "$BACKEND_DIR/.env" ]; then
    P="$(grep -i "^PORT=" "$BACKEND_DIR/.env" | cut -d= -f2 | tr -d '[:space:]')"
    [ -n "$P" ] && PORT="$P"
fi

# 启动前杀掉旧实例
echo "[信息] 正在停止旧实例（如有）..."
OLD_PIDS=$(pgrep -f "python3.*app.py" 2>/dev/null)
if [ -n "$OLD_PIDS" ]; then
    kill $OLD_PIDS 2>/dev/null
    sleep 1
fi
OLD_PID=$(lsof -ti tcp:$PORT 2>/dev/null | head -1)
if [ -n "$OLD_PID" ]; then
    kill "$OLD_PID" 2>/dev/null
    sleep 1
fi

# 启动 HTTPS 服务器
echo "[信息] 正在启动服务器..."
export SSL_CERTFILE="$BACKEND_DIR/ssl_certs/server.crt"
export SSL_KEYFILE="$BACKEND_DIR/ssl_certs/server.key"
export PORT="$PORT"
cd "$BACKEND_DIR"
nohup "$VENV_PYTHON" app.py >/dev/null 2>&1 &
SERVER_PID=$!
sleep 3

# 检测端口是否就绪
READY=0
for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
    if nc -z 127.0.0.1 "$PORT" 2>/dev/null; then
        READY=1
        break
    fi
    sleep 1
done

echo ""
if [ "$READY" -eq 1 ]; then
    echo "========================================"
    echo "  [OK] 后端已自动启动"
    echo ""
    echo "  登录地址: https://127.0.0.1:$PORT"
    echo "  默认账号: 100000  默认密码: 123456"
    echo ""
    echo "  如需停止服务，请运行: kill $SERVER_PID"
    echo "========================================"
else
    echo "  [ERROR] 启动失败，请查看日志"
    echo "========================================"
fi

read -p "按回车键退出."
