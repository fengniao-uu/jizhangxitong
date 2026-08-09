# -*- coding: utf-8 -*-
import os
import secrets
import logging
import tempfile
from pathlib import Path

_BASE_DIR = Path(__file__).resolve().parent
_ENV_PATH = _BASE_DIR / '.env'

# 数据库适配器配置 (sqlite, d1, postgres)
DB_ADAPTER = os.getenv('DB_ADAPTER', 'sqlite')

IS_CF_WORKERS = any(
    k in os.environ for k in ('CF_PAGES', 'CF_WORKER', 'CLOUDFLARE_WORKER', 'CF_PAGES_COMMIT_SHA')
) or os.environ.get('WORKER_RUNTIME', '') == 'cloudflare'

try:
    from dotenv import load_dotenv, set_key
    _DOTENV_OK = True
except ImportError:
    _DOTENV_OK = False
    def load_dotenv(*a, **k): pass
    def set_key(*a, **k): raise OSError('python-dotenv not installed')

if not IS_CF_WORKERS and _DOTENV_OK:
    try:
        load_dotenv(_ENV_PATH)
    except Exception:
        pass

BASE_DIR = _BASE_DIR

if IS_CF_WORKERS:
    try:
        DATA_DIR = Path(tempfile.gettempdir()) / 'jz_data'
        LOG_DIR = Path(tempfile.gettempdir()) / 'jz_logs'
    except Exception:
        DATA_DIR = Path('/tmp') / 'jz_data'
        LOG_DIR = Path('/tmp') / 'jz_logs'
    try:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        LOG_DIR.mkdir(parents=True, exist_ok=True)
    except Exception:
        pass
else:
    DATA_DIR = BASE_DIR / 'data'
    LOG_DIR = BASE_DIR / 'logs'
    os.makedirs(DATA_DIR, exist_ok=True)
    os.makedirs(LOG_DIR, exist_ok=True)

# 数据库路径
DB_PATH = DATA_DIR / 'app.db'

# JWT 配置
JWT_SECRET = os.getenv('JWT_SECRET', secrets.token_hex(32))
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION = 3600 * 24 * 7  # 7 days

# CORS 配置
CORS_ORIGINS = os.getenv('CORS_ORIGINS', '*').split(',')
if CORS_ORIGINS == ['*']:
    CORS_ORIGINS = '*'

# 管理员配置
ADMIN_USERNAME = os.getenv('ADMIN_USERNAME', 'admin')
ADMIN_PASSWORD = os.getenv('ADMIN_PASSWORD', 'admin123')

# 应用配置
APP_VERSION = os.getenv('APP_VERSION', '1.0.0')
DEBUG = os.getenv('DEBUG', 'false').lower() == 'true'

# 日志配置
LOG_LEVEL = os.getenv('LOG_LEVEL', 'INFO')
LOG_FORMAT = '%(asctime)s - %(name)s - %(levelname)s - %(message)s'

# 数据库配置
DATABASE_URL = os.getenv('DATABASE_URL', f'sqlite:///{DB_PATH}')

# 系统分类配置
SYSTEM_CATEGORIES = {
    'income': ['工资收入', '奖金', '投资收益', '兼职收入', '其他收入'],
    'expense': ['餐饮', '交通', '购物', '娱乐', '医疗', '教育', '住房', '通讯', '其他支出'],
}

# 速率限制配置
RATE_LIMIT_LOGIN_PER_MIN = int(os.getenv('RATE_LIMIT_LOGIN_PER_MIN', '5'))
RATE_LIMIT_REGISTER_PER_MIN = int(os.getenv('RATE_LIMIT_REGISTER_PER_MIN', '3'))
RATE_LIMIT_FORGET_PER_MIN = int(os.getenv('RATE_LIMIT_FORGET_PER_MIN', '3'))

# 密码配置
PBKDF2_ITERATIONS = int(os.getenv('PBKDF2_ITERATIONS', '600000'))

# 演示账号配置
DEMO_ACCOUNT = {
    'account_no': os.getenv('DEMO_ACCOUNT_NO', 'DEMO001'),
    'password': os.getenv('DEMO_PASSWORD', '123456'),
}
DEMO_ACCOUNT_LOCKED = os.getenv('DEMO_ACCOUNT_LOCKED', '0') == '1'

# 管理员账号配置
ADMIN_ACCOUNTS = {
    'admin': os.getenv('ADMIN_PASSWORD', 'admin123'),
}

# 禁用演示账号
DISABLE_DEMO_USER = os.getenv('DISABLE_DEMO_USER', '0') == '1'

print(f'Config loaded. DB_ADAPTER: {DB_ADAPTER}')
print(f'Config loaded. DATA_DIR: {DATA_DIR}')
print(f'Config loaded. DB_PATH: {DB_PATH}')