/* 人员管理模块 */
window.ModMembers = {
  list: [],
  total: 0,
  selected: [],
  editTarget: null,
  relations: ["配偶", "父母", "子女", "兄弟姐妹", "祖父母", "外祖父母", "孙子女", "外孙子女", "亲戚", "朋友", "同事", "其他"],
  personTypes: [
    { value: "resident", label: "住户" },
    { value: "tenant", label: "租客" },
    { value: "staff", label: "员工" },
    { value: "other", label: "其他" },
  ],
  visitors: [],
  items: [],

  async init() {
    const c = document.getElementById("mod-members-content");
    if (!c) return;
    c.innerHTML = this.renderShell();
    this.bindEvents();
    await Promise.all([
      this.reloadList().catch(() => {}),
      this.reloadStats().catch(() => {}),
      this.reloadVisitors().catch(() => {}),
      this.reloadItems().catch(() => {}),
    ]);
    this._startPolling();
  },

  _startPolling() {
    if (this._pollTimer) return;
    this._pollTimer = setInterval(async () => {
      if (!document.getElementById("mem-visitor-wrap")) return;
      await this.reloadVisitors();
    }, 30000);
  },

  renderShell() {
    const relOptions = this.relations.map(r => `<option value="${r}">${r}</option>`).join("");
    return `
    <div class="mcb-shell">
      <div class="glass-card" style="padding:12px 16px;margin-bottom:14px;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="mem-kw" placeholder="搜索姓名/手机/邮箱" style="height:34px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 10px;min-width:180px;"/>
          <select id="mem-type" style="height:34px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 8px;">
            <option value="">全部人员类型</option>
            ${this.personTypes.map(r => `<option value="${r.value}">${r.label}</option>`).join("")}
          </select>
          <input id="mem-building" placeholder="楼栋" style="height:34px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 10px;min-width:100px;"/>
          <input id="mem-floor" placeholder="楼层" style="height:34px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 10px;min-width:80px;"/>
          <input id="mem-room" placeholder="房间号" style="height:34px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 10px;min-width:100px;"/>
          <select id="mem-sort" style="height:34px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 8px;">
            <option value="sort_order_asc">排序 自定义</option>
            <option value="name_asc">姓名 A-Z</option>
            <option value="name_desc">姓名 Z-A</option>
            <option value="created_at_desc">最近添加</option>
          </select>
          <button id="mem-btn-search" class="btn-primary-sm">查询</button>
          <button id="mem-btn-reset" class="btn-ghost-sm">重置</button>
          <div style="flex:1;"></div>
          <button id="mem-btn-add" class="btn-primary">+ 添加人员</button>
          <button id="mem-btn-import" class="btn-ghost-sm">批量导入</button>
          <button id="mem-btn-history" class="btn-ghost-sm">历史档案</button>
          <button id="mem-btn-batch-del" class="btn-danger-outline" style="display:none;">批量删除</button>
          <button id="mem-btn-refresh" class="btn-ghost-sm" title="刷新数据">🔄</button>
        </div>
      </div>

      <div id="mem-stats-bar" class="glass-card" style="padding:12px 16px;margin-bottom:14px;display:flex;gap:20px;flex-wrap:wrap;"></div>

      <div id="mem-table-wrap" class="glass-card" style="padding:16px 18px;"></div>

      <div id="mem-visitor-wrap" class="glass-card" style="padding:16px 18px;margin-top:14px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <div>
            <div style="font-size:15px;font-weight:700;color:#0f172a;">访客登记管理</div>
            <div style="font-size:12px;color:#64748b;">身份验证、来访记录、活动轨迹跟踪、限时离开提醒</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button id="vis-btn-add" class="btn-primary-sm">+ 登记访客</button>
            <button id="vis-btn-trace" class="btn-ghost-sm">记录轨迹</button>
            <button id="vis-btn-leave" class="btn-ghost-sm">标记离开</button>
            <button id="vis-btn-refresh" class="btn-ghost-sm">🔄</button>
          </div>
        </div>
        <div id="vis-overdue-wrap"></div>
        <div id="vis-table-wrap"></div>
      </div>

      <div id="mem-item-wrap" class="glass-card" style="padding:16px 18px;margin-top:14px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <div>
            <div style="font-size:15px;font-weight:700;color:#0f172a;">物品进出登记</div>
            <div style="font-size:12px;color:#64748b;">物品名称、进入和离开时间、备注信息</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button id="item-btn-add" class="btn-primary-sm">+ 登记物品</button>
            <button id="item-btn-refresh" class="btn-ghost-sm">🔄</button>
          </div>
        </div>
        <div id="item-table-wrap"></div>
      </div>
    </div>`;
  },

  bindEvents() {
    const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    bind("mem-btn-search", () => this.reloadList(1));
    bind("mem-btn-reset", () => {
      ["mem-kw","mem-type","mem-building","mem-floor","mem-room"].forEach(id2 => {
        const el = document.getElementById(id2); if (el) el.value = "";
      });
      const sort = document.getElementById("mem-sort"); if (sort) sort.value = "sort_order_asc";
      this.reloadList(1);
    });
    bind("mem-btn-add", () => this.openEditModal());
    bind("mem-btn-import", () => this.openImportModal());
    bind("mem-btn-history", () => this.openHistoryModal());
    bind("mem-btn-refresh", async () => {
      await Promise.all([
        this.reloadList(1).catch(() => {}),
        this.reloadStats().catch(() => {}),
        this.reloadVisitors().catch(() => {}),
        this.reloadItems().catch(() => {}),
      ]);
    });
    bind("mem-btn-batch-del", () => this.batchDelete());
    bind("vis-btn-add", () => this.openVisitorModal());
    bind("vis-btn-trace", () => this.openTraceModal());
    bind("vis-btn-leave", () => this.openLeaveModal());
    bind("vis-btn-refresh", async () => { try { await this.reloadVisitors(); } catch (_) {} });
    bind("item-btn-add", () => this.openItemModal());
    bind("item-btn-refresh", async () => { try { await this.reloadItems(); } catch (_) {} });
  },

  _getFilters() {
    return {
      keyword: (document.getElementById("mem-kw") || {}).value || "",
      person_type: (document.getElementById("mem-type") || {}).value || "",
      building: (document.getElementById("mem-building") || {}).value || "",
      floor: (document.getElementById("mem-floor") || {}).value || "",
      room_no: (document.getElementById("mem-room") || {}).value || "",
      sort: (document.getElementById("mem-sort") || {}).value || "sort_order_asc",
    };
  },

  async reloadList(page) {
    const filters = this._getFilters();
    const res = await API.memberList(filters);
    if (res && res.code === 0 && res.data) {
      this.list = res.data.list || [];
      this.total = res.data.total || 0;
      this.selected = [];
    } else {
      this.list = [];
      this.total = 0;
    }
    this.renderTable();
    this.updateBatchBtn();
  },

  async reloadStats() {
    const res = await API.memberStats();
    const bar = document.getElementById("mem-stats-bar");
    if (!bar) return;
    if (res && res.code === 0 && res.data) {
      const d = res.data;
      const relTags = (d.relations || []).slice(0, 6).map(r =>
        `<span style="display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:12px;background:#f1f5f9;color:#475569;font-size:12px;margin-right:6px;margin-bottom:4px;">
          ${r.name || "未知"} <span style="background:#3b82f6;color:#fff;border-radius:50%;width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;">${r.count || 0}</span>
        </span>`
      ).join("");
      bar.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-size:24px;font-weight:700;color:#3b82f6;">${d.total_members || 0}</span>
          <span style="font-size:13px;color:#64748b;">总人数</span>
        </div>
        <div style="flex:1;min-width:200px;">
          <div style="font-size:12px;color:#94a3b8;margin-bottom:6px;">关系分布</div>
          ${relTags || '<span style="color:#94a3b8;font-size:12px;">暂无人员</span>'}
        </div>`;
    } else {
      bar.innerHTML = "";
    }

  },

  renderTable() {
    const wrap = document.getElementById("mem-table-wrap");
    if (!wrap) return;
    if (!this.list.length) {
      wrap.innerHTML = `<div class="empty-state"><div class="empty-title">暂无人员记录</div><div class="empty-desc">点击右上角「添加人员」开始记录</div></div>`;
      return;
    }
    const head = `<thead style="background:#f8fafc;"><tr>
      <th style="text-align:center;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;width:40px;"><input type="checkbox" id="mem-check-all" style="cursor:pointer;width:16px;height:16px;"></th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">姓名</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">类型</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">联系/身份</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">手机</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">紧急联系人</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">楼栋/楼层/房间</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">入住/退租</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">出生日期</th>
      <th style="text-align:right;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">操作</th>
    </tr></thead>`;
    const rows = this.list.map(m => {
      const typeLabel = (this.personTypes.find(x => x.value === m.person_type) || {}).label || m.person_type_text || m.person_type || "-";
      const typeBadge = `<span style="background:#e0f2fe;color:#075985;padding:2px 8px;border-radius:6px;font-size:11px;">${escapeHtml(typeLabel)}</span>`;
      const genderTag = m.gender
        ? `<span style="margin-right:6px;font-size:11px;">${m.gender === "男" ? "♂" : m.gender === "女" ? "♀" : ""}</span>`
        : "";
      const birth = m.birth_date ? new Date(m.birth_date).toLocaleDateString("zh-CN") : "-";
      const note = m.note ? `<div style="color:#94a3b8;font-size:11px;margin-top:2px;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(m.note)}">${escapeHtml(m.note.slice(0, 20))}${m.note.length > 20 ? "..." : ""}</div>` : "";
      const contact = [m.id_card ? "证 " + m.id_card : "", m.email ? "邮 " + m.email : ""].filter(Boolean).join(" · ") || "-";
      const room = [m.building, m.floor, m.room_no].filter(Boolean).join(" / ") || "-";
      const stay = [m.check_in_date ? "入 " + m.check_in_date : "", m.check_out_date ? "退 " + m.check_out_date : ""].filter(Boolean).join(" / ") || "-";
      return `<tr style="border-top:1px solid #f1f5f9;">
        <td style="padding:10px 12px;text-align:center;"><input type="checkbox" class="mem-check" data-mid="${m.id}" style="cursor:pointer;width:16px;height:16px;"></td>
        <td style="padding:10px 12px;">
          <div style="font-size:14px;font-weight:600;color:#0f172a;">${genderTag}${escapeHtml(m.name || "")}</div>
          ${note}
        </td>
        <td style="padding:10px 12px;">${typeBadge}</td>
        <td style="padding:10px 12px;font-size:12px;color:#334155;">${escapeHtml(contact)}</td>
        <td style="padding:10px 12px;font-size:13px;color:#334155;">${escapeHtml(m.phone || "-")}</td>
        <td style="padding:10px 12px;font-size:13px;color:#334155;">${escapeHtml(m.emergency_contact || "-")}</td>
        <td style="padding:10px 12px;font-size:13px;color:#334155;">${escapeHtml(room)}</td>
        <td style="padding:10px 12px;font-size:13px;color:#64748b;">${escapeHtml(stay)}</td>
        <td style="padding:10px 12px;font-size:13px;color:#64748b;">${birth}</td>
        <td style="padding:10px 12px;text-align:right;">
          <div style="display:flex;gap:6px;justify-content:flex-end;">
            <button class="btn-ghost-sm" data-act="edit" data-mid="${m.id}" title="编辑">✏️ 编辑</button>
            <button class="btn-danger-outline-sm" data-act="del" data-mid="${m.id}" title="删除">🗑️ 删除</button>
          </div>
        </td>
      </tr>`;
    }).join("");
    wrap.innerHTML = `
      <div style="margin-bottom:10px;font-size:12px;color:#64748b;">共 <b style="color:#0f172a;">${this.total}</b> 人</div>
      <div style="border:1px solid #e5e7eb;border-radius:10px;overflow:auto;">
        <table style="width:100%;border-collapse:collapse;">${head}<tbody>${rows}</tbody></table>
      </div>`;
    wrap.querySelectorAll("[data-act]").forEach(b => {
      b.onclick = () => this.onAction(b.getAttribute("data-act"), b.getAttribute("data-mid"));
    });
    const chkAll = document.getElementById("mem-check-all");
    if (chkAll) chkAll.onchange = (e) => this.onCheckAll(e.target.checked);
  },

  onCheckAll(checked) {
    document.querySelectorAll(".mem-check").forEach(cb => { cb.checked = checked; });
    this.selected = checked
      ? Array.from(document.querySelectorAll(".mem-check:checked")).map(cb => parseInt(cb.dataset.mid, 10)).filter(n => !isNaN(n))
      : [];
    this.updateBatchBtn();
  },

  updateBatchBtn() {
    const btn = document.getElementById("mem-btn-batch-del");
    if (!btn) return;
    if (this.selected.length > 0) {
      btn.style.display = "";
      btn.textContent = `批量删除 (${this.selected.length})`;
    } else {
      btn.style.display = "none";
    }
  },

  onAction(act, mid) {
    mid = parseInt(mid, 10);
    if (act === "edit") this.openEditModal(mid);
    else if (act === "del") this.deleteOne(mid);
  },

  async deleteOne(id) {
    const ok = await this._dlgConfirm("确认删除该人员记录吗？（软删除，可恢复）", "删除人员", { confirmDanger: true });
    if (!ok) return;
    const res = await API.memberDelete(id);
    this._toast(res, "已删除");
    setTimeout(() => this.reloadList(1), 100);
  },

  async batchDelete() {
    if (this.selected.length === 0) { this._toast({ code: 400, msg: "请先选择要删除的人员" }, ""); return; }
    const ok = await this._dlgConfirm(`确认删除选中的 ${this.selected.length} 条人员记录吗？`, "批量删除", { confirmDanger: true });
    if (!ok) return;
    const res = await API.memberBatchDelete(this.selected);
    this._toast(res, `已删除 ${this.selected.length} 条`);
    this.selected = [];
    this.updateBatchBtn();
    setTimeout(() => this.reloadList(1), 100);
  },

  openEditModal(memberId) {
    const self = this;
    this.editTarget = memberId || null;
    const personTypeOpts = this.personTypes.map(r => `<option value="${r.value}">${r.label}</option>`).join("");
    const cover = document.createElement("div");
    Object.assign(cover.style, {
      position: "fixed", inset: "0", background: "rgba(15,23,42,.55)", display: "flex",
      alignItems: "center", justifyContent: "center", zIndex: "999999", padding: "16px",
    });
    const box = document.createElement("div");
    Object.assign(box.style, {
      width: "100%", maxWidth: "640px", maxHeight: "90vh", overflow: "auto",
      background: "#fff", borderRadius: "14px", padding: "22px 24px", boxShadow: "0 20px 60px rgba(0,0,0,.3)",
    });
    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
        <div style="font-size:17px;font-weight:800;color:#0f172a;">${memberId ? "✏️ 编辑人员" : "➕ 添加人员"}</div>
        <button data-dlg="x" style="border:0;background:transparent;font-size:20px;cursor:pointer;color:#64748b;">✕</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px 16px;">
        <div style="grid-column:1 / -1;">
          <label style="font-size:12px;color:#475569;font-weight:600;">姓名 <span style="color:#dc2626;">*</span></label>
          <input id="m-name" maxlength="50" placeholder="请输入姓名" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">人员类型</label>
          <select id="m-type" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 10px;margin-top:6px;">
            ${personTypeOpts}
          </select>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">性别</label>
          <select id="m-gender" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 10px;margin-top:6px;">
            <option value="">请选择</option>
            <option value="男">男</option>
            <option value="女">女</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">手机号</label>
          <input id="m-phone" type="tel" maxlength="20" placeholder="请输入手机号" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">身份证号</label>
          <input id="m-idcard" maxlength="20" placeholder="选填" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">紧急联系人</label>
          <input id="m-em-contact" maxlength="50" placeholder="选填" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">紧急联系人电话</label>
          <input id="m-em-phone" maxlength="20" placeholder="选填" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">所属楼栋</label>
          <input id="m-building" maxlength="20" placeholder="如 A 栋" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">所属楼层</label>
          <input id="m-floor" maxlength="10" placeholder="如 3" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">所属房间</label>
          <input id="m-room" maxlength="20" placeholder="如 301" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">入住时间</label>
          <input id="m-checkin" type="date" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">退租时间</label>
          <input id="m-checkout" type="date" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">职业</label>
          <input id="m-occupation" maxlength="100" placeholder="请输入职业" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/>
        </div>
        <div>
          <label style="font-size:12px;color:#475569;font-weight:600;">出生日期</label>
          <input id="m-birth" type="date" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/>
        </div>
        <div style="grid-column:1 / -1;">
          <label style="font-size:12px;color:#475569;font-weight:600;">备注</label>
          <textarea id="m-note" rows="3" maxlength="500" placeholder="可选备注信息" style="width:100%;border-radius:8px;border:1px solid #e5e7eb;padding:10px 12px;margin-top:6px;resize:vertical;line-height:1.6;"></textarea>
        </div>
      </div>
      <div id="m-err" style="color:#dc2626;font-size:12px;margin-top:12px;min-height:16px;"></div>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;">
        <button data-dlg="cancel" class="btn-ghost-sm">取消</button>
        <button data-dlg="save" class="btn-primary-sm">💾 保存</button>
      </div>`;
    cover.appendChild(box);
    document.body.appendChild(cover);
    const close = () => { try { if (cover.parentNode) document.body.removeChild(cover); } catch (_) {} };
    box.querySelector('[data-dlg="x"]').onclick = close;
    box.querySelector('[data-dlg="cancel"]').onclick = close;
    box.querySelector('[data-dlg="save"]').onclick = async () => {
      const name = (box.querySelector("#m-name").value || "").trim();
      const errEl = box.querySelector("#m-err");
      if (!name) { errEl.textContent = "姓名不能为空"; box.querySelector("#m-name").focus(); return; }
      if (name.length > 50) { errEl.textContent = "姓名不能超过50个字符"; box.querySelector("#m-name").focus(); return; }
      const payload = {
        name,
        person_type: box.querySelector("#m-type").value || "resident",
        phone: (box.querySelector("#m-phone").value || "").trim(),
        id_card: (box.querySelector("#m-idcard").value || "").trim(),
        emergency_contact: (box.querySelector("#m-em-contact").value || "").trim(),
        emergency_phone: (box.querySelector("#m-em-phone").value || "").trim(),
        building: (box.querySelector("#m-building").value || "").trim(),
        floor: (box.querySelector("#m-floor").value || "").trim(),
        room_no: (box.querySelector("#m-room").value || "").trim(),
        check_in_date: box.querySelector("#m-checkin").value || "",
        check_out_date: box.querySelector("#m-checkout").value || "",
        birth_date: box.querySelector("#m-birth").value || "",
        gender: box.querySelector("#m-gender").value || "",
        occupation: (box.querySelector("#m-occupation").value || "").trim(),
        note: (box.querySelector("#m-note").value || "").trim(),
      };
      let res;
      if (this.editTarget) {
        res = await API.memberUpdate(this.editTarget, payload);
      } else {
        res = await API.memberCreate(payload);
      }
      self._toast(res, this.editTarget ? "已更新" : "已添加");
      if (res && res.code === 0) {
        close();
        setTimeout(() => Promise.all([self.reloadList(1), self.reloadStats()]), 80);
      }
    };
    if (this.editTarget) {
      const m = this.list.find(x => x.id === this.editTarget);
      if (m) {
        box.querySelector("#m-name").value = m.name || "";
        box.querySelector("#m-type").value = m.person_type || "resident";
        box.querySelector("#m-phone").value = m.phone || "";
        box.querySelector("#m-idcard").value = m.id_card || "";
        box.querySelector("#m-em-contact").value = m.emergency_contact || "";
        box.querySelector("#m-em-phone").value = m.emergency_phone || "";
        box.querySelector("#m-building").value = m.building || "";
        box.querySelector("#m-floor").value = m.floor || "";
        box.querySelector("#m-room").value = m.room_no || "";
        box.querySelector("#m-checkin").value = m.check_in_date || "";
        box.querySelector("#m-checkout").value = m.check_out_date || "";
        box.querySelector("#m-birth").value = m.birth_date || "";
        box.querySelector("#m-gender").value = m.gender || "";
        box.querySelector("#m-occupation").value = m.occupation || "";
        box.querySelector("#m-note").value = m.note || "";
      }
    }
  },

  openImportModal() {
    const self = this;
    const cover = document.createElement("div");
    Object.assign(cover.style, { position: "fixed", inset: "0", background: "rgba(15,23,42,.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: "999999", padding: "16px" });
    const box = document.createElement("div");
    Object.assign(box.style, { width: "100%", maxWidth: "620px", maxHeight: "90vh", overflow: "auto", background: "#fff", borderRadius: "14px", padding: "22px 24px", boxShadow: "0 20px 60px rgba(0,0,0,.3)" });
    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
        <div style="font-size:17px;font-weight:800;color:#0f172a;">批量导入人员档案</div>
        <button data-dlg="x" style="border:0;background:transparent;font-size:20px;cursor:pointer;color:#64748b;">✕</button>
      </div>
      <div style="font-size:12px;color:#64748b;margin-bottom:10px;">粘贴 JSON 数组，示例：[{"name":"张三","person_type":"resident","building":"A","floor":"3","room_no":"301","phone":"13800000000"}]</div>
      <textarea id="import-text" rows="10" placeholder='[{"name":"张三","person_type":"resident","building":"A","floor":"3","room_no":"301","phone":"13800000000"}]' style="width:100%;border-radius:8px;border:1px solid #e5e7eb;padding:10px 12px;resize:vertical;line-height:1.6;"></textarea>
      <div id="import-err" style="color:#dc2626;font-size:12px;margin-top:12px;min-height:16px;"></div>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;">
        <button data-dlg="cancel" class="btn-ghost-sm">取消</button>
        <button data-dlg="save" class="btn-primary-sm">导入</button>
      </div>`;
    cover.appendChild(box);
    document.body.appendChild(cover);
    const close = () => { try { if (cover.parentNode) document.body.removeChild(cover); } catch (_) {} };
    box.querySelector('[data-dlg="x"]').onclick = close;
    box.querySelector('[data-dlg="cancel"]').onclick = close;
    box.querySelector('[data-dlg="save"]').onclick = async () => {
      const text = box.querySelector("#import-text").value.trim();
      const errEl = box.querySelector("#import-err");
      if (!text) { errEl.textContent = "请输入要导入的数据"; return; }
      let rows = [];
      try {
        rows = JSON.parse(text);
        if (!Array.isArray(rows)) rows = [rows];
      } catch (e) {
        errEl.textContent = "JSON 解析失败：" + e.message;
        return;
      }
      const res = await API.memberImport(rows);
      self._toast(res, "导入完成");
      if (res && res.code === 0) {
        close();
        setTimeout(() => Promise.all([self.reloadList(1), self.reloadStats()]), 80);
      }
    };
  },

  openHistoryModal() {
    if (!this.selected.length) { this._toast({ code: 400, msg: "请先在列表中勾选要查看的人员" }, ""); return; }
    const mid = this.selected[0];
    const cover = document.createElement("div");
    Object.assign(cover.style, { position: "fixed", inset: "0", background: "rgba(15,23,42,.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: "999999", padding: "16px" });
    const box = document.createElement("div");
    Object.assign(box.style, { width: "100%", maxWidth: "520px", maxHeight: "90vh", overflow: "auto", background: "#fff", borderRadius: "14px", padding: "22px 24px", boxShadow: "0 20px 60px rgba(0,0,0,.3)" });
    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
        <div style="font-size:17px;font-weight:800;color:#0f172a;">历史档案追溯</div>
        <button data-dlg="x" style="border:0;background:transparent;font-size:20px;cursor:pointer;color:#64748b;">✕</button>
      </div>
      <div id="hist-wrap"><div style="color:#64748b;font-size:13px;">加载中…</div></div>`;
    cover.appendChild(box);
    document.body.appendChild(cover);
    box.querySelector('[data-dlg="x"]').onclick = () => { try { document.body.removeChild(cover); } catch (_) {} };
    API.memberHistory(mid, 100).then(res => {
      const wrap = document.getElementById("hist-wrap");
      if (!wrap) return;
      if (!res || res.code !== 0) { wrap.innerHTML = `<div style="color:#dc2626;font-size:13px;">加载失败</div>`; return; }
      const list = (res.data && res.data.list) || [];
      if (!list.length) { wrap.innerHTML = `<div style="color:#94a3b8;font-size:13px;">暂无历史档案</div>`; return; }
      wrap.innerHTML = list.map(h => `
        <div style="border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px;margin-bottom:8px;">
          <div style="font-size:12px;color:#475569;font-weight:600;">${escapeHtml(h.action || "")} · ${escapeHtml(h.changed_at || "")} · ${escapeHtml(h.changed_by || "")}</div>
        </div>`).join("");
    });
  },

  async reloadVisitors() {
    const res = await API.visitorList({});
    if (res && res.code === 0 && res.data) {
      this.visitors = res.data.list || [];
    } else {
      this.visitors = [];
    }
    this.renderVisitorBlock();
  },

  renderVisitorBlock() {
    const wrap = document.getElementById("mem-visitor-wrap");
    if (!wrap) return;
    const overdueWrap = document.getElementById("vis-overdue-wrap");
    if (overdueWrap) {
      const overdue = this.visitors.filter(v => v.deadline_time && !v.leave_time && v.deadline_time < new Date().toISOString().replace("T", " ").slice(0, 19));
      if (overdue.length) {
        overdueWrap.innerHTML = `<div style="background:#fee2e2;border:1px solid #fecaca;color:#991b1b;padding:10px 12px;border-radius:10px;margin-bottom:10px;font-size:13px;">${overdue.length} 位访客已超过限时离开时间，请尽快处理：${overdue.map(v => escapeHtml(v.name || "")).join("、")}</div>`;
      } else {
        overdueWrap.innerHTML = "";
      }
    }
    const tableWrap = document.getElementById("vis-table-wrap");
    if (!tableWrap) return;
    if (!this.visitors.length) {
      tableWrap.innerHTML = `<div class="empty-state" style="padding:18px 0;"><div class="empty-title">暂无访客登记</div><div class="empty-desc">点击右上角「登记访客」开始记录</div></div>`;
      return;
    }
    const head = `<thead style="background:#f8fafc;"><tr>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">姓名</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">来访房间</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">到达时间</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">离开时间</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">状态</th>
      <th style="text-align:right;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">操作</th>
    </tr></thead>`;
    const rows = this.visitors.map(v => {
      const loc = [v.visit_building, v.visit_floor, v.visit_room_no].filter(Boolean).join(" / ") || "-";
      const statusText = v.status === "left" ? "已离开" : "在访";
      const overdue = v.deadline_time && !v.leave_time && v.deadline_time < new Date().toISOString().replace("T", " ").slice(0, 19);
      const statusBadge = overdue
        ? `<span style="background:#fee2e2;color:#991b1b;padding:2px 8px;border-radius:6px;font-size:11px;">超时未离开</span>`
        : `<span style="background:${v.status === "left" ? "#dcfce7" : "#e0f2fe"};color:${v.status === "left" ? "#14532d" : "#075985"};padding:2px 8px;border-radius:6px;font-size:11px;">${statusText}</span>`;
      return `<tr style="border-top:1px solid #f1f5f9;">
        <td style="padding:10px 12px;font-size:14px;font-weight:600;color:#0f172a;">${escapeHtml(v.name || "")}</td>
        <td style="padding:10px 12px;font-size:13px;color:#334155;">${escapeHtml(loc)}</td>
        <td style="padding:10px 12px;font-size:13px;color:#334155;">${escapeHtml(v.visit_time || "")}</td>
        <td style="padding:10px 12px;font-size:13px;color:#334155;">${escapeHtml(v.leave_time || "-")}</td>
        <td style="padding:10px 12px;">${statusBadge}</td>
        <td style="padding:10px 12px;text-align:right;">
          <div style="display:flex;gap:6px;justify-content:flex-end;">
            <button class="btn-ghost-sm" data-vis-act="trace" data-vid="${v.id}">轨迹</button>
            <button class="btn-danger-outline-sm" data-vis-act="leave" data-vid="${v.id}">标记离开</button>
          </div>
        </td>
      </tr>`;
    }).join("");
    tableWrap.innerHTML = `<div style="border:1px solid #e5e7eb;border-radius:10px;overflow:auto;"><table style="width:100%;border-collapse:collapse;">${head}<tbody>${rows}</tbody></table></div>`;
    tableWrap.querySelectorAll("[data-vis-act]").forEach(b => {
      b.onclick = () => {
        const act = b.getAttribute("data-vis-act");
        const vid = parseInt(b.getAttribute("data-vid"), 10);
        if (act === "trace") this.openTraceModal(vid);
        else if (act === "leave") this.openLeaveModal(vid);
      };
    });
  },

  openVisitorModal(visitor) {
    const self = this;
    const cover = document.createElement("div");
    Object.assign(cover.style, { position: "fixed", inset: "0", background: "rgba(15,23,42,.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: "999999", padding: "16px" });
    const box = document.createElement("div");
    Object.assign(box.style, { width: "100%", maxWidth: "560px", maxHeight: "90vh", overflow: "auto", background: "#fff", borderRadius: "14px", padding: "22px 24px", boxShadow: "0 20px 60px rgba(0,0,0,.3)" });
    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
        <div style="font-size:17px;font-weight:800;color:#0f172a;">登记访客</div>
        <button data-dlg="x" style="border:0;background:transparent;font-size:20px;cursor:pointer;color:#64748b;">✕</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px 16px;">
        <div><label style="font-size:12px;color:#475569;font-weight:600;">姓名 <span style="color:#dc2626;">*</span></label>
        <input id="v-name" maxlength="50" placeholder="访客姓名" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
        <div><label style="font-size:12px;color:#475569;font-weight:600;">身份证号</label>
        <input id="v-idcard" maxlength="20" placeholder="选填" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
        <div><label style="font-size:12px;color:#475569;font-weight:600;">联系电话</label>
        <input id="v-phone" maxlength="20" placeholder="选填" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
        <div><label style="font-size:12px;color:#475569;font-weight:600;">来访事由</label>
        <input id="v-purpose" maxlength="200" placeholder="选填" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
        <div><label style="font-size:12px;color:#475569;font-weight:600;">楼栋</label>
        <input id="v-building" maxlength="20" placeholder="如 A" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
        <div><label style="font-size:12px;color:#475569;font-weight:600;">楼层</label>
        <input id="v-floor" maxlength="10" placeholder="如 3" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
        <div><label style="font-size:12px;color:#475569;font-weight:600;">房间号</label>
        <input id="v-room" maxlength="20" placeholder="如 301" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
        <div><label style="font-size:12px;color:#475569;font-weight:600;">限时离开提醒时间</label>
        <input id="v-deadline" type="datetime-local" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
      </div>
      <div id="v-err" style="color:#dc2626;font-size:12px;margin-top:12px;min-height:16px;"></div>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;">
        <button data-dlg="cancel" class="btn-ghost-sm">取消</button>
        <button data-dlg="save" class="btn-primary-sm">保存</button>
      </div>`;
    cover.appendChild(box);
    document.body.appendChild(cover);
    const close = () => { try { if (cover.parentNode) document.body.removeChild(cover); } catch (_) {} };
    box.querySelector('[data-dlg="x"]').onclick = close;
    box.querySelector('[data-dlg="cancel"]').onclick = close;
    if (visitor) {
      box.querySelector("#v-name").value = visitor.name || "";
      box.querySelector("#v-idcard").value = visitor.id_card || "";
      box.querySelector("#v-phone").value = visitor.phone || "";
      box.querySelector("#v-purpose").value = visitor.purpose || "";
      box.querySelector("#v-building").value = visitor.visit_building || "";
      box.querySelector("#v-floor").value = visitor.visit_floor || "";
      box.querySelector("#v-room").value = visitor.visit_room_no || "";
      if (visitor.deadline_time) {
        box.querySelector("#v-deadline").value = String(visitor.deadline_time).replace(" ", "T").slice(0, 16);
      }
    }
    box.querySelector('[data-dlg="save"]').onclick = async () => {
      const name = box.querySelector("#v-name").value.trim();
      const errEl = box.querySelector("#v-err");
      if (!name) { errEl.textContent = "姓名不能为空"; box.querySelector("#v-name").focus(); return; }
      const deadlineRaw = box.querySelector("#v-deadline").value;
      const deadline = deadlineRaw ? deadlineRaw.replace("T", " ") : "";
      const payload = {
        name,
        id_card: box.querySelector("#v-idcard").value.trim(),
        phone: box.querySelector("#v-phone").value.trim(),
        purpose: box.querySelector("#v-purpose").value.trim(),
        visit_building: box.querySelector("#v-building").value.trim(),
        visit_floor: box.querySelector("#v-floor").value.trim(),
        visit_room_no: box.querySelector("#v-room").value.trim(),
        deadline_time: deadline || undefined,
        status: "visited",
      };
      const res = await API.visitorCreate(payload);
      self._toast(res, "访客登记成功");
      if (res && res.code === 0) {
        close();
        setTimeout(async () => { await self.reloadVisitors(); }, 80);
      }
    };
  },

  openTraceModal(visitorId) {
    const self = this;
    if (this._traceTimer) { clearInterval(this._traceTimer); this._traceTimer = null; }
    const target = this.visitors.find(v => v.id === visitorId) || this.visitors[0];
    const vid = target ? target.id : null;
    if (!vid) { this._toast({ code: 400, msg: "暂无访客可记录轨迹" }, ""); return; }
    const cover = document.createElement("div");
    Object.assign(cover.style, { position: "fixed", inset: "0", background: "rgba(15,23,42,.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: "999999", padding: "16px" });
    const box = document.createElement("div");
    Object.assign(box.style, { width: "100%", maxWidth: "520px", maxHeight: "90vh", overflow: "auto", background: "#fff", borderRadius: "14px", padding: "22px 24px", boxShadow: "0 20px 60px rgba(0,0,0,.3)" });
    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
        <div style="font-size:17px;font-weight:800;color:#0f172a;">访客活动轨迹</div>
        <button data-dlg="x" style="border:0;background:transparent;font-size:20px;cursor:pointer;color:#64748b;">✕</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px 16px;margin-bottom:12px;">
        <div><label style="font-size:12px;color:#475569;font-weight:600;">位置</label>
        <input id="t-loc" placeholder="如 A 栋 3 层大厅" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
        <div><label style="font-size:12px;color:#475569;font-weight:600;">备注</label>
        <input id="t-note" placeholder="选填" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
      </div>
      <button id="t-add" class="btn-primary-sm">记录轨迹</button>
      <div id="trace-wrap" style="margin-top:12px;"></div>`;
    cover.appendChild(box);
    document.body.appendChild(cover);
    const close = () => { try { if (cover.parentNode) document.body.removeChild(cover); } catch (_) {} if (this._traceTimer) { clearInterval(this._traceTimer); this._traceTimer = null; } };
    box.querySelector('[data-dlg="x"]').onclick = close;
    const loadTraces = async () => {
      const res = await API.visitorTraces(vid, 200);
      this.visitorTraces = (res && res.code === 0 && res.data && res.data.list) || [];
      const wrap = document.getElementById("trace-wrap");
      if (wrap) {
        if (!this.visitorTraces.length) wrap.innerHTML = `<div style="color:#94a3b8;font-size:13px;">暂无轨迹记录</div>`;
        else wrap.innerHTML = this.visitorTraces.map(t => `<div style="border:1px solid #e5e7eb;border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:12px;color:#475569;">${escapeHtml(t.event_time || "")} · ${escapeHtml(t.location || "")} · ${escapeHtml(t.note || "")}</div>`).join("");
      }
    };
    loadTraces();
    box.querySelector("#t-add").onclick = async () => {
      const location = box.querySelector("#t-loc").value.trim();
      const note = box.querySelector("#t-note").value.trim();
      if (!location) { this._toast({ code: 400, msg: "请输入位置" }, ""); return; }
      const res = await API.visitorAddTrace(vid, { location, note });
      self._toast(res, "轨迹记录成功");
      if (res && res.code === 0) loadTraces();
    };
    this._traceTimer = setInterval(loadTraces, 15000);
  },

  openLeaveModal(visitorId) {
    const self = this;
    const target = this.visitors.find(v => v.id === visitorId);
    if (!target) { this._toast({ code: 400, msg: "未找到访客" }, ""); return; }
    const cover = document.createElement("div");
    Object.assign(cover.style, { position: "fixed", inset: "0", background: "rgba(15,23,42,.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: "999999", padding: "16px" });
    const box = document.createElement("div");
    Object.assign(box.style, { width: "100%", maxWidth: "420px", background: "#fff", borderRadius: "12px", padding: "20px", boxShadow: "0 20px 60px rgba(0,0,0,.3)" });
    box.innerHTML = `
      <div style="font-size:16px;font-weight:700;color:#0f172a;margin-bottom:12px;">标记访客离开</div>
      <div style="font-size:14px;color:#334155;line-height:1.6;margin-bottom:16px;">访客 ${escapeHtml(target.name || "")} 将标记为已离开，并自动记录一条轨迹。</div>
      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <button id="dlg-cancel" class="btn-ghost-sm">取消</button>
        <button id="dlg-ok" class="btn-primary-sm" style="background:#dc2626;border-color:#dc2626;">确认离开</button>
      </div>`;
    cover.appendChild(box);
    document.body.appendChild(cover);
    const close = (val) => { try { if (cover.parentNode) document.body.removeChild(cover); } catch (_) {} if (val) self._leaveVisitor(target.id); };
    box.querySelector("#dlg-cancel").onclick = () => close(false);
    box.querySelector("#dlg-ok").onclick = () => close(true);
  },

  async _leaveVisitor(visitorId) {
    const res = await API.visitorLeave(visitorId, {});
    this._toast(res, "已标记离开");
    if (res && res.code === 0) setTimeout(async () => { await this.reloadVisitors(); }, 80);
  },

  async reloadItems() {
    const res = await API.itemList({});
    if (res && res.code === 0 && res.data) {
      this.items = res.data.list || [];
    } else {
      this.items = [];
    }
    this.renderItemBlock();
  },

  renderItemBlock() {
    const wrap = document.getElementById("mem-item-wrap");
    if (!wrap) return;
    const tableWrap = document.getElementById("item-table-wrap");
    if (!tableWrap) return;
    if (!this.items.length) {
      tableWrap.innerHTML = `<div class="empty-state" style="padding:18px 0;"><div class="empty-title">暂无物品进出记录</div><div class="empty-desc">点击右上角「登记物品」开始记录</div></div>`;
      return;
    }
    const head = `<thead style="background:#f8fafc;"><tr>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">物品名称</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">方向</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">进入时间</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">离开时间</th>
      <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">备注</th>
      <th style="text-align:right;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">操作</th>
    </tr></thead>`;
    const rows = this.items.map(it => {
      const dirLabel = it.direction === "in" ? "进入" : it.direction === "out" ? "离开" : "未知";
      return `<tr style="border-top:1px solid #f1f5f9;">
        <td style="padding:10px 12px;font-size:14px;font-weight:600;color:#0f172a;">${escapeHtml(it.item_name || "")}</td>
        <td style="padding:10px 12px;"><span style="background:#f1f5f9;color:#475569;padding:2px 8px;border-radius:6px;font-size:11px;">${escapeHtml(dirLabel)}</span></td>
        <td style="padding:10px 12px;font-size:13px;color:#334155;">${escapeHtml(it.visit_time || "")}</td>
        <td style="padding:10px 12px;font-size:13px;color:#334155;">${escapeHtml(it.leave_time || "-")}</td>
        <td style="padding:10px 12px;font-size:13px;color:#64748b;">${escapeHtml(it.remark || "-")}</td>
        <td style="padding:10px 12px;text-align:right;">
          <button class="btn-danger-outline-sm" data-item-del="${it.id}">删除</button>
        </td>
      </tr>`;
    }).join("");
    tableWrap.innerHTML = `<div style="border:1px solid #e5e7eb;border-radius:10px;overflow:auto;"><table style="width:100%;border-collapse:collapse;">${head}<tbody>${rows}</tbody></table></div>`;
    tableWrap.querySelectorAll("[data-item-del]").forEach(b => {
      b.onclick = async () => {
        const ok = await this._dlgConfirm("确认删除该物品记录吗？", "删除物品", { confirmDanger: true });
        if (!ok) return;
        const res = await API.itemDelete(parseInt(b.getAttribute("data-item-del"), 10));
        this._toast(res, "已删除");
        if (res && res.code === 0) setTimeout(() => this.reloadItems(), 80);
      };
    });
  },

  openItemModal() {
    const self = this;
    const cover = document.createElement("div");
    Object.assign(cover.style, { position: "fixed", inset: "0", background: "rgba(15,23,42,.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: "999999", padding: "16px" });
    const box = document.createElement("div");
    Object.assign(box.style, { width: "100%", maxWidth: "560px", maxHeight: "90vh", overflow: "auto", background: "#fff", borderRadius: "14px", padding: "22px 24px", boxShadow: "0 20px 60px rgba(0,0,0,.3)" });
    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
        <div style="font-size:17px;font-weight:800;color:#0f172a;">登记物品进出</div>
        <button data-dlg="x" style="border:0;background:transparent;font-size:20px;cursor:pointer;color:#64748b;">✕</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px 16px;">
        <div><label style="font-size:12px;color:#475569;font-weight:600;">物品名称 <span style="color:#dc2626;">*</span></label>
        <input id="i-name" maxlength="100" placeholder="物品名称" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
        <div><label style="font-size:12px;color:#475569;font-weight:600;">方向</label>
        <select id="i-dir" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 10px;margin-top:6px;">
          <option value="in">进入</option>
          <option value="out">离开</option>
        </select></div>
        <div><label style="font-size:12px;color:#475569;font-weight:600;">房间号</label>
        <input id="i-room" maxlength="20" placeholder="选填" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
        <div><label style="font-size:12px;color:#475569;font-weight:600;">备注</label>
        <input id="i-remark" maxlength="500" placeholder="选填" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:6px;"/></div>
      </div>
      <div id="i-err" style="color:#dc2626;font-size:12px;margin-top:12px;min-height:16px;"></div>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;">
        <button data-dlg="cancel" class="btn-ghost-sm">取消</button>
        <button data-dlg="save" class="btn-primary-sm">保存</button>
      </div>`;
    cover.appendChild(box);
    document.body.appendChild(cover);
    const close = () => { try { if (cover.parentNode) document.body.removeChild(cover); } catch (_) {} };
    box.querySelector('[data-dlg="x"]').onclick = close;
    box.querySelector('[data-dlg="cancel"]').onclick = close;
    box.querySelector('[data-dlg="save"]').onclick = async () => {
      const name = box.querySelector("#i-name").value.trim();
      const errEl = box.querySelector("#i-err");
      if (!name) { errEl.textContent = "物品名称不能为空"; box.querySelector("#i-name").focus(); return; }
      const payload = {
        item_name: name,
        direction: box.querySelector("#i-dir").value,
        room_no: box.querySelector("#i-room").value.trim(),
        remark: box.querySelector("#i-remark").value.trim(),
      };
      const res = await API.itemCreate(payload);
      self._toast(res, "物品登记成功");
      if (res && res.code === 0) {
        close();
        setTimeout(() => this.reloadItems(), 80);
      }
    };
  },

  async _dlgConfirm(msg, title, opts = {}) {
    return new Promise(resolve => {
      const cover = document.createElement("div");
      Object.assign(cover.style, { position: "fixed", inset: "0", background: "rgba(15,23,42,.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: "999999", padding: "16px" });
      const box = document.createElement("div");
      Object.assign(box.style, { width: "100%", maxWidth: "400px", background: "#fff", borderRadius: "12px", padding: "20px", boxShadow: "0 20px 60px rgba(0,0,0,.3)" });
      box.innerHTML = `
        <div style="font-size:16px;font-weight:700;color:#0f172a;margin-bottom:12px;">${escapeHtml(title || "确认")}</div>
        <div style="font-size:14px;color:#334155;line-height:1.6;margin-bottom:18px;white-space:pre-wrap;">${escapeHtml(msg)}</div>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button id="dlg-cancel" class="btn-ghost-sm">取消</button>
          <button id="dlg-ok" class="btn-primary-sm" ${opts.confirmDanger ? 'style="background:#dc2626;border-color:#dc2626;"' : ""}>${opts.confirmText || "确定"}</button>
        </div>`;
      cover.appendChild(box);
      document.body.appendChild(cover);
      const close = (val) => { try { if (cover.parentNode) document.body.removeChild(cover); } catch (_) {} resolve(val); };
      box.querySelector("#dlg-cancel").onclick = () => close(false);
      box.querySelector("#dlg-ok").onclick = () => close(true);
    });
  },

  _toast(res, okMsg) {
    if (!res) return;
    if (res.code === 0) {
      this._showToast("✓ " + (res.msg || okMsg || "操作成功"), "ok");
    } else {
      const msg = "✗ " + (res.msg || "操作失败");
      this._showToast(msg, "err");
      alert(msg);
    }
  },

  _showToast(msg, type) {
    const t = document.createElement("div");
    Object.assign(t.style, {
      position: "fixed", bottom: "24px", left: "50%", transform: "translateX(-50%)",
      background: type === "ok" ? "#10b981" : "#dc2626", color: "#fff",
      padding: "10px 20px", borderRadius: "8px", fontSize: "14px", fontWeight: "600",
      zIndex: "9999999", boxShadow: "0 4px 12px rgba(0,0,0,.2)",
    });
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => { try { document.body.removeChild(t); } catch (_) {} }, 2500);
  },
};
