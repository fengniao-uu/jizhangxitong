/**
 * Data recycle bin module
 * Shows soft-deleted transactions and reminders, with restore and permanent delete
 */
(function () {
  "use strict";
  if (window.ModRecycle) return;
  window.ModRecycle = true;

  const PURGE_DAYS = 60; // 2个月
  let currentPage = 1;
  let currentTab = "transactions";
  let selectedIds = new Set();

  // ========== INIT ==========
  function init() {
    render();
    bindEvents();
    loadStats();
    loadTab("transactions");
  }

  function render() {
    const container = document.getElementById("mod-recycle-content");
    if (!container) return;
    container.innerHTML = `
      <div class="bg-white rounded-xl shadow-sm p-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-bold text-slate-800">数据回收站</h2>
          <button id="recycle-purge-btn" class="px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-xs rounded-lg transition">
            清空回收站（永久删除）
          </button>
        </div>
        <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4 text-xs text-yellow-800">
          <strong>提示：</strong>软删除的数据会在回收站保留 ${PURGE_DAYS} 天（约2个月），之后将被自动永久清除，无法找回。本地存储无法无限保留，请及时恢复需要的数据。
        </div>
        <div class="flex gap-2 mb-4 border-b border-slate-200">
          <button id="tab-tx" class="recycle-tab px-4 py-2 text-sm font-medium rounded-t-lg transition border-b-2 border-transparent" data-tab="transactions">
            交易记录 <span id="tx-count" class="ml-1 bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-xs">0</span>
          </button>
          <button id="tab-rem" class="recycle-tab px-4 py-2 text-sm font-medium rounded-t-lg transition border-b-2 border-transparent" data-tab="reminders">
            提醒记录 <span id="rem-count" class="ml-1 bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-xs">0</span>
          </button>
        </div>
        <div id="recycle-table-wrap" class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="bg-slate-50 text-slate-500 text-left">
                <th class="px-3 py-2 w-8"><input type="checkbox" id="recycle-select-all" /></th>
                <th class="px-3 py-2">日期</th>
                <th class="px-3 py-2">类型</th>
                <th class="px-3 py-2">分类</th>
                <th class="px-3 py-2">金额</th>
                <th class="px-3 py-2">房间号</th>
                <th class="px-3 py-2">描述</th>
                <th class="px-3 py-2">删除时间</th>
                <th class="px-3 py-2 text-right">操作</th>
              </tr>
            </thead>
            <tbody id="recycle-tbody"></tbody>
          </table>
        </div>
        <div id="recycle-empty" class="hidden text-center py-12 text-slate-400 text-sm">
          回收站为空
        </div>
        <div id="recycle-pagination" class="flex justify-end gap-2 mt-3"></div>
      </div>
    `;
  }

  function bindEvents() {
    document.querySelectorAll(".recycle-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        currentTab = btn.dataset.tab;
        currentPage = 1;
        selectedIds.clear();
        renderTabs();
        loadTab(currentTab);
      });
    });

    document.getElementById("recycle-select-all")?.addEventListener("change", function () {
      const checked = this.checked;
      document.querySelectorAll(".recycle-row-cb").forEach(cb => {
        cb.checked = checked;
        const id = parseInt(cb.dataset.id);
        if (checked) selectedIds.add(id); else selectedIds.delete(id);
      });
    });

    document.getElementById("recycle-purge-btn")?.addEventListener("click", async () => {
      if (!confirm("确认清空回收站（永久删除）？所有软删除数据将被永久清除，无法恢复！")) return;
      try {
        const token = localStorage.getItem("account_app_token");
        const res = await fetch("/api/admin/recycle-bin/purge-old", {
          method: "POST",
          headers: { "Content-Type" : "application/json", "Authorization" : `Bearer ${token}` },
          body: JSON.stringify({ days: PURGE_DAYS }),
        });
        const data = await res.json();
        if (data.code === 0) {
          alert("回收站已清空");
          loadTab(currentTab);
          loadStats();
        } else {
          alert(data.msg || "操作失败");
        }
      } catch (e) { alert("网络错误"); }
    });
  }

  function renderTabs() {
    document.querySelectorAll(".recycle-tab").forEach(btn => {
      const isActive = btn.dataset.tab === currentTab;
      btn.className = `recycle-tab px-4 py-2 text-sm font-medium rounded-t-lg transition border-b-2 ${
        isActive
          ? "border-cblue text-cblue bg-white" : "border-transparent text-slate-500 hover:text-slate-700"
      }`;
    });
  }

  async function loadTab(tab) {
    const tbody = document.getElementById("recycle-tbody");
    const empty = document.getElementById("recycle-empty");
    const wrap = document.getElementById("recycle-table-wrap");
    if (!tbody) return;

    tbody.innerHTML = "<tr><td colspan='9' class='text-center py-8 text-slate-400'>加载中...</td></tr>";
    empty.classList.add("hidden");
    wrap.classList.remove("hidden");

    try {
      const token = localStorage.getItem("account_app_token");
      const res = await fetch(`/api/admin/recycle-bin/${tab}?page=${currentPage}&page_size=20`, {
        headers: { "Authorization" : `Bearer ${token}` },
      });
      const data = await res.json();
      const items = (data.data && data.data.items) || [];
      const total = data.data && data.data.total;

      if (items.length === 0) {
        tbody.innerHTML = "";
        empty.classList.remove("hidden");
        wrap.classList.add("hidden");
        return;
      }

      const isTx = tab === "transactions";
      tbody.innerHTML = items.map(item => {
        const amt = isTx ? item.amount : item.rent_amount;
        const type = isTx ? (item.type === "收入" ? "income" : "expense") : null;
        const color = type === "income" ? "text-emerald-600" : type === "expense" ? "text-red-600" : "text-slate-700";
        const sign = type === "income" ? "+" : type === "expense" ? "-" : "";
        const delDate = item.deleted_at
          ? new Date(item.deleted_at).toLocaleDateString("zh-CN")
          : "-";
        return `<tr class="border-b border-slate-100 hover:bg-slate-50">
          <td class="px-3 py-2"><input type="checkbox" class="recycle-row-cb" data-id="${item.id}" /></td>
          <td class="px-3 py-2 text-slate-500">${isTx ? item.trans_date : item.due_date}</td>
          <td class="px-3 py-2">${isTx ? item.type : "-"}</td>
          <td class="px-3 py-2">${item.category || "-"}</td>
          <td class="px-3 py-2 font-medium ${color}">${sign}${amt}</td>
          <td class="px-3 py-2">${item.room_no || "-"}</td>
          <td class="px-3 py-2 text-slate-500">${item.description || item.remark || "-"}</td>
          <td class="px-3 py-2 text-xs text-slate-400">${delDate}</td>
          <td class="px-3 py-2 text-right space-x-1">
            <button class="restore-btn px-2 py-1 bg-emerald-500 hover:bg-emerald-600 text-white text-xs rounded transition" data-id="${item.id}" data-tab="${tab}">恢复</button>
            <button class="del-perm-btn px-2 py-1 bg-red-500 hover:bg-red-600 text-white text-xs rounded transition" data-id="${item.id}" data-tab="${tab}">删除</button>
          </td>
        </tr>`;
      }).join("");

      // Bind row events
      tbody.querySelectorAll(".restore-btn").forEach(btn => {
        btn.addEventListener("click", async () => {
          const id = parseInt(btn.dataset.id);
          const tab = btn.dataset.tab;
          try {
            const tok = localStorage.getItem("account_app_token");
            const r = await fetch(`/api/admin/recycle-bin/${tab === "transactions" ? "transactions" : "reminders"}/${id}/restore`, {
              method: "POST",
              headers: { "Content-Type" : "application/json", "Authorization" : `Bearer ${tok}` },
            });
            const d = await r.json();
            if (d.code === 0) {
              loadTab(tab);
              loadStats();
            } else alert(d.msg || "操作失败");
          } catch (e) { alert("网络错误"); }
        });
      });

      tbody.querySelectorAll(".del-perm-btn").forEach(btn => {
        btn.addEventListener("click", async () => {
          const id = parseInt(btn.dataset.id);
          const tab = btn.dataset.tab;
          if (!confirm("确认永久删除？此操作不可恢复！")) return;
          try {
            const tok = localStorage.getItem("account_app_token");
            const r = await fetch(`/api/admin/recycle-bin/${tab === "transactions" ? "transactions" : "reminders"}/${id}`, {
              method: "DELETE",
              headers: { "Authorization" : `Bearer ${tok}` },
            });
            const d = await r.json();
            if (d.code === 0) {
              loadTab(tab);
              loadStats();
            } else alert(d.msg || "操作失败");
          } catch (e) { alert("网络错误"); }
        });
      });

      // Pagination
      renderPagination(total);
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="9" class="text-center py-8 text-red-500">加载失败: ${e.message}</td></tr>`;
    }
  }

  function renderPagination(total) {
    const wrap = document.getElementById("recycle-pagination");
    if (!wrap) return;
    const totalPages = Math.max(1, Math.ceil(total / 20));
    if (totalPages <= 1) { wrap.innerHTML = ""; return; }
    let html = "";
    if (currentPage > 1) html += `<button class="px-3 py-1 bg-slate-100 hover:bg-slate-200 rounded text-sm" data-page="${currentPage - 1}">上一页</button>`;
    html += `<span class="px-3 py-1 text-sm text-slate-500">第 ${currentPage}/${totalPages} 页</span>`;
    if (currentPage < totalPages) html += `<button class="px-3 py-1 bg-slate-100 hover:bg-slate-200 rounded text-sm" data-page="${currentPage + 1}">下一页</button>`;
    wrap.innerHTML = html;
    wrap.querySelectorAll("button").forEach(btn => {
      btn.addEventListener("click", () => {
        currentPage = parseInt(btn.dataset.page);
        loadTab(currentTab);
      });
    });
  }

  async function loadStats() {
    try {
      const tok = localStorage.getItem("account_app_token");
      const r = await fetch("/api/admin/recycle-bin/stats", {
        headers: { "Authorization" : `Bearer ${tok}` },
      });
      const d = await r.json();
      const txCount = (d.data && d.data.transaction_count) || 0;
      const remCount = (d.data && d.data.reminder_count) || 0;
      const txEl = document.getElementById("tx-count");
      const remEl = document.getElementById("rem-count");
      if (txEl) txEl.textContent = txCount;
      if (remEl) remEl.textContent = remCount;
    } catch (_) {}
  }

  window.ModRecycle = { init };
})();