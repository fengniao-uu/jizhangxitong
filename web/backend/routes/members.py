"""
人员管理路由（Blueprint: /api/members 前缀）
- 接口需要 @login_required 登录验证
- 数据按 user_id 隔离，每个用户只能操作自己的成员数据
"""
from __future__ import annotations

from flask import Blueprint, request, jsonify, g
from typing import Any, Dict

import config
from utils.decorators import login_required
from db import get_adapter

members_bp = Blueprint("members", __name__)

PERSON_TYPE_MAP = {
    "resident": "住户",
    "tenant": "租客",
    "staff": "员工",
    "guest": "访客",
    "other": "其他",
}

def _json() -> Dict[str, Any]:
    return request.get_json(force=True, silent=True) or {}


def _q(k, default=None):
    v = request.args.get(k)
    if v is None or v == "":
        return default
    return v


def _safe_member(row: Dict[str, Any]) -> Dict[str, Any]:
    """去除敏感字段，确保返回安全数据"""
    if not row or not isinstance(row, dict):
        return {}
    data = dict(row)
    data["person_type_text"] = PERSON_TYPE_MAP.get(data.get("person_type", ""), data.get("person_type", ""))
    return data

def _normalize_member_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    person_type = str(payload.get("person_type", "resident") or "resident").strip()
    if person_type not in PERSON_TYPE_MAP:
        person_type = "resident"
    normalized = dict(payload)
    normalized["person_type"] = person_type
    normalized["id_card"] = str(payload.get("id_card", "") or "").strip()
    normalized["emergency_contact"] = str(payload.get("emergency_contact", "") or "").strip()
    normalized["emergency_phone"] = str(payload.get("emergency_phone", "") or "").strip()
    normalized["building"] = str(payload.get("building", "") or "").strip()
    normalized["floor"] = str(payload.get("floor", "") or "").strip()
    normalized["room_no"] = str(payload.get("room_no", "") or "").strip()
    normalized["check_in_date"] = str(payload.get("check_in_date", "") or "").strip() or None
    normalized["check_out_date"] = str(payload.get("check_out_date", "") or "").strip() or None
    return normalized


@members_bp.get("")
@login_required
def list_members():
    """获取人员列表"""
    uid = int(g.current_user["id"])
    keyword = str(_q("keyword", "") or "").strip()
    relation = str(_q("relation", "") or "").strip()
    sort = str(_q("sort", "sort_order_asc") or "").strip()
    person_type = str(_q("person_type", "") or "").strip()
    building = str(_q("building", "") or "").strip()
    floor = str(_q("floor", "") or "").strip()
    room_no = str(_q("room_no", "") or "").strip()
    include_deleted = str(_q("include_deleted", "0") or "0") in ("1", "true", "True")
    res = get_adapter().list_members(
        uid, keyword=keyword, relation=relation, sort=sort,
        person_type=person_type, building=building, floor=floor, room_no=room_no,
        include_deleted=include_deleted,
    )
    res["list"] = [_safe_member(r) for r in (res.get("list") or [])]
    return jsonify({"code": 0, "msg": "ok", "data": res})


@members_bp.get("/<int:member_id>")
@login_required
def get_member(member_id: int):
    """获取单个成员详情"""
    uid = int(g.current_user["id"])
    m = get_adapter().get_member(uid, int(member_id))
    if not m:
        return jsonify({"code": 404, "msg": "成员不存在", "data": None}), 404
    return jsonify({"code": 0, "msg": "ok", "data": _safe_member(m)})


@members_bp.post("")
@login_required
def create_member():
    """创建成员"""
    uid = int(g.current_user["id"])
    r = _json()
    name = str(r.get("name", "") or "").strip()
    if not name:
        return jsonify({"code": 400, "msg": "姓名不能为空", "data": None}), 400
    if len(name) > 50:
        return jsonify({"code": 400, "msg": "姓名不能超过50个字符", "data": None}), 400
    member_id = get_adapter().create_member(uid, _normalize_member_payload(r), record_history=True, changed_by=str(g.current_user.get("nickname", "") or ""))
    if member_id <= 0:
        return jsonify({"code": 500, "msg": "创建失败", "data": None}), 500
    return jsonify({"code": 0, "msg": "创建成功", "data": {"id": member_id}})


@members_bp.put("/<int:member_id>")
@login_required
def update_member(member_id: int):
    """更新成员信息"""
    uid = int(g.current_user["id"])
    r = _json()
    if not r:
        return jsonify({"code": 400, "msg": "请求体不能为空", "data": None}), 400
    ok = get_adapter().update_member(uid, int(member_id), _normalize_member_payload(r))
    if not ok:
        return jsonify({"code": 404, "msg": "成员不存在或无更新", "data": None}), 404
    return jsonify({"code": 0, "msg": "更新成功", "data": {"id": member_id}})


@members_bp.get("/history/<int:member_id>")
@login_required
def member_history(member_id: int):
    uid = int(g.current_user["id"])
    limit = int(_q("limit", 100) or 100)
    limit = max(1, min(limit, 200))
    res = get_adapter().list_member_history(uid, int(member_id), limit=limit)
    return jsonify({"code": 0, "msg": "ok", "data": res})


@members_bp.post("/import")
@login_required
def import_members():
    uid = int(g.current_user["id"])
    payload = request.get_json(silent=True) or {}
    rows = payload.get("rows", [])
    if not isinstance(rows, list) or not rows:
        return jsonify({"code": 400, "msg": "导入数据不能为空", "data": None}), 400
    cleaned = []
    for raw in rows:
        if not isinstance(raw, dict):
            continue
        name = str(raw.get("name", "") or "").strip()
        if not name:
            continue
        cleaned.append(_normalize_member_payload(raw))
    if not cleaned:
        return jsonify({"code": 400, "msg": "导入数据无效", "data": None}), 400
    created = get_adapter().batch_import_members(uid, cleaned, changed_by=str(g.current_user.get("nickname", "") or ""))
    return jsonify({"code": 0, "msg": f"已导入 {created} 条人员档案", "data": {"imported": created}})


@members_bp.delete("/<int:member_id>")
@login_required
def delete_member(member_id: int):
    """软删除成员"""
    uid = int(g.current_user["id"])
    ok = get_adapter().delete_member(uid, int(member_id))
    if not ok:
        return jsonify({"code": 404, "msg": "成员不存在", "data": None}), 404
    return jsonify({"code": 0, "msg": "删除成功", "data": {"id": member_id}})


@members_bp.post("/batch-delete")
@login_required
def batch_delete_members():
    """批量删除成员"""
    uid = int(g.current_user["id"])
    data = request.get_json(silent=True) or {}
    member_ids = data.get("member_ids", [])
    if not member_ids:
        return jsonify({"code": 400, "msg": "未指定要删除的成员", "data": None}), 400
    member_ids = [int(x) for x in member_ids if str(x).isdigit()]
    deleted = get_adapter().batch_delete_members(uid, member_ids)
    return jsonify({"code": 0, "msg": f"已删除 {deleted} 条记录", "data": {"deleted": deleted}})


@members_bp.get("/stats")
@login_required
def member_stats():
    """获取人员统计信息"""
    uid = int(g.current_user["id"])
    stats = get_adapter().member_stats(uid)
    return jsonify({"code": 0, "msg": "ok", "data": stats})


# ============== 租户管理 ====================

@members_bp.get("/tenants")
@login_required
def list_tenants():
    uid = int(g.current_user["id"])
    res = get_adapter().list_tenants(uid, keyword=_q("keyword"), room_no=_q("room_no"), building=_q("building"), floor=_q("floor"), role=_q("role"), sort=_q("sort", "check_in_date_desc"))
    return jsonify({"code": 0, "msg": "ok", "data": res})

@members_bp.get("/tenants/<int:tenant_id>")
@login_required
def get_tenant(tenant_id: int):
    uid = int(g.current_user["id"])
    t = get_adapter().get_tenant(uid, int(tenant_id))
    if not t:
        return jsonify({"code": 404, "msg": "租户不存在", "data": None}), 404
    return jsonify({"code": 0, "msg": "ok", "data": t})

@members_bp.post("/tenants")
@login_required
def create_tenant():
    uid = int(g.current_user["id"])
    r = _json()
    if not r.get("name"):
        return jsonify({"code": 400, "msg": "姓名不能为空", "data": None}), 400
    tid = get_adapter().create_tenant(uid, r)
    if tid <= 0:
        return jsonify({"code": 500, "msg": "创建失败", "data": None}), 500
    return jsonify({"code": 0, "msg": "创建成功", "data": {"id": tid}})

