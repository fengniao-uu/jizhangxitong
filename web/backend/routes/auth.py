from flask import Blueprint, request, jsonify, g, send_file
import datetime as dt
import time as _time
from collections import defaultdict, deque
import threading as _th
import io

import config
from utils.decorators import login_required
from services.auth_service import AuthService
from db import get_adapter


def _fail_resp(msg, code=400, data=None):
    """AuthService._fail 返回 (body, http_status)，必须解包后再 jsonify。"""
    body, status = AuthService._fail(msg, code, data)
    return jsonify(body), status


auth_bp = Blueprint("auth", __name__)

_RL_LOCK = _th.Lock()
_RL_WINDOWS: dict = {}


def _rate_limit_check(tag: str, ip: str, max_per_minute: int) -> tuple:
    now = _time.monotonic()
    window = 60.0
    key = f"{tag}|{ip}"
    with _RL_LOCK:
        dq = _RL_WINDOWS.get(key)
        if dq is None:
            dq = deque()
            _RL_WINDOWS[key] = dq
        while dq and dq[0] <= now - window:
            dq.popleft()
        remain = max_per_minute - len(dq)
        reset_sec = int(max(0.0, (dq[0] + window) - now)) if dq else 0
        if remain <= 0:
            return False, 0, reset_sec
        dq.append(now)
        if len(_RL_WINDOWS) > 20000:
            oldest_k = None
            oldest_t = now
            for k, q in _RL_WINDOWS.items():
                while q and q[0] <= now - window:
                    q.popleft()
                if not q:
                    oldest_k = k
                    break
                if q[0] < oldest_t:
                    oldest_t = q[0]
                    oldest_k = k
            if oldest_k and oldest_k in _RL_WINDOWS:
                _RL_WINDOWS.pop(oldest_k, None)
        return True, remain - 1, reset_sec


def _remote_ip() -> str:
    xff = request.headers.get("X-Forwarded-For", "")
    if xff:
        return xff.split(",", 1)[0].strip() or (request.remote_addr or "")
    return request.remote_addr or ""


def _ua() -> str:
    return (request.headers.get("User-Agent") or "")[:512]


def _json() -> dict:
    return request.get_json(force=True, silent=True) or {}
def _is_within(path, root):
    """校验 path 是否位于 root 之内（防止目录遍历）"""
    import os
    try:
        p = os.path.normcase(str(path))
        r = os.path.normcase(str(root))
        return os.path.commonpath([p, r]) == r
    except Exception:
        return False





@auth_bp.post("/register")
def register():
    r = _json()
    result = AuthService.register(
        r.get("account_no"),
        r.get("password"),
        nickname=r.get("nickname") or r.get("name") or "",
        ip=_remote_ip(),
        ua=_ua(),
    )
    if isinstance(result, tuple):
        body, code = result
        return jsonify(body), code
    return jsonify(result)


@auth_bp.post("/login")
def login():
    ip = _remote_ip()
    ua = _ua()
    ok, remain, reset_s = _rate_limit_check("login", ip, config.RATE_LIMIT_LOGIN_PER_MIN)
    if not ok:
        try:
            get_adapter().insert_session_log(
                user_id=0, jti="", ip=ip, ua=ua,
                is_success=False, fail_reason="rate_limited_login", attempt_account="",
            )
        except Exception:
            pass
        return jsonify({"code": 429, "msg": f"登录请求过于频繁，请 {reset_s} 秒后重试", "data": {"retry_after": reset_s, "limit": config.RATE_LIMIT_LOGIN_PER_MIN}}), 429
    r = _json()
    account_no = r.get("account_no") or r.get("username")
    password = r.get("password")
    import logging
    logging.getLogger().warning(f"[DEBUG ROUTE] account_no={repr(account_no)} password={repr(password)} type={type(password).__name__} len={len(str(password))}")
    
    result = AuthService.login(account_no, password, ip=ip, ua=ua)
    if isinstance(result, tuple):
        body, code = result
        return jsonify(body), code
    return jsonify(result)


@auth_bp.post("/logout")
@login_required
def logout():
    jti = getattr(g, "current_jti", "") or ""
    result = AuthService.logout(jti)
    if isinstance(result, tuple):
        body, code = result
        return jsonify(body), code
    return jsonify(result)


@auth_bp.get("/me")
@login_required
def me():
    user = g.current_user
    return jsonify(AuthService.me(user))


