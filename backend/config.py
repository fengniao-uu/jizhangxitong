import os
import secrets
import logging
import tempfile
from pathlib import Path

_BASE_DIR = Path(__file__).resolve().parent
_ENV_PATH = _BASE_DIR / ".env"

IS_CF_WORKERS = any(
    k in os.environ for k in ("CF_PAGES", "CF_WORKER", "CLOUDFLARE_WORKER", "CF_PAGES_COMMIT_SHA")
) or os.environ.get("WORKER_RUNTIME", "") == "cloudflare"

try:
    from dotenv import load_dotenv, set_key
    _DOTENV_OK = True
except ImportError:
    _DOTENV_OK = False
    def load_dotenv(*a, **k): pass
    def set_key(*a, **k): raise OSError("python-dotenv 鏈畨瑁?)

if not IS_CF_WORKERS and _DOTENV_OK:
    try:
        load_dotenv(_ENV_PATH)
    except Exception:
        pass

BASE_DIR = _BASE_DIR
if IS_CF_WORKERS:
    try:
        DATA_DIR = Path(tempfile.gettempdir()) / "jz_data"
        LOG_DIR = Path(tempfile.gettempdir()) / "jz_logs"
    except Exception:
        DATA_DIR = Path("/tmp") / "jz_data"
        LOG_DIR = Path("/tmp") / "jz_logs"
    try:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
    except Exception:
        pass
    try:
        LOG_DIR.mkdir(parents=True, exist_ok=True)
    except Exception:
        pass
    DB_PATH = DATA_DIR / "app.db"
    try:
        Path(DB_PATH).touch(exist_ok=True)
    except Exception:
        pass
else:
    DATA_DIR = BASE_DIR / "data"
    LOG_DIR = BASE_DIR / "logs"
    DB_PATH = DATA_DIR / "app.db"
    try:
        DATA_DIR.mkdir(exist_ok=True)
        LOG_DIR.mkdir(exist_ok=True)
    except Exception:
        pass

_cfg_logger = logging.getLogger("config")
if not _cfg_logger.handlers:
    _h = logging.StreamHandler()
    _h.setFormatter(logging.Formatter("[%(asctime)s] %(levelname)s | %(message)s", "%Y-%m-%d %H:%M:%S"))
    _cfg_logger.addHandler(_h)
    _cfg_logger.setLevel(logging.INFO)

def _ensure_jwt_secret() -> str:
    """浠?.env 璇诲彇 JWT_SECRET锛涚己澶?绌?鍗犱綅鏃剁敤 secrets 瀵嗙爜瀛﹀畨鍏ㄤ吉闅忔満鏁扮敓鎴愬櫒锛圕SPRNG锛夌敓鎴?64 瀛楃楂樼喌瀵嗛挜骞舵寔涔呭寲銆?""
    raw = (os.getenv("JWT_SECRET") or "").strip()
    weak_placeholders = {
        "",
        "dev_secret_change_me_in_production",
        "dev_secret_change_me_in_production_2026",
        "dev_secret_change_me_in_production_2026!",
        "change_me",
        "please_change_me",
    }
    if raw not in weak_placeholders and len(raw) >= 32:
        return raw
    new_secret = secrets.token_urlsafe(48)
    while len(new_secret) < 64:
        new_secret = secrets.token_urlsafe(48)
    new_secret = new_secret[:64]
    saved_hint = ""
    if not IS_CF_WORKERS and _DOTENV_OK:
        try:
            if not _ENV_PATH.exists():
                try:
                    _ENV_PATH.touch(mode=0o600, exist_ok=True)
                except Exception:
                    pass
            try:
                set_key(str(_ENV_PATH), "JWT_SECRET", new_secret, quote_mode="never")
                saved_hint = f" & saved to .env ({_ENV_PATH.name})"
            except Exception as e:
                _cfg_logger.warning("JWT_SECRET generated but failed to persist to .env: %s", e)
        except Exception:
            pass
    else:
        _cfg_logger.warning(
            "="*68 + "\n" +
            "[涓ラ噸璀﹀憡] Cloudflare 鐜鏈缃寔涔呭寲 JWT_SECRET锛佸綋鍓嶇敓鎴愮殑闅忔満瀵嗛挜浠呮湰娆″喎鍚姩鏈夋晥锛?
            "涓嬫閮ㄧ讲/鍐峰惎鍔ㄥ悗鎵€鏈夊凡鐧诲綍鐢ㄦ埛鐨?Token 灏嗗叏閮ㄥけ鏁堛€傝绔嬪埢鍦?Cloudflare Pages 椤圭洰鍚庡彴鐨?"
            "Environment Variables 涓坊鍔犱竴涓?>=32 浣嶇殑楂樼喌 JWT_SECRET 鐜鍙橀噺锛岀劧鍚庨噸鏂伴儴缃层€俓n" +
            "="*68
        )
        saved_hint = "锛堜复鏃跺瘑閽ワ紝鍐峰惎鍔ㄥ悗浼氬彉鍖栵紒璇疯缃幆澧冨彉閲忥級"
    _cfg_logger.info(
        "JWT_SECRET auto-generated (CSPRNG, len=%d, entropy~384bits)%s",
        len(new_secret),
        saved_hint,
    )
    os.environ["JWT_SECRET"] = new_secret
    return new_secret

JWT_SECRET = _ensure_jwt_secret()
JWT_ALG = "HS256"
JWT_EXPIRE_DAYS = 7

PBKDF2_ITERATIONS = 260000
CORS_ORIGINS = [x.strip() for x in os.getenv("CORS_ORIGINS", "*").split(",") if x.strip()]

DATABASE_URL = (os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL") or os.getenv("POSTGRESQL_URL") or "").strip()
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = "postgresql://" + DATABASE_URL[len("postgres://")]

    # SUPABASE auto mode
    supabase_url = os.getenv("SUPABASE_URL", "")
    if supabase_url:
        # Supabase requires a PostgreSQL connection string in DATABASE_URL
        if not DATABASE_URL.strip():
            print("[Config] SUPABASE_URL detected, please set DATABASE_URL with your PostgreSQL connection string.")
        # Auto-set DB_ADAPTER to postgres if not already set
        if not os.getenv("DB_ADAPTER"):
            os.environ["DB_ADAPTER"] = "postgres"

_DB_FROM_ENV = "postgres" if DATABASE_URL.startswith("postgresql://") else os.getenv("DB_ADAPTER", "sqlite").lower()
DB_ADAPTER = _DB_FROM_ENV.lower()
SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")
    "鏀跺叆": ["鎴跨", "缃戣垂", "鍙栨殩璐?, "鎴跨鎶奸噾", "闂ㄧ鍗℃娂閲?, "杩濈害閲?, "鍏朵粬"],
    "鏀嚭": ["缃戣垂", "鎷涚璐?, "閰嶄欢", "宸ヤ汉璐?, "淇濇磥璐?, "姘寸數", "缁翠慨", "鍏朵粬"],
}
DEMO_ACCOUNT = {"account_no": "123456", "password": "123456"}

SMART_TAG_OVERDUE = "宸查€炬湡"
SMART_TAG_DUE_SOON = "鍗冲皢鍒版湡锛?d鍐咃級"
SMART_TAG_LEASE_END = "绉熸湡鍗冲皢缁撴潫锛?d鍐咃級"
SMART_TAG_NORMAL = "姝ｅ父"
SMART_TAGS = [SMART_TAG_OVERDUE, SMART_TAG_DUE_SOON, SMART_TAG_LEASE_END, SMART_TAG_NORMAL]
SMART_TAG_PRIORITY = {SMART_TAG_OVERDUE: 0, SMART_TAG_DUE_SOON: 1, SMART_TAG_LEASE_END: 2, SMART_TAG_NORMAL: 9}

# ==================== 鐧诲綍瀹夊叏閰嶇疆 ====================
LOGIN_MAX_FAILS_BEFORE_LOCK: int = 3          # 澶辫触娆℃暟闃堝€硷紙瓒呰繃閿佸畾锛?
LOGIN_LOCK_MINUTES: int = 15                  # 閿佸畾鏃堕暱锛堝垎閽燂紱浠呭綋 LOGIN_PERMANENT_LOCK=False 鏃剁敓鏁堬紝鍒版椂鑷姩瑙ｉ攣锛?
LOGIN_PERMANENT_LOCK: bool = True             # True=杈惧埌闃堝€煎悗"姘镐箙閿佸畾"锛屼粎绠＄悊鍛樺湪鍚庡彴鍙В閿侊紱False=鎸?LOGIN_LOCK_MINUTES 闄愭椂閿佸畾
LOGIN_FAIL_COUNTERS_RESET_ON_SUCCESS: bool = True  # 鎴愬姛鍚庢竻闆跺け璐ヨ鏁?
RATE_LIMIT_CAPTCHA_PER_MIN: int = 60          # 鍚?IP 姣忓垎閽?/captcha 娆℃暟涓婇檺
RATE_LIMIT_LOGIN_PER_MIN: int = 20            # 鍚?IP 姣忓垎閽?/login 娆℃暟涓婇檺

# ==================== 寮€婧愰儴缃插畨鍏ㄥ紑鍏?====================
# 鏄惁绂佺敤 Demo 璐﹀彿锛?23456/123456锛夌殑鑷姩鍒涘缓锛氱敓浜ч儴缃插缓璁涓?1
DISABLE_DEMO_USER: bool = str(os.getenv("DISABLE_DEMO_USER", "0") or "0").lower() in {"1", "true", "yes", "y", "on"}
# 鏄惁绂佺敤榛樿绠＄悊鍛橈紙100000锛夌殑鑷姩鍒涘缓锛涜涓?1 鍚庨渶閫氳繃 DB 鑴氭湰鎴栧懡浠よ鎵嬪姩鍒涘缓棣栦釜绠＄悊鍛?
DISABLE_DEFAULT_ADMIN: bool = str(os.getenv("DISABLE_DEFAULT_ADMIN", "0") or "0").lower() in {"1", "true", "yes", "y", "on"}
# 褰撴娴嬪埌褰撳墠绠＄悊鍛樹粛鍦ㄤ娇鐢ㄩ粯璁ゅ瘑鐮侊紙123456锛夋椂锛屾槸鍚﹀湪鐧诲綍鍝嶅簲閲岃姹傚己鍒舵敼瀵嗙爜
ENFORCE_CHANGE_DEFAULT_ADMIN_PWD: bool = str(os.getenv("ENFORCE_CHANGE_DEFAULT_ADMIN_PWD", "1") or "1").lower() not in {"0", "false", "no", "n", "off"}
# 褰撴娴嬪埌 Demo 璐﹀彿锛?23456锛変粛瀛樺湪/浠嶄娇鐢ㄩ粯璁ゅ瘑鐮佹椂锛岀櫥褰曟垚鍔熷悗鎻愮ず鏀瑰瘑
WARN_DEMO_DEFAULT_CREDENTIALS: bool = True

# ==================== 绠＄悊鍛樿处鍙?====================
# 榛樿绠＄悊鍛樿处鍙凤紙棣栨閮ㄧ讲鑷姩鍒涘缓锛屾棤绠＄悊鍛樻椂瑙﹀彂锛涢娆＄櫥褰曡绔嬪埢淇敼瀵嗙爜锛侊級
ADMIN_DEFAULT_ACCOUNT: str = os.getenv("ADMIN_ACCOUNT", "100000").strip()[:6] or "100000"
ADMIN_DEFAULT_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "123456").strip()[:12] or "123456"
# 瑙掕壊鏋氫妇锛?=鏅€氱敤鎴凤紙璁拌处/鏀剁锛夛紝1=瓒呯骇绠＄悊鍛橈紙鐢ㄦ埛绠＄悊/瑙ｉ攣/瀹¤锛?
ROLE_USER: int = 0
ROLE_ADMIN: int = 1
USER_ROLE_NAMES = {ROLE_USER: "鏅€氱敤鎴?, ROLE_ADMIN: "瓒呯骇绠＄悊鍛?}

# ==================== 鍚姩鏃跺畨鍏ㄨ嚜妫€ ====================
try:
    _WARN = "\033[1;31m[瀹夊叏璀﹀憡]\033[0m"
    _YEL = "\033[1;33m"
    _RST = "\033[0m"
    _is_prod_like = (
        bool(DISABLE_DEMO_USER)
        or bool(DISABLE_DEFAULT_ADMIN)
        or (CORS_ORIGINS and CORS_ORIGINS != ["*"])
    )
    if not _is_prod_like:
        _cfg_logger.warning(
            "%s 褰撳墠涓哄紑鍙?婕旂ず妯″紡锛孋ORS 鍏佽浠绘剰鏉ユ簮銆傜敓浜ч儴缃茶閫氳繃 .env 璁剧疆锛?sDISABLE_DEMO_USER=1銆丆ORS_ORIGINS=https://浣犵殑鍩熷悕%s",
            _WARN, _YEL, _RST,
        )
    if ADMIN_DEFAULT_PASSWORD == "123456" and not DISABLE_DEFAULT_ADMIN:
        _cfg_logger.warning(
            "%s 榛樿绠＄悊鍛樺瘑鐮佷粛涓?123456锛佺敓浜ч儴缃插墠璇峰湪 .env 璁剧疆 %sADMIN_PASSWORD=<寮哄瘑鐮?%s锛屾垨璁剧疆 DISABLE_DEFAULT_ADMIN=1 鍚庢墜鍔ㄥ垱寤洪涓鐞嗗憳銆?,
            _WARN, _YEL, _RST,
        )
    if DEMO_ACCOUNT.get("password") == "123456" and not DISABLE_DEMO_USER:
        _cfg_logger.warning(
            "%s Demo 璐﹀彿锛?s/%s锛変粛澶勪簬鍚敤鐘舵€侊紒鐢熶骇閮ㄧ讲璇峰湪 .env 璁剧疆 %sDISABLE_DEMO_USER=1%s 鍏抽棴鑷姩鍒涘缓銆?,
            _WARN, DEMO_ACCOUNT.get("account_no"), DEMO_ACCOUNT.get("password"), _YEL, _RST,
        )
    if JWT_SECRET in {"", "dev_secret_change_me_in_production", "change_me", "please_change_me"}:
        _cfg_logger.warning("%s JWT_SECRET 浣跨敤寮卞崰浣嶇锛佺敓浜ч儴缃插墠璇锋浛鎹负楂樼喌闅忔満瀛楃涓层€?, _WARN)
except Exception as _e:
    _cfg_logger.info("瀹夊叏鑷杈撳嚭璺宠繃: %s", _e)

REMINDER_STATUSES = ["鏈畬鎴?, "宸插畬鎴?, "宸茬‘璁?]
RENEW_MODES = ["30d", "1y"]

EXPORT_MAX_PAGE_SIZE = 200
DEFAULT_PAGE_SIZE = 50
IMPORT_MAX_ROWS = 5000
APP_VERSION = "rent-admin-v1.0"
DB_VERSION = "1.0"

    supabase_url = os.getenv('SUPABASE_URL', '')



