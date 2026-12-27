#!/bin/bash
# 智能记账 - macOS 一键启动器（自包含）
# 双击运行：自动检测/安装 Python 依赖、创建 .venv、生成证书、启动后端、显示登录地址

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
BACKEND_DIR="$PROJECT_ROOT/web/backend"
VENV_PYTHON="$PROJECT_ROOT/.venv/bin/python3"
REQ_FILE="$BACKEND_DIR/requirements.txt"
PORT=18923

echo "========================================"
echo "  智能记账系统 - macOS 一键启动"
echo "========================================"
echo ""

# 1. 检测 Python3
if ! command -v python3 &> /dev/null; then
    echo "[ERROR] 未找到 python3"
    echo "请先安装 Python 3.8+："
    echo "  brew install python3"
    read -p "按回车键退出."
    exit 1
fi
echo "[OK] $(python3 --version)"

# 2. 创建虚拟环境
if [ ! -f "$VENV_PYTHON" ]; then
    echo "[INFO] 正在创建虚拟环境..."
    python3 -m venv "$PROJECT_ROOT/.venv"
    if [ ! -f "$VENV_PYTHON" ]; then
        echo "[ERROR] 虚拟环境创建失败"
        read -p "按回车键退出."
        exit 1
    fi
    echo "[OK] 虚拟环境已创建"
fi

# 3. 安装依赖
echo "[INFO] 正在检查/安装依赖..."
"$VENV_PYTHON" -m pip install --upgrade pip -q
if [ -f "$REQ_FILE" ]; then
    "$VENV_PYTHON" -m pip install -r "$REQ_FILE" -q
fi
"$VENV_PYTHON" -c "import flask, dotenv, jwt, PIL, openpyxl, werkzeug"
if [ $? -ne 0 ]; then
    echo "[ERROR] 依赖安装失败，请检查网络或 requirements.txt"
    read -p "按回车键退出."
    exit 1
fi
echo "[OK] 依赖已就绪"

# 4. 生成 SSL 证书（如缺失）
if [ ! -f "$BACKEND_DIR/ssl_certs/server.crt" ] || ! grep -q "IP Address" "$BACKEND_DIR/ssl_certs/server.crt" 2>/dev/null; then
    echo "[INFO] 正在生成 SSL 证书..."
    "$VENV_PYTHON" "$BACKEND_DIR/generate_cert.py" > /dev/null 2>&1
fi

# 4.5 自动将证书导入 macOS 钥匙串并信任
# 用户点击"信任"后会持久化，后续启动不再重复导入
CERT_FILE="$BACKEND_DIR/ssl_certs/server.crt"
if [ -f "$CERT_FILE" ]; then
    # 检查是否已在钥匙串中（通过证书 fingerprint 判断）
    CERT_FP="$(shasum -a 256 "$CERT_FILE" | awk '{print $1}')"
    ALREADY_TRUSTED=0
    # 列出钥匙串中所有证书并比对 fingerprint
    if security dump-trust-settings -d 2>/dev/null | grep -q "$CERT_FP"; then
        ALREADY_TRUSTED=1
    fi
    if [ "$ALREADY_TRUSTED" -eq 0 ]; then
        echo "[INFO] 正在将证书导入 macOS 钥匙串..."
        # 导入到 login keychain，并信任该 CA
        security import "$CERT_FILE" \
            -k ~/Library/Keychains/login.keychain-db \
            -T /usr/sbin/openssl \
            -A 2>/dev/null
        # 添加信任策略（需要用户输入系统密码，仅第一次）
        echo "[INFO] 正在设置证书信任（可能需要输入系统密码）..."
        security add-trusted-cert -d -r trustRoot -k ~/Library/Keychains/login.keychain-db "$CERT_FILE" 2>/dev/null
        if [ $? -eq 0 ]; then
            echo "[OK] 证书已导入并信任"
        else
            echo "[WARN] 证书信任设置失败，浏览器访问时可能需要手动信任一次"
            echo "  方法：钥匙串访问 → 搜 localhost → 双击 → 信任 → 始终信任"
        fi
    else
        echo "[OK] 证书已在钥匙串中信任"
    fi
fi

# 5. 从 .env 读取端口
if [ -f "$BACKEND_DIR/.env" ]; then
    P="$(grep -i "^PORT=" "$BACKEND_DIR/.env" | cut -d= -f2 | tr -d '[:space:]')"
    [ -n "$P" ] && PORT="$P"
fi

# 6. 启动前杀掉旧进程
echo "[INFO] 正在停止旧实例（如有）..."
OLD_PIDS=$(pgrep -f "python3.*app.py" 2>/dev/null)
if [ -n "$OLD_PIDS" ]; then
    kill $OLD_PIDS 2>/dev/null
    sleep 1
fi
# 兜底：如果端口仍被占用，尝试按端口杀
OLD_PID=$(lsof -ti tcp:$PORT 2>/dev/null | head -1)
if [ -n "$OLD_PID" ]; then
    kill "$OLD_PID" 2>/dev/null
    sleep 1
fi

# 7. 启动后端
echo "[INFO] 正在启动服务器..."
cd "$BACKEND_DIR"
export SSL_CERTFILE="$BACKEND_DIR/ssl_certs/server.crt"
export SSL_KEYFILE="$BACKEND_DIR/ssl_certs/server.key"
export PORT="$PORT"
nohup "$VENV_PYTHON" app.py > /dev/null 2>&1 &
SERVER_PID=$!
sleep 3

# 8. 检测端口是否就绪
READY=0
for i in $(seq 1 20); do
    if nc -z 127.0.0.1 "$PORT" 2>/dev/null; then
        READY=1
        break
    fi
    sleep 1
done

echo ""
echo "========================================"
if [ "$READY" -eq 1 ]; then
    echo "  [OK] 后端已自动启动"
    echo ""
    echo "  登录地址: https://127.0.0.1:$PORT"
    echo "  默认账号: 100000  默认密码: 123456"
    echo ""
    echo "  如需停止服务，请运行: kill $SERVER_PID"
    echo "========================================"
else
    echo "  [ERROR] 启动失败，请检查上方日志"
    echo "========================================"
fi

read -p "按回车键退出."
