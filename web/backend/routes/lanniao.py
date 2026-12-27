# -*- coding: utf-8 -*-
"""局域网访问控制：状态 / 开关 / 刷新本机 IP。

原模块代码丢失，按前端 js/modules/lan.js 的调用契约重建。
真实监听地址由 app.py 决定（HTTP 模式监听 0.0.0.0），本模块只负责
状态持久化（data/lan_config.json）与访问地址展示，不改数据库。
"""
import json
import os
import socket
from pathlib import Path

from flask import Blueprint, request, jsonify

import config
from utils.decorators import login_required

lanniao_bp = Blueprint("lanniao", __name__)
CFG = Path(config.DATA_DIR) / "lan_config.json"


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


def _local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"
    finally:
        s.close()


def _port():
    try:
        return int(os.environ.get("PORT") or 5000)
    except Exception:
        return 5000


def _payload():
    d = _load()
    ip = _local_ip()
    port = _port()
    return {
        "enabled": bool(d.get("enabled")),
        "local_ip": ip,
        "access_url": f"http://{ip}:{port}",
        "port": port,
        "note": "需以 HTTP 模式启动（监听 0.0.0.0）才能被局域网其他设备访问",
    }


@lanniao_bp.get("/status")
@login_required
def status():
    return jsonify({"code": 0, "msg": "ok", "data": _payload()})


@lanniao_bp.post("/toggle")
@login_required
def toggle():
    body = request.get_json(force=True, silent=True) or {}
    d = _load()
    d["enabled"] = bool(body.get("enabled"))
    _save(d)
    return jsonify({"code": 0, "msg": "已更新局域网访问状态", "data": _payload()})


@lanniao_bp.post("/refresh")
@login_required
def refresh():
    return jsonify({"code": 0, "msg": "ok", "data": _payload()})
