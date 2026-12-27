# recycle_bin routes
from flask import Blueprint, request, jsonify, g
from db import get_adapter
from utils.decorators import login_required

recycle_bp = Blueprint("recycle", __name__)

def _json():
    return request.get_json(force=True, silent=True) or {}

def _q(k, default=None):
    v = request.args.get(k)
    return default if v is None or v == "" else v

@recycle_bp.get("/transactions")
@login_required
def recycle_tx_list():
    uid = int(g.current_user["id"])
    page = max(1, int(_q("page", 1) or 1))
    ps = min(500, max(1, int(_q("page_size", 50) or 50)))
    r = get_adapter().list_soft_deleted_transactions(uid, page, ps)
    return jsonify({"code": 0, "msg": "ok", "data": r})

@recycle_bp.get("/reminders")
@login_required
def recycle_rem_list():
    uid = int(g.current_user["id"])
    page = max(1, int(_q("page", 1) or 1))
    ps = min(500, max(1, int(_q("page_size", 50) or 50)))
    r = get_adapter().list_soft_deleted_reminders(uid, page, ps)
    return jsonify({"code": 0, "msg": "ok", "data": r})

@recycle_bp.post("/transactions/<int:tid>/restore")
@login_required
def recycle_tx_restore(tid):
    uid = int(g.current_user["id"])
    if not get_adapter().restore_transaction(uid, tid):
        return jsonify({"code": 404, "msg": "not found", "data": None}), 404
    return jsonify({"code": 0, "msg": "restored", "data": {"id": tid}})

@recycle_bp.post("/reminders/<int:rid>/restore")
@login_required
def recycle_rem_restore(rid):
    uid = int(g.current_user["id"])
    if not get_adapter().restore_reminder(uid, rid):
        return jsonify({"code": 404, "msg": "not found", "data": None}), 404
    return jsonify({"code": 0, "msg": "restored", "data": {"id": rid}})

@recycle_bp.delete("/transactions/<int:tid>")
@login_required
def recycle_tx_del(tid):
    uid = int(g.current_user["id"])
    if not get_adapter().permanent_delete_transaction(uid, tid):
        return jsonify({"code": 404, "msg": "not found", "data": None}), 404
    return jsonify({"code": 0, "msg": "deleted", "data": {"id": tid}})

@recycle_bp.delete("/reminders/<int:rid>")
@login_required
def recycle_rem_del(rid):
    uid = int(g.current_user["id"])
    if not get_adapter().permanent_delete_reminder(uid, rid):
        return jsonify({"code": 404, "msg": "not found", "data": None}), 404
    return jsonify({"code": 0, "msg": "deleted", "data": {"id": rid}})

@recycle_bp.post("/purge-old")
@login_required
def recycle_purge():
    days = int(_q("days", 60) or 60)
    r = get_adapter().purge_old_deleted_records(max_days=days)
    return jsonify({"code": 0, "msg": "done", "data": r})

@recycle_bp.get("/stats")
@login_required
def recycle_stats():
    uid = int(g.current_user["id"])
    r = get_adapter().get_recycle_bin_stats(uid)
    return jsonify({"code": 0, "msg": "ok", "data": r})