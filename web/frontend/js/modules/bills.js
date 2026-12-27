/* version: cacheBust1115b */

const TX_TYPES = ["全部", "收入", "支出"];
const TX_CATEGORIES_INCOME  = ["房租", "网费", "取暖费", "房租押金", "门禁卡押金", "违约金", "其他收入"];
const TX_CATEGORIES_EXPENSE = ["网费", "招租费", "配件", "工人费", "保洁费", "其他支出"];
const ALL_CATEGORIES = [...new Set([...TX_CATEGORIES_INCOME, ...TX_CATEGORIES_EXPENSE])];

function todayStr() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
}
function escapeHtml(s) {
  if (!s) return "";
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

window.ModBills = {
  page: 1,
  size: 20,
  items: [],
  total: 0,
  summary: null,

  async init() {
    const c = document.getElementById("mod-bills-content");
    if (!c) return;
    c.innerHTML = this._shellHtml();
    this._bindShell();
    await this.reload(1);
  },

  _shellHtml() {
    const typeOpts = TX_TYPES.map(t => `<option value="${t==="全部"?"":t}">${t}</option>`).join("");
    const catOpts = `<option value="">全部分类</option>` + ALL_CATEGORIES.map(x => `<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join("");
    return `
    <div class="mcb-shell">
      <div class="glass-card" style="padding:14px 16px;margin-bottom:14px;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <select id="b-filter-type" style="height:34px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 8px;background:#fff;">${typeOpts}</select>
          <select id="b-filter-category" style="height:34px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 8px;background:#fff;">${catOpts}</select>
          <input id="b-filter-room" placeholder="房间号" style="height:34px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 10px;min-width:100px;"/>
          <input id="b-filter-keyword" placeholder="关键词（备注/分类/房间）" style="height:34px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 10px;min-width:160px;"/>
          <input id="b-filter-date-from" type="date" style="height:34px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 8px;"/>
          <span style="color:#9ca3af;">~</span>
          <input id="b-filter-date-to" type="date" style="height:34px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 8px;"/>
          <button id="b-btn-search" class="btn-primary-sm" style="height:34px;">查询</button>
          <button id="b-btn-reset" class="btn-ghost-sm" style="height:34px;">重置</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center;">
          <button id="b-btn-add" class="btn-primary" style="height:34px;">+ 添加交易</button>
          <button id="b-btn-export" class="btn-ghost-sm" style="height:34px;">导出 CSV</button>
          <label id="b-sel-all-wrap" style="height:34px;display:flex;align-items:center;cursor:pointer;user-select:none;"><input type="checkbox" id="b-sel-all-wrap-inp" style="width:16px;height:16px;margin-right:4px;cursor:pointer;"/><span style="font-size:13px;color:#475569;">全选</span></label>
          <button id="b-btn-del-sel" class="btn-danger-outline" style="height:34px;display:none;">批量删除</button>
          <span id="b-summary-info" style="margin-left:auto;color:#64748b;font-size:13px;"></span>
        </div>
      </div>
      <div id="b-table-wrap" class="glass-card" style="padding:16px 18px;"></div>
    </div>`;
  },

  _bindShell() {
    const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    bind("b-btn-search", () => this.reload(1));
    bind("b-btn-reset", () => {
      ["b-filter-type","b-filter-category","b-filter-room","b-filter-keyword","b-filter-date-from","b-filter-date-to"].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = "";
      });
      this.reload(1);
    });
    bind("b-btn-add", () => this.openModal());
    bind("b-btn-export", () => this._exportCsv());
    bind("b-btn-del-sel", () => this.deleteSelected());
  },

  _qs() {
    const v = (id) => (document.getElementById(id) || {}).value || "";
    return {
      type: v("b-filter-type"),
      category: v("b-filter-category"),
      room_no: v("b-filter-room"),
      keyword: v("b-filter-keyword"),
      date_from: v("b-filter-date-from"),
      date_to: v("b-filter-date-to"),
    };
  },

  async reload(p) {
    if (p) this.page = p;
    const q = this._qs();
    const res = await API.txList({ ...q, page: this.page, page_size: this.size });
    const d = (res && res.data) || {};
    this.items = d.items || d.list || [];
    this.total = d.total || 0;
    this.summary = d.summary || null;
    this.render();
  },

  render() {
    const w = document.getElementById("b-table-wrap");
    if (!w) return;
    const sm = this.summary || {};
    const sumEl = document.getElementById("b-summary-info");
    if (sumEl) sumEl.textContent = `共 ${this.total} 条 | 收入 ¥${(sm.total_income||0).toFixed(2)}  支出 ¥${(sm.total_expense||0).toFixed(2)}  净 ¥${(sm.net||0).toFixed(2)}`;

    const pages = Math.max(1, Math.ceil(this.total / this.size));
    const rows = this.items.map(it => {
      const isIncome = it.type === "收入";
      const amtColor = isIncome ? "color:#16a34a;" : "color:#dc2626;";
      const sign = isIncome ? "+" : "−";
      const typeBadge = isIncome
        ? `<span style="background:#dcfce7;color:#14532d;padding:2px 8px;border-radius:6px;font-size:11px;">收入</span>`
        : `<span style="background:#fee2e2;color:#991b1b;padding:2px 8px;border-radius:6px;font-size:11px;">支出</span>`;
      return `<tr style="border-top:1px solid #f1f5f9;">
          <td style="padding:10px 12px;text-align:center;"><input type="checkbox" class="b-sel" data-id="${it.id}" style="width:16px;height:16px;cursor:pointer;"/></td>
          <td style="padding:10px 12px;font-size:13px;color:#334155;">${it.trans_date || it.date || "-"}</td>
          <td style="padding:10px 12px;">${typeBadge}</td>
          <td style="padding:10px 12px;"><span style="background:#f1f5f9;color:#475569;padding:2px 8px;border-radius:6px;font-size:12px;">${escapeHtml(it.category || "-")}</span></td>
          <td style="padding:10px 12px;font-size:13px;color:#334155;">${escapeHtml(it.room_no || it.room || "-")}</td>
          <td style="padding:10px 12px;font-size:13px;color:#64748b;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(it.description||'')}">${escapeHtml(it.description || it.note || "-")}</td>
          <td style="padding:10px 12px;text-align:right;font-weight:700;font-size:14px;${amtColor}">${sign}${Number(it.amount||0).toFixed(2)}</td>
          <td style="padding:10px 12px;text-align:right;">
            <div style="display:flex;gap:6px;justify-content:flex-end;">
              <button class="btn-ghost-sm" data-act="edit" data-id="${it.id}" title="编辑">✏️</button>
              <button class="btn-danger-outline-sm" data-act="del" data-id="${it.id}" title="删除">🗑️</button>
            </div>
          </td>
        </tr>`;
    }).join("");

    w.innerHTML = `
      <div style="border:1px solid #e5e7eb;border-radius:10px;overflow:auto;">
        <table style="width:100%;border-collapse:collapse;">
          <thead style="background:#f8fafc;">
            <tr>
              <th style="text-align:center;padding:10px 12px;width:40px;"><input type="checkbox" id="b-sel-all" style="width:16px;height:16px;cursor:pointer;"/></th>
              <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">日期</th>
              <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">类型</th>
              <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">分类</th>
              <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">房间号</th>
              <th style="text-align:left;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">备注</th>
              <th style="text-align:right;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">金额</th>
              <th style="text-align:right;padding:10px 12px;font-size:12px;color:#64748b;font-weight:600;">操作</th>
            </tr>
          </thead>
          <tbody>
            ${rows || `<tr><td colspan="8" style="padding:28px;text-align:center;color:#94a3b8;font-size:13px;">暂无交易记录</td></tr>`}
          </tbody>
        </table>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px;color:#64748b;font-size:13px;">
        <div>第 ${this.page} / ${pages} 页，共 ${this.total} 条</div>
        <div style="display:flex;gap:6px;">
          <button id="b-prev" class="btn-ghost-sm" ${this.page<=1?"disabled":""}>上一页</button>
          <button id="b-next" class="btn-ghost-sm" ${this.page>=pages?"disabled":""}>下一页</button>
        </div>
      </div>`;

    // 全选/批量删除 联动（b-sel-all 表头 + b-sel-all-wrap 工具栏，双向同步）
    const _selAllHdr = document.getElementById("b-sel-all");
    const _selAllWrap = document.getElementById("b-sel-all-wrap");
    const _selAllInp = _selAllWrap ? _selAllWrap.querySelector("input") : null;
    const _allBoxes = () => document.querySelectorAll(".b-sel");
    const _syncSelAll = () => {
      const n = _allBoxes().length ? Array.from(_allBoxes()).filter((x) => x.checked).length : 0;
      const tot = _allBoxes().length;
      if (_selAllInp) _selAllInp.checked = n === tot && tot > 0;
      if (_selAllHdr) _selAllHdr.checked = n === tot && tot > 0;
      this._updateDelBtn();
    };
    const _setAll = (checked) => { _allBoxes().forEach((cb) => { cb.checked = checked; }); _syncSelAll(); };
    if (_selAllHdr) _selAllHdr.onchange = (e) => { _setAll(e.target.checked); };
    if (_selAllInp) _selAllInp.onchange = (e) => { _setAll(e.target.checked); };
    _allBoxes().forEach((cb) => { cb.onchange = () => { _syncSelAll(); }; });
    _syncSelAll();
    w.querySelectorAll("[data-act]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-id");
        const act = btn.getAttribute("data-act");
        if (act === "edit") this.openModal(id);
        else if (act === "del") this.deleteOne(id);
      };
    });
    const prev = document.getElementById("b-prev");
    const next = document.getElementById("b-next");
    if (prev) prev.onclick = () => this.reload(this.page - 1);
    if (next) next.onclick = () => this.reload(this.page + 1);
  },

  _updateDelBtn() {
    const n = document.querySelectorAll(".b-sel:checked").length;
    const btn = document.getElementById("b-btn-del-sel");
    if (btn) {
      btn.style.display = n > 0 ? "" : "none";
      btn.textContent = n > 0 ? `批量删除 (${n})` : "批量删除";
    }
  },

  async openModal(editId) {
    const id = editId || null;
    let init = { type: "收入", category: "", amount: "", trans_date: todayStr(), room_no: "", description: "" };
    if (id) {
      const d = await API.txDetail(id);
      if (d && d.data) {
        init = {
          ...init,
          type: d.data.type || "收入",
          category: d.data.category || "",
          amount: String(d.data.amount || ""),
          trans_date: d.data.trans_date || d.data.date || todayStr(),
          room_no: d.data.room_no || d.data.room || "",
          description: d.data.description || "",
        };
      }
    }

    // 分类下拉与后端校验同源：直接取接口返回的可用分类，避免本地常量与数据库对不上
    // 与后端 /api/transactions 校验同源：by_type（数据库分类）∪ system（配置的系统分类）
    let catMap = { "收入": [...TX_CATEGORIES_INCOME], "支出": [...TX_CATEGORIES_EXPENSE] };
    try {
      const cats = await API.txCategories();
      if (cats && cats.code === 0 && cats.data) {
        const toNames = (arr) => (Array.isArray(arr) ? arr.map(c => c.name) : []);
        const byIncome = toNames(cats.data.by_type && cats.data.by_type["收入"]);
        const byExpense = toNames(cats.data.by_type && cats.data.by_type["支出"]);
        const sysAll = Array.isArray(cats.data.system) ? cats.data.system : [];
        const sysIncome = sysAll.filter(c => (c && (c.type === "income" || c.type === "收入"))).map(c => c.name);
        const sysExpense = sysAll.filter(c => (c && (c.type === "expense" || c.type === "支出"))).map(c => c.name);
        const merge = (a, b) => Array.from(new Set([...a, ...b]));
        catMap["收入"] = merge(byIncome, sysIncome.length ? sysIncome : TX_CATEGORIES_INCOME);
        catMap["支出"] = merge(byExpense, sysExpense.length ? sysExpense : TX_CATEGORIES_EXPENSE);
      }
    } catch (_) { /* 接口失败时保留本地常量兜底 */ }

    const typeOpts = ["收入","支出"].map(t => `<option value="${t}" ${init.type===t?"selected":""}>${t}</option>`).join("");
    const refCat = (typeVal) => {
      const arr = catMap[typeVal] || [];
      return `<option value="">请选择分类</option>` + arr.map(x => `<option value="${escapeHtml(x)}" ${init.category===x?"selected":""}>${escapeHtml(x)}</option>`).join("");
    };

    const modal = document.createElement("div");
    modal.className = "modal-mask";
    modal.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div class="modal-title">${id ? "编辑交易" : "添加交易"}</div>
          <button class="modal-close" data-act="close">✕</button>
        </div>
        <div class="modal-body" style="display:grid;grid-template-columns:1fr 1fr;gap:12px 16px;">
          <div>
            <label style="font-size:12px;color:#475569;font-weight:600;">交易类型 <span style="color:#dc2626;">*</span></label>
            <select id="m-type" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 10px;margin-top:4px;">
              ${typeOpts}
            </select>
          </div>
          <div>
            <label style="font-size:12px;color:#475569;font-weight:600;">分类 <span style="color:#dc2626;">*</span></label>
            <select id="m-category" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 10px;margin-top:4px;">
              ${refCat(init.type)}
            </select>
          </div>
          <div>
            <label style="font-size:12px;color:#475569;font-weight:600;">金额（元） <span style="color:#dc2626;">*</span></label>
            <input id="m-amount" type="number" step="0.01" min="0.01" value="${init.amount}" placeholder="请输入金额" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:4px;"/>
          </div>
          <div>
            <label style="font-size:12px;color:#475569;font-weight:600;">日期</label>
            <input id="m-date" type="date" value="${init.trans_date}" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 10px;margin-top:4px;"/>
          </div>
          <div>
            <label style="font-size:12px;color:#475569;font-weight:600;">房间号</label>
            <input id="m-room" value="${escapeHtml(init.room_no)}" placeholder="如 A-301" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:4px;"/>
          </div>
          <div style="grid-column:1/-1;">
            <label style="font-size:12px;color:#475569;font-weight:600;">备注 / 描述</label>
            <input id="m-desc" value="${escapeHtml(init.description)}" placeholder="最多 255 字，选填" style="width:100%;height:38px;border-radius:8px;border:1px solid #e5e7eb;padding:4px 12px;margin-top:4px;"/>
          </div>
        </div>
        <div id="m-err" style="color:#dc2626;font-size:12px;margin-top:10px;min-height:16px;"></div>
        <div class="modal-footer">
          <button class="btn-ghost" data-act="close">取消</button>
          <button class="btn-primary" data-act="save">${id ? "保存" : "确认添加"}</button>
        </div>
      </div>`;
    document.body.appendChild(modal);

    const close = () => { try { if (modal.parentNode) document.body.removeChild(modal); } catch(_){} };
    modal.querySelectorAll("[data-act=close]").forEach(x => x.onclick = close);
    modal.querySelector("#m-type").onchange = (e) => {
      modal.querySelector("#m-category").innerHTML = refCat(e.target.value);
    };
    modal.querySelector("[data-act=save]").onclick = async () => {
      const payload = {
        type: modal.querySelector("#m-type").value,
        category: modal.querySelector("#m-category").value,
        amount: parseFloat(modal.querySelector("#m-amount").value),
        trans_date: modal.querySelector("#m-date").value || todayStr(),
        room_no: modal.querySelector("#m-room").value.trim(),
        description: modal.querySelector("#m-desc").value.trim(),
      };
      const errEl = modal.querySelector("#m-err");
      if (!payload.category) { errEl.textContent = "请选择分类"; return; }
      if (!payload.amount || payload.amount <= 0) { errEl.textContent = "请输入有效金额（大于 0）"; return; }
      const res = id ? await API.txUpdate(id, payload) : await API.txCreate(payload);
      if (res && res.code === 0) { close(); this.reload(1); }
      else errEl.textContent = (res && res.msg) || "保存失败";
    };
  },

  async deleteOne(id) {
    if (!confirm("确认删除这条交易记录？（软删除，可在回收站恢复）")) return;
    const r = await API.txDelete(id);
    if (r && r.code === 0) this.reload(1);
    else alert((r && r.msg) || "删除失败");
  },

  async deleteSelected() {
    const ids = Array.from(document.querySelectorAll(".b-sel:checked")).map(x => parseInt(x.getAttribute("data-id"),10)).filter(n => !isNaN(n));
    if (!ids.length) { alert("请先勾选要删除的记录"); return; }
    if (!confirm(`确认删除选中的 ${ids.length} 条记录？`)) return;
    const r = await API.txBatchDelete(ids);
    if (r && r.code === 0) this.reload(1);
    else alert((r && r.msg) || "批量删除失败");
  },

  async _exportCsv() {
    try {
      const q = this._qs();
      await API.txExport("csv", { ...q, page: 1, page_size: 99999 });
    } catch(e) { alert("导出失败：" + (e.message||e)); }
  },

};