@members_bp.put("/tenants/<int:tenant_id>")
@login_required
def update_tenant(tenant_id: int):
    uid = int(g.current_user["id"])
    ok = get_adapter().update_tenant(uid, int(tenant_id), _json())
    if not ok:
        return jsonify({"code": 404, "msg": "租户不存在", "data": None}), 404
    return jsonify({"code": 0, "msg": "更新成功", "data": {"id": tenant_id}})

@members_bp.delete("/tenants/<int:tenant_id>")
@login_required
def delete_tenant(tenant_id: int):
    uid = int(g.current_user["id"])
    ok = get_adapter().delete_tenant(uid, int(tenant_id))
    if not ok:
        return jsonify({"code": 404, "msg": "租户不存在", "data": None}), 404
    return jsonify({"code": 0, "msg": "删除成功", "data": {"id": tenant_id}})

@members_bp.post("/tenants/batch-delete")
@login_required
def batch_delete_tenants():
    uid = int(g.current_user["id"])
    data = request.get_json(silent=True) or {}
    ids = data.get("tenant_ids", [])
    if not ids:
        return jsonify({"code": 400, "msg": "未指定要删除的租户", "data": None}), 400
    deleted = get_adapter().batch_delete_tenants(uid, [int(x) for x in ids if str(x).isdigit()])
    return jsonify({"code": 0, "msg": f"已删除 {deleted} 条", "data": {"deleted": deleted}})

@members_bp.get("/tenants/stats")
@login_required
def tenant_stats():
    uid = int(g.current_user["id"])
    return jsonify({"code": 0, "msg": "ok", "data": get_adapter().tenant_stats(uid)})

# ============== 访客管理 ====================

@members_bp.get("/visitors")
@login_required
def list_visitors():
    uid = int(g.current_user["id"])
    res = get_adapter().list_visitors(
        uid,
        keyword=_q("keyword"),
        room_no=_q("room_no"),
        status=_q("status"),
        start_date=_q("start_date"),
        end_date=_q("end_date"),
        building=_q("building"),
        floor=_q("floor"),
    )
    return jsonify({"code": 0, "msg": "ok", "data": res})

@members_bp.get("/visitors/<int:visitor_id>")
@login_required
def get_visitor(visitor_id: int):
    uid = int(g.current_user["id"])
    v = get_adapter().get_visitor(uid, int(visitor_id))
    if not v:
        return jsonify({"code": 404, "msg": "访客不存在", "data": None}), 404
    return jsonify({"code": 0, "msg": "ok", "data": v})

@members_bp.post("/visitors")
@login_required
def create_visitor():
    uid = int(g.current_user["id"])
    r = _json()
    if not r.get("name"):
        return jsonify({"code": 400, "msg": "姓名不能为空", "data": None}), 400
    vid = get_adapter().create_visitor(uid, r)
    if vid <= 0:
        return jsonify({"code": 500, "msg": "创建失败", "data": None}), 500
    visitor = get_adapter().get_visitor(uid, vid)
    if visitor:
        get_adapter().add_visitor_trace(uid, vid, location=f"{visitor.get('visit_building','')} {visitor.get('visit_floor','')} {visitor.get('visit_room_no','')}".strip(), note="访客登记创建", recorded_by=str(g.current_user.get("nickname", "") or ""))
    return jsonify({"code": 0, "msg": "创建成功", "data": {"id": vid}})


@members_bp.get("/visitors/<int:visitor_id>/traces")
@login_required
def visitor_traces(visitor_id: int):
    uid = int(g.current_user["id"])
    limit = int(_q("limit", 200) or 200)
    limit = max(1, min(limit, 500))
    res = get_adapter().list_visitor_traces(uid, int(visitor_id), limit=limit)
    return jsonify({"code": 0, "msg": "ok", "data": res})


@members_bp.post("/visitors/<int:visitor_id>/traces")
@login_required
def create_visitor_trace(visitor_id: int):
    uid = int(g.current_user["id"])
    r = _json()
    if not get_adapter().get_visitor(uid, int(visitor_id)):
        return jsonify({"code": 404, "msg": "访客不存在", "data": None}), 404
    trace_id = get_adapter().add_visitor_trace(
        uid,
        int(visitor_id),
        location=str(r.get("location", "") or ""),
        note=str(r.get("note", "") or ""),
        recorded_by=str(g.current_user.get("nickname", "") or ""),
    )
    if trace_id <= 0:
        return jsonify({"code": 500, "msg": "记录失败", "data": None}), 500
    return jsonify({"code": 0, "msg": "轨迹记录成功", "data": {"id": trace_id}})


