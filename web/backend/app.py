import os, sys, logging, traceback, uuid
from datetime import datetime
from pathlib import Path

from flask import Flask, jsonify, request, send_file, g
from flask_cors import CORS

import config  # noqa: E402
from config import CORS_ORIGINS, JWT_SECRET, APP_VERSION, LOG_DIR
from utils.decorators import login_required

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"

from init_db import ensure_db_initialized

_db_initialized = False

def ensure_db_lazy():
    global _db_initialized
    if not _db_initialized:
        try:
            ensure_db_initialized()
            _db_initialized = True
        except Exception as e:
            import logging
            logging.getLogger("app").error(f"Database init failed: {e}")
            raise

app = Flask(__name__, static_folder=None)
app.config["JWT_SECRET"] = JWT_SECRET
app.config["JSON_AS_ASCII"] = False
app.config["MAX_CONTENT_LENGTH"] = 32 * 1024 * 1024

# Use dynamic origin reflection for proper CORS + credentials support
CORS(app, resources={r"/api/*": {}}, supports_credentials=True)

IS_CF = any(
    k in os.environ for k in ("CF_PAGES", "CF_WORKER", "CLOUDFLARE_WORKER", "CF_PAGES_COMMIT_SHA")
) or os.environ.get("WORKER_RUNTIME", "") == "cloudflare"

try:
    if not IS_CF:
        os.makedirs(LOG_DIR, exist_ok=True)
except Exception:
    pass

today_str = datetime.now().strftime("%Y%m%d")
logger = logging.getLogger("app")
logger.setLevel(logging.INFO)
if not logger.handlers:
    if not IS_CF:
        try:
            log_path = Path(LOG_DIR) / f"app-{today_str}.log"
            file_handler = logging.FileHandler(str(log_path), encoding="utf-8")
            file_handler.setLevel(logging.INFO)
            file_handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s | %(message)s"))
            logger.addHandler(file_handler)
        except Exception:
            pass
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(logging.INFO)
    console_handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s | %(message)s"))
    logger.addHandler(console_handler)
app.logger.handlers = logger.handlers
app.logger.setLevel(logging.INFO)

from routes.auth import auth_bp
from routes.dashboard import dashboard_bp

app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(auth_bp, name="auth_user", url_prefix="/api/user")
app.register_blueprint(dashboard_bp, url_prefix="/api/dashboard")

try:
    from routes.admin import admin_bp
    app.register_blueprint(admin_bp, url_prefix="/api/admin")
except Exception as e:
    app.logger.warning(f"Skip blueprint: routes.admin: {e}")

try:
    from routes.transactions import transactions_bp
    app.register_blueprint(transactions_bp, url_prefix="/api/transactions")
except Exception as e:
    app.logger.warning(f"Skip blueprint: routes.transactions: {e}")

try:
    from routes.members import members_bp
    app.register_blueprint(members_bp, url_prefix='/api/members')
except Exception as e:
    app.logger.warning(f'Skip blueprint: routes.members: {e}')

try:
    from routes.reminders import reminders_bp
    app.register_blueprint(reminders_bp, url_prefix="/api/reminders")
except Exception as e:
    app.logger.warning(f"Skip blueprint: routes.reminders: {e}")

try:
    from routes.stats import stats_bp
    app.register_blueprint(stats_bp, url_prefix="/api/stats")
except Exception as e:
    app.logger.warning(f"Skip blueprint: routes.stats: {e}")

try:
    from routes.io import io_bp
    app.register_blueprint(io_bp, url_prefix="/api/io")
except Exception as e:
    app.logger.warning(f"Skip blueprint: routes.io: {e}")

# 每个蓝图独立注册：任一模块导入失败不再连带吞掉后面的模块
_OPTIONAL_BLUEPRINTS = (
    ("routes.lanniao", "lanniao_bp", "/api/lanniao"),
    ("routes.ocr", "ocr_bp", "/api/ocr"),
    ("routes.ai_detect", "ai_detect_bp", "/api/admin/ai-detect"),
    ("routes.remote_access", "remote_access_bp", "/api/remote-access"),
    ("routes.recycle_bin", "recycle_bp", "/api/admin/recycle-bin"),
)
for _mod, _attr, _prefix in _OPTIONAL_BLUEPRINTS:
    try:
        _m = __import__(_mod, fromlist=[_attr])
        app.register_blueprint(getattr(_m, _attr), url_prefix=_prefix)
    except Exception as e:
        app.logger.warning(f"Skip blueprint {_mod}: {type(e).__name__}: {e}")

