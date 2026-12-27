# -*- coding: utf-8 -*-
"""远程访问状态（本地存储版）。

原模块代码丢失，按前端 js/modules/remote_access.js 的调用契约重建。
项目使用本地 SQLite 存储，服务端不自动拉起 ngrok / localtunnel 等外部
隧道进程；公网穿透请按 docs/远程访问说明.md 手动启动。
接口返回 code=0 的明确状态，避免前端每 2 秒轮询打出 404 风暴。
"""
import json
from datetime import datetime
from pathlib import Path

from flask import Blueprint, request, jsonify

import config
from utils.decorators import login_required

remote_access_bp = Blueprint("remote_access", __name__)
CFG = Path(config.DATA_DIR) / "remote_access.json"


def _load():
    try:
        return json.loads(CFG.read_text(encoding="utf-8")) if CFG.exists() else {}
    except Exception:
        return {}


def _save(d):
    try:
        CFG.parent.mkdir(parents=True, exist_ok=True)
        CFG.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
    except Exception:
        pass


def _payload():
    d = _load()
    url = d.get("public_url") or ""
    return {
        "enabled": bool(d.get("enabled")) and bool(url),
        "public_url": url,
        "local_ip": "127.0.0.1",
        "updated_at": d.get("updated_at") or "",
        "url": url if d.get("enabled") else None,
        "note": "公网隧道未由服务端托管，请按 docs/远程访问说明.md 手动启动",
    }


@remote_access_bp.get("/status")
@login_required
def status():
    return jsonify({"code": 0, "msg": "ok", "data": _payload()})


@remote_access_bp.get("/check-url")
@login_required
def check_url():
    d = _payload()
    return jsonify({"code": 0, "msg": "ok", "data": {"enabled": d["enabled"], "url": d["url"]}})


@remote_access_bp.post("/toggle")
@login_required
def toggle():
    body = request.get_json(force=True, silent=True) or {}
    d = _load()
    d["enabled"] = bool(body.get("enabled")) and bool(d.get("public_url"))
    d["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    _save(d)
    return jsonify({
        "code": 0,
        "msg": "公网隧道需手动启动，已记录开关状态",
        "data": _payload(),
    })