@members_bp.post("/visitors/<int:visitor_id>/leave")
@login_required
def visitor_leave(visitor_id: int):
    uid = int(g.current_user["id"])
    r = _json()
    visitor = get_adapter().get_visitor(uid, int(visitor_id))
    if not visitor:
        return jsonify({"code": 404, "msg": "访客不存在", "data": None}), 404
    leave_time = str(r.get("leave_time", "") or "").strip()
    if not leave_time:
        from datetime import datetime
        leave_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    status = str(r.get("status", "left") or "left").strip()
    get_adapter().update_visitor(
        uid,
        int(visitor_id),
        {"leave_time": leave_time, "status": status, "verified_by": str(r.get("verified_by", "") or g.current_user.get("nickname", "") or "")},
    )
    get_adapter().add_visitor_trace(uid, int(visitor_id), location=f"{visitor.get('visit_building','')} {visitor.get('visit_floor','')} {visitor.get('visit_room_no','')}".strip(), note=f"访客离开，状态 {status}", recorded_by=str(g.current_user.get("nickname", "") or ""))
    return jsonify({"code": 0, "msg": "已标记离开", "data": {"id": visitor_id, "leave_time": leave_time}})


@members_bp.put("/visitors/<int:visitor_id>")
@login_required
def update_visitor(visitor_id: int):
    uid = int(g.current_user["id"])
    ok = get_adapter().update_visitor(uid, int(visitor_id), _json())
    if not ok:
        return jsonify({"code": 404, "msg": "访客不存在", "data": None}), 404
    return jsonify({"code": 0, "msg": "更新成功", "data": {"id": visitor_id}})

@members_bp.delete("/visitors/<int:visitor_id>")
@login_required
def delete_visitor(visitor_id: int):
    uid = int(g.current_user["id"])
    ok = get_adapter().delete_visitor(uid, int(visitor_id))
    if not ok:
        return jsonify({"code": 404, "msg": "访客不存在", "data": None}), 404
    return jsonify({"code": 0, "msg": "删除成功", "data": {"id": visitor_id}})

@members_bp.get("/visitors/stats")
@login_required
def visitor_stats():
    uid = int(g.current_user["id"])
    return jsonify({"code": 0, "msg": "ok", "data": get_adapter().visitor_stats(uid)})


@members_bp.get("/visitors/overdue")
@login_required
def visitors_overdue():
    uid = int(g.current_user["id"])
    from datetime import datetime
    res = get_adapter().list_visitors(uid, keyword="", room_no="", status="visited", start_date="", end_date="")
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    overdue = []
    for v in res.get("list", []):
        deadline = str(v.get("deadline_time") or "").strip()
        if deadline and deadline < now:
            v["overdue_minutes"] = max(1, int((datetime.now() - datetime.strptime(deadline, "%Y-%m-%d %H:%M:%S")).total_seconds() // 60))
            overdue.append(v)
    return jsonify({"code": 0, "msg": "ok", "data": {"total": len(overdue), "list": overdue}})


# ============== 物品管理 ====================

@members_bp.get("/items")
@login_required
def list_items():
    uid = int(g.current_user["id"])
    res = get_adapter().list_items(uid, keyword=_q("keyword"), direction=_q("direction"), room_no=_q("room_no"), start_date=_q("start_date"), end_date=_q("end_date"))
    return jsonify({"code": 0, "msg": "ok", "data": res})

@members_bp.post("/items")
@login_required
def create_item():
    uid = int(g.current_user["id"])
    r = _json()
    if not r.get("item_name"):
        return jsonify({"code": 400, "msg": "物品名称不能为空", "data": None}), 400
    iid = get_adapter().create_item(uid, r)
    if iid <= 0:
        return jsonify({"code": 500, "msg": "创建失败", "data": None}), 500
    return jsonify({"code": 0, "msg": "创建成功", "data": {"id": iid}})

@members_bp.delete("/items/<int:item_id>")
@login_required
def delete_item(item_id: int):
    uid = int(g.current_user["id"])
    ok = get_adapter().delete_item(uid, int(item_id))
    if not ok:
        return jsonify({"code": 404, "msg": "记录不存在", "data": None}), 404
    return jsonify({"code": 0, "msg": "删除成功", "data": {"id": item_id}})

@members_bp.get("/items/stats")
@login_required
def item_stats():
    uid = int(g.current_user["id"])
    return jsonify({"code": 0, "msg": "ok", "data": get_adapter().item_stats(uid)})