@app.before_request
def _before_request():
    if request.path.startswith("/api/"):
        ensure_db_lazy()

@app.get("/api/system/health")
def system_health():
    try:
        ensure_db_lazy()
        from db import get_adapter
        adapter = get_adapter()
        db_ok = True
    except Exception as e:
        db_ok = False
        logger.warning(f"health check: database unavailable: {type(e).__name__}: {e}")
    return jsonify(
        {
            "code": 0,
            "msg": "ok",
            "data": {"db_ok": db_ok}
        }
    )

@app.route("/api/version")
def _api_version():
    """返回当前版本时间戳，用于前端检测是否需要强制刷新。无需登录。"""
    import time as _time
    return jsonify({"code": 0, "data": {"v": str(int(_time.time()))}})


@app.route("/api/system/announcement")
@app.route("/api/system/announcements")
def system_announcement():
    """公共接口：获取当前生效公告列表；用户/登录页/首页顶部展示公告；无需登录。只返回当前生效中、未删除的。"""
    from db import get_adapter
    try:
        limit = max(1, min(50, int(request.args.get("limit", 8) or 8)))
    except Exception:
        limit = 8
    raw_list = get_adapter().list_public_announcements(limit=limit)
    safe = []
    for r in raw_list or []:
        if not isinstance(r, dict):
            continue
        r["is_pinned"] = bool(int(r.get("is_pinned") or 0))
        r["priority"] = int(r.get("priority") or 0)
        safe.append(r)
    return jsonify({"code": 0, "msg": "ok", "data": {"list": safe, "server_time": datetime.now().strftime("%Y-%m-%d %H:%M:%S")}})

@app.get("/api/system/recycle-info")
@login_required
def system_recycle_info():
    """公共接口：获取回收站信息和清理规则；所有登录账号均可访问"""
    from db import get_adapter
    uid = int(g.current_user["id"])
    adapter = get_adapter()
    stats = adapter.get_recycle_bin_stats(uid)
    return jsonify({
        "code": 0,
        "msg": "ok",
        "data": {
            "transaction_count": stats.get("transaction_count", 0),
            "reminder_count": stats.get("reminder_count", 0),
            "income_deleted": stats.get("income_deleted", 0),
            "expense_deleted": stats.get("expense_deleted", 0),
            "purge_days": 60,
            "purge_policy": "软删除的数据在回收站保留 60 天（约2个月），超出后将被自动永久清除，无法找回。请及时恢复需要的数据。",
        },
    })


@app.route("/_clear_cache.html")
def _serve_clear_cache():
    return send_file(str(FRONTEND_DIR / "_clear_cache.html"))
@app.route("/")
def _serve_index():
    html = (FRONTEND_DIR / "index.html").read_text(encoding="utf-8")
    # Inject no-cache headers into served HTML
    html = html.replace('<head>', '<head><meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate"><meta http-equiv="Pragma" content="no-cache"><meta http-equiv="Expires" content="0">', 1)
    origin = request.scheme + "://" + request.host
    inject = "<script>window.__API_BASE__ = " + repr(origin) + ";</script>"
    html = html.replace("<script src=\"/js/pwa-register.js\"></script>", inject + "<script src=\"/js/pwa-register.js\"></script>")
    # Inject version-check script BEFORE any other JS loads
    version_check = '<script>!function(){try{var s=localStorage.getItem("_sa_v"),t=null;fetch("/api/version",{credentials:"omit"}).then(function(r){return r.json()}).then(function(d){t=d&&d.data&&d.data.v||null;if(s&&t&&s!==t){localStorage.setItem("_sa_v",t);location.reload(true)}}).catch(function(){})}catch(e){}}();</script>'
    html = html.replace("</head>", version_check + "</head>", 1)

    import time
    ts = str(int(time.time()))
    import glob as _glob
    _all_js = sorted([f.replace(str(FRONTEND_DIR), "").replace(chr(92), "/") for f in _glob.glob(str(FRONTEND_DIR / "js/**/*.js"), recursive=True)])
    _all_css = sorted([f.replace(str(FRONTEND_DIR), "").replace(chr(92), "/").lstrip("/") for f in _glob.glob(str(FRONTEND_DIR / "css/**/*.css"), recursive=True)])
    _all_icons = sorted(["/" + f.replace(str(FRONTEND_DIR), "").replace(chr(92), "/").lstrip("/") for f in _glob.glob(str(FRONTEND_DIR / "icons/**/*.*"), recursive=True)])
    for suffix in ["/manifest.json","/sw.js"] + _all_js + _all_css + _all_icons:
        param = "?t="+ts
        html = html.replace(f'src="'+suffix+'"', f'src="'+suffix+param+'"')
        html = html.replace(f'href="'+suffix+'"', f'href="'+suffix+param+'"')
    return html
@app.route("/<path:filename>")
def _serve_static_file(filename):
    target = (FRONTEND_DIR / filename).resolve()
    if not str(target).startswith(str(FRONTEND_DIR.resolve())):
        return jsonify({"code": 403, "msg": "禁止访问", "data": None}), 403
    if target.is_file():
        return send_file(str(target))
    return jsonify({"code": 404, "msg": "资源不存在", "data": {"path": filename}}), 404

def _now_trace_id() -> str:
    return datetime.now().strftime("%Y%m%d%H%M%S") + "-" + uuid.uuid4().hex[:6]

@app.errorhandler(400)
def _h400(e):
    tid = _now_trace_id()
    logger.warning(f"[400][tid={tid}] {request.method} {request.path} | {str(e)[:200]}")
    return jsonify({"code": 400, "msg": "请求参数不正确", "data": None, "trace_id": tid}), 400

@app.errorhandler(401)
def _h401(e):
    tid = _now_trace_id()
    logger.info(f"[401][tid={tid}] {request.method} {request.path} | {getattr(e, 'description', '')[:200]}")
    return (
        jsonify(
            {
                "code": 401,
                "msg": getattr(e, "description", "请先登录") or "请先登录",
                "data": None,
                "trace_id": tid,
            }
        ),
        401,
    )

@app.errorhandler(403)
def _h403(e):
    tid = _now_trace_id()
    logger.warning(f"[403][tid={tid}] {request.method} {request.path}")
    return jsonify({"code": 403, "msg": "您没有权限执行该操作", "data": None, "trace_id": tid}), 403

@app.errorhandler(404)
def _h404(e):
    return (
        jsonify(
            {
                "code": 404,
                "msg": "资源不存在",
                "data": {"path": request.path},
                "trace_id": _now_trace_id(),
            }
        ),
        404,
    )

@app.errorhandler(500)
def _h500(e):
    tid = _now_trace_id()
    tb = traceback.format_exc(limit=100)
    return (
        jsonify(
            {
                "code": 500,
                "msg": "服务繁忙请稍后重试",
                "data": None,
                "trace_id": tid,
            }
        ),
        500,
    )

@app.errorhandler(Exception)
def _any(e):
    from werkzeug.exceptions import HTTPException
    if isinstance(e, HTTPException):
        # 405/409/413/429 等保留原始状态码，别一律转成 500
        return jsonify({
            "code": e.code,
            "msg": getattr(e, "description", "") or e.name,
            "data": None,
        }), e.code
    tid = _now_trace_id()
    tb = traceback.format_exc(limit=100)
    logger.error(f"[EXC][tid={tid}] {request.method} {request.path} exc={type(e).__name__}:{e}\n{tb}")
    return (
        jsonify(
            {
                "code": 500,
                "msg": "服务繁忙请稍后重试",
                "data": None,
                "trace_id": tid,
            }
        ),
        500,
    )

@app.after_request
def set_cache_headers(response):
    # Only no-cache for HTML and JSON (API responses)
    if response.content_type and any(t in response.content_type for t in ['text/html', 'application/json']):
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    else:
        # Cache static assets (JS, CSS, images, manifest, sw.js) for 1 hour
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
    return response

if __name__ == "__main__":
    _port = int(os.environ.get("PORT", 5000))
    _ssl_cert = os.environ.get("SSL_CERTFILE")
    _ssl_key = os.environ.get("SSL_KEYFILE")
    
    # 判断是否启用 HTTPS（用于 PWA iOS 访问）
    use_https = bool(_ssl_cert and _ssl_key)
    
    if use_https:
        logger.info(f"[{APP_VERSION}] Start HTTPS on https://127.0.0.1:{_port}")
        app.run(host="127.0.0.1", port=_port, ssl_context=(_ssl_cert, _ssl_key), debug=False, threaded=True)
    else:
        logger.info(f"[{APP_VERSION}] Start HTTP on http://0.0.0.0:{_port} · DB_ADAPTER={config.DB_ADAPTER}")
        app.run(host="0.0.0.0", port=_port, debug=False, threaded=True)