@auth_bp.post("/change-password")
@login_required
def change_password():
    user = g.current_user
    r = _json()
    result = AuthService.change_password(
        user, r.get("old_password"), r.get("new_password")
    )
    if isinstance(result, tuple):
        body, code = result
        return jsonify(body), code
    return jsonify(result)


@auth_bp.put("/profile")
@login_required
def update_profile():
    user = g.current_user
    r = _json()
    nickname = r.get("nickname", "")
    phone = r.get("phone", "")
    adapter = get_adapter()
    ok = adapter.update_profile(int(user["id"]), nickname, phone)
    if ok:
        return jsonify(AuthService._ok({"nickname": nickname, "phone": phone}))
    return _fail_resp("更新失败，请稍后重试", 500)


@auth_bp.get("/sessions")
@login_required
def list_sessions():
    user = g.current_user
    adapter = get_adapter()
    sessions = adapter.list_sessions(int(user["id"]))
    current_jti = getattr(g, "current_jti", "") or ""
    for s in sessions:
        s["is_current"] = s["jti"] == current_jti
    return jsonify(AuthService._ok({"list": sessions}))


@auth_bp.post("/cancel-account")
@login_required
def cancel_account():
    user = g.current_user
    r = _json()
    result = AuthService.cancel_account(user, r.get("confirm_password") or r.get("password"))
    if isinstance(result, tuple):
        body, code = result
        return jsonify(body), code
    resp = jsonify(result)
    return resp


@auth_bp.post("/delete-account")
@login_required
def delete_account():
    return cancel_account()


@auth_bp.get("/session-status")
@login_required
def session_status():
    user = g.current_user
    result = AuthService.session_status(user)
    return jsonify(result)


@auth_bp.get("/list-folders")
@login_required
def list_folders():
    """浏览可选存储目录。限制在用户主目录与应用数据目录内，避免全盘枚举。"""
    import os
    from pathlib import Path

    home = Path.home().resolve()
    data_dir = Path(config.DATA_DIR).resolve()
    roots = [home]
    if not _is_within(data_dir, home):
        roots.append(data_dir)

    raw = (request.args.get("path") or "").strip()
    if not raw:
        folders = [{"name": str(r), "path": str(r), "type": "root"} for r in roots]
        return jsonify(AuthService._ok({"folders": folders, "roots": [str(r) for r in roots]}))
    try:
        target = Path(raw).expanduser().resolve()
    except Exception:
        return _fail_resp("路径无效", 400)
    if not any(_is_within(target, r) for r in roots):
        return _fail_resp("只能浏览用户目录与应用数据目录", 403)
    try:
        folders = []
        for entry in os.scandir(str(target)):
            try:
                if entry.is_dir() and not entry.name.startswith("."):
                    folders.append({"name": entry.name, "path": entry.path, "type": "folder"})
            except OSError:
                continue
        folders.sort(key=lambda x: x["name"].lower())
        return jsonify(AuthService._ok({"folders": folders, "current_path": str(target)}))
    except Exception as e:
        return _fail_resp(str(e), 500)


@auth_bp.get("/system-settings")

@login_required
def get_system_settings():
    adapter = get_adapter()
    storage_path = adapter.get_system_setting("storage_path", "")
    return jsonify(AuthService._ok({"storage_path": storage_path}))


@auth_bp.put("/system-settings")
@login_required
def set_system_settings():
    """保存存储路径：校验边界后再创建目录，防止任意路径写入。"""
    import os
    from pathlib import Path

    r = _json()
    storage_path = (r.get("storage_path") or "").strip()
    adapter = get_adapter()
    if storage_path:
        try:
            target = Path(storage_path).expanduser().resolve()
        except Exception:
            return _fail_resp("路径无效", 400)
        home = Path.home().resolve()
        data_dir = Path(config.DATA_DIR).resolve()
        if not (_is_within(target, home) or _is_within(target, data_dir)):
            return _fail_resp("存储路径必须位于用户目录或应用数据目录内", 403)
        try:
            os.makedirs(str(target), exist_ok=True)
        except Exception as e:
            return _fail_resp(f"目录创建失败: {e}", 400)
        adapter.set_system_setting("storage_path", str(target))
        storage_path = str(target)
    return jsonify(AuthService._ok({"storage_path": storage_path}))


