/* version: cacheBust1118a */


window.DashApp = {


renderSystemTip() { try { const u = (window.API && typeof window.API.user === 'function') ? (window.API.user() || {}) : {}; const role = parseInt(u.role, 10) || 0; 

  const sysBadge = document.getElementById("tip-badge-system");

  const pendingBadge = document.getElementById("tip-badge-pending");

  const adminBadge = document.getElementById("tip-badge-admin");

  const vipBadge = document.getElementById("tip-badge-vip");

  const dynAdminBtn = document.getElementById("dyn-admin-btn");

  if (sysBadge) sysBadge.style.display = "";

  if (pendingBadge) pendingBadge.style.display = (role >= 1) ? "" : "none";

  if (adminBadge) adminBadge.style.display = (role >= 1) ? "" : "none";

  if (vipBadge) vipBadge.style.display = (role >= 2) ? "" : "none";

  if (dynAdminBtn) dynAdminBtn.style.display = (role >= 1) ? "" : "none";

  const greeting = document.getElementById("welcome-greeting");

  if (greeting) {

    const name = u.nickname || u.account_no || "用户";

    const now = new Date(); const hour = now.getHours(); const period = hour < 12 ? "上午好" : (hour < 18 ? "下午好" : "晚上好");

    greeting.textContent = period + "，" + name + "";

  }

  const dateEl = document.getElementById("welcome-date");

  if (dateEl) {

    const now = new Date();

    const days = ["星期日","星期一","星期二","星期三","星期四","星期五","星期六"];

    dateEl.textContent = "今天是 " + now.getFullYear() + "年" + (now.getMonth()+1) + "月" + now.getDate() + "日 " + days[now.getDay()];

  }

  const userNav = document.querySelector("#sidebar .sb-user-card .truncate");

  const userRole = document.querySelector("#sidebar .sb-user-card .text-xs");

  if (userNav) userNav.textContent = u.nickname || u.account_no || "用户昵称";

  if (userRole) userRole.textContent = role >= 2 ? "超级VIP管理员" : (role >= 1 ? "管理员" : "普通用户");

  const avatarEl = document.querySelector("#sidebar .sb-user-card .w-10.h-10.rounded-full");

  if (avatarEl) avatarEl.textContent = (u.nickname || u.account_no || "用").charAt(0);

  const tipsC = document.getElementById("home-tips-container");

  if (tipsC) {

        const tips = [];
    tips.push('<div class="glass-card" style="padding:10px 16px;background:#fef3c7;border-left:4px solid #f59e0b;margin-bottom:8px;"><strong>⚠️ 系统提示</strong><br>本系统以后采用本地启动，数据保存在本地数据库中。请每隔一段时间查看一下数据，防止数据损坏或者丢失！</div>');
    tips.push('<div class="glass-card" style="padding:10px 16px;background:#dbeafe;border-left:4px solid #3b82f6;margin-bottom:8px;"><strong>🌐 局域网</strong><br>本系统支持同局域网访问，登录账号可在局域网控制中查看访问地址并开启服务。</div>');
    const accountNo = String(u.account_no || "");
    const isDefaultAdmin = accountNo === "100000" || accountNo === "123456";
    const isSuperAdmin = role >= 2;
    const isAdmin = role >= 1;
    if (isDefaultAdmin) {
      tips.push('<div class="glass-card warn" style="padding:10px 16px;background:#fef3c7;border-left:4px solid #f59e0b;margin-bottom:8px;"><strong>🔒 安全提示</strong><br>当前使用默认管理员账号，建议在系统设置中修改密码。</div>');
    }
    if (isSuperAdmin) {
      tips.push('<div class="glass-card" style="padding:10px 16px;background:#f3e8ff;border-left:4px solid #8b5cf6;margin-bottom:8px;"><strong>👑 超级VIP管理员权限</strong><br>您可以配置远程访问、局域网控制、AI 功能检测和全部系统设置。</div>');
    } else if (isAdmin) {
      tips.push('<div class="glass-card" style="padding:10px 16px;background:#dbeafe;border-left:4px solid #3b82f6;margin-bottom:8px;"><strong>🛡️ 管理功能提示</strong><br>您可以访问管理中心进行用户管理和 AI 功能检测。</div>');
    } else {
      tips.push('<div class="glass-card" style="padding:10px 16px;background:#dcfce7;border-left:4px solid #22c55e;margin-bottom:8px;"><strong>✅ 欢迎使用智能记账系统</strong><br>在交易记录中记录收支，在统计分析中查看财务状况。</div>');
    }tipsC.innerHTML = tips.join("");

  }

} catch (e) { console.warn("[system tip]", e); } },async init() {
    document.querySelectorAll(".glass-card.warn").forEach(function(el){el.remove();});
    if (this._rendering) return;
    this._rendering = true;
    console.log("[DashApp.init] called");

    this.setupMobileSidebar();
    this.applyRoleUI();
    this.charts = {};

    try { this.renderAnnouncementsBanner(); } catch (e) { console.warn("[ann banner]", e); }
    this.renderSystemTip();
    try { this.renderRecycleWarningBanner(); } catch (e) { console.warn("[recycle banner]", e); }

    const __hc = document.getElementById("mod-home-content");
    if (__hc) __hc.innerHTML = "";

    const r = await API.dashSummary();
    const data = r && r.data;
    if (!data || r.code !== 0) {
      const mainEl = document.querySelector(".dashboard-main");
      this._rendering = false;
      if (mainEl) mainEl.insertAdjacentHTML("beforebegin", `<div class="px-5 mb-3"><div class="glass-card warn" style="padding:10px 16px;color:#b45309;background:#fffbeb;border-left:4px solid #f59e0b;">⚠️ 仪表板数据加载失败:${(r && r.msg) || "请确认后端已启动"}</div></div>`);
      return;
    }

    this.renderHomeSkeleton();
    this.renderCards(data.cards, data.meta);
    this.renderQuick();
    this.renderAbnormal(data.reminder_summary || {});
    this.renderRecentTx(data.recent_transactions || []);
    this.renderUrgentReminders(data.urgent_reminders || [], data.reminder_summary || {});
    this.updateTopbarBadges(data.reminder_summary || {});
    this.initTopbarUI();
    this.renderFeatureGuide();

    const td = await API.statsTrend();
    if (td && td.code === 0) this._monthlyTrend = td.data;
    try {
      const t30 = new Date(); t30.setDate(t30.getDate() - 29);
      const from = t30.toISOString().slice(0, 10);
      const dl = await API.txList({ date_from: from, date_to: todayStr(), page_size: 200 });
      this._dailyItems = (dl && dl.code === 0 && dl.data && dl.data.items) ? dl.data.items : [];
    } catch (e) { this._dailyItems = []; }
    this.renderTrend();

    const dp = await API.statsPie(1);
    if (dp && dp.code === 0) this.renderExpenseDonut(dp.data);
    this._rendering = false;
  },

  initTopbarUI() {
    try {
      const u = (window.API && API.user()) || {};
      const role = parseInt(u.role, 10) || 0;
      const name = u.nickname || u.account_no || "管理员";
      const uname = document.getElementById("tb-uname");
      if (uname) uname.textContent = name;
      const av = document.getElementById("tb-avatar");
      if (av) av.textContent = String(name).charAt(0) || "U";

      const bindDD = (btn, menu) => {
        if (!btn || !menu) return;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const open = menu.classList.contains("hidden");
          document.querySelectorAll(".tb-dd-menu").forEach((m) => m.classList.add("hidden"));
          if (open) menu.classList.remove("hidden");
        });
      };
      bindDD(document.getElementById("tb-export-btn"), document.getElementById("tb-export-menu"));
      bindDD(document.getElementById("tb-user-btn"), document.getElementById("tb-user-menu"));
      document.addEventListener("click", () => { document.querySelectorAll(".tb-dd-menu").forEach((m) => m.classList.add("hidden")); }, false);

      const exportMenu = document.getElementById("tb-export-menu");
      if (exportMenu) exportMenu.querySelectorAll("a[data-act]").forEach((a) => {
        a.addEventListener("click", () => {
          const act = a.dataset.act;
          if (act === "tx") API.txExport("xlsx");
          else if (act === "rem") API.remExport("xlsx");
          a.closest(".tb-dd-menu").classList.add("hidden");
        });
      });
      const logout = document.getElementById("tb-user-logout");
      if (logout) logout.addEventListener("click", () => { if (typeof doLogout === "function") doLogout(); });
      const bell = document.getElementById("tb-bell");
      if (bell) bell.addEventListener("click", () => { location.hash = "#/dashboard/reminders"; });
      const help = document.getElementById("tb-help");
      if (help) help.addEventListener("click", () => { location.hash = "#/dashboard/settings"; });
    } catch (e) { console.warn("[topbar ui]", e); }
  },

  _destroy(chart) {
    try { if (chart && typeof chart.destroy === 'function') chart.destroy(); } catch (_) {}
  },

  _destroyCanvas(ctx) {
    try { if (ctx && ctx.parentElement) ctx.parentElement.removeChild(ctx); } catch (_) {}
  },

  _bannerStyle(level) {
    const L = String(level || "info").toLowerCase();
    const map = {
      info:    { bg: "#dbeafe", fg: "#1e40af", border: "#3b82f6", icon: "\u{1F6CE}" },
      success: { bg: "#dcfce7", fg: "#166534", border: "#22c55e", icon: "\u2705" },
      warning: { bg: "#fef3c7", fg: "#92400e", border: "#f59e0b", icon: "\u26A0\uFE0F" },
      danger:  { bg: "#fee2e2", fg: "#991b1b", border: "#ef4444", icon: "\u{1F534}" },
    };
    return map[L] || map.info;
  },

  async renderAnnouncementsBanner() {
    const wrap = document.getElementById("ann-banner-wrap");
    if (!wrap) {
      const topbar = document.querySelector(".topbar");
      const mainEl = document.querySelector(".dashboard-main");
      if (!mainEl) return;
      const node = document.createElement("div");
      node.id = "ann-banner-wrap";
      node.className = "px-5";
      node.style.marginBottom = "4px";
      if (topbar) topbar.insertAdjacentElement("afterend", node);
      else mainEl.insertBefore(node, mainEl.firstChild);
    }
    const box = document.getElementById("ann-banner-wrap");
    if (!box) return;
    const res = await API.getPublicAnnouncements(5);
    const list = (res && res.code === 0 && res.data && res.data.list) || [];
    if (!list.length) { box.innerHTML = ""; return; }
    const now = new Date();
    const cards = list.map((a, idx) => {
      const st = this._bannerStyle(a.banner_level);
      const pinned = !!a.is_pinned;
      const title = String(a.title || "").trim();
      const content = String(a.content || "").trim();
      return `<div data-ann-id="${a.id}" ${idx > 0 ? 'style="margin-top:8px;"' : ''}
        class="ann-banner-item"
        style="position:relative;background:${st.bg};color:${st.fg};border:1px solid ${st.bg};border-left:4px solid ${st.border};border-radius:10px;padding:10px 14px;box-shadow:0 1px 2px rgba(0,0,0,.04);">
        <div style="display:flex;gap:8px;align-items:flex-start;">
          <div style="flex-shrink:0;font-size:16px;line-height:1.4;">${st.icon}</div>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:700;font-size:13px;line-height:1.4;">
              ${pinned ? '<span style="background:#fef3c7;color:#92400e;padding:1px 6px;border-radius:4px;font-size:10px;margin-right:6px;display:inline-block;vertical-align:middle;">\u94A8\u4F4D</span>' : ''}
              <span style="vertical-align:middle;">${window.escapeHtml ? window.escapeHtml(title) : title}</span>
            </div>
            ${content ? `<div style="font-size:12px;opacity:.9;margin-top:4px;line-height:1.55;white-space:pre-wrap;word-break:break-word;">${window.escapeHtml ? window.escapeHtml(content) : content}</div>` : ''}
          </div>
          <button data-ann-close="${a.id}" style="border:0;background:transparent;font-size:16px;cursor:pointer;color:${st.fg};opacity:.55;padding:0 2px;line-height:1;flex-shrink:0;">\u00D7</button>
        </div>
      </div>`;
    }).join("");
    box.innerHTML = cards;
    box.querySelectorAll("[data-ann-close]").forEach((b) => {
      b.onclick = () => {
        const id = b.getAttribute("data-ann-close");
        const item = box.querySelector(`[data-ann-id="${id}"]`);
        if (item) try { item.style.display = "none"; } catch (_) {}
      };
    });
  },


  /* ---------- home layout ---------- */
  renderHomeSkeleton() {
    const hc = document.getElementById("mod-home-content");
    if (!hc) return;
    const ic = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    hc.innerHTML = `
<div class="home-grid">
  <div class="home-stats" id="home-stats"></div>

  <div class="home-row">
    <section class="dash-card home-main">
      <div class="dash-card-hd">
        <span class="dash-card-title">${ic('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>')}快捷功能入口</span>
      </div>
      <div class="quick-grid" id="home-quick-grid"></div>
    </section>
    <section class="dash-card home-side">
      <div class="dash-card-hd">
        <span class="dash-card-title">${ic('<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>')}异常房间总览</span>
        <a class="dash-card-link" href="#/dashboard/reminders">查看详情 &rsaquo;</a>
      </div>
      <div class="abn-grid" id="home-abn-grid"></div>
    </section>
  </div>

  <div class="home-row">
    <section class="dash-card home-main">
      <div class="dash-card-hd">
        <span class="dash-card-title">${ic('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6"/><path d="M9 16h6"/>')}最近交易列表</span>
        <a class="dash-card-link" href="#/dashboard/bills">查看全部 &rsaquo;</a>
      </div>
      <div class="tx-table-wrap" id="home-tx-body"></div>
    </section>
    <section class="dash-card home-side">
      <div class="dash-card-hd">
        <span class="dash-card-title">${ic('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>')}紧急收租提醒</span>
        <a class="dash-card-link" href="#/dashboard/reminders">查看全部 &rsaquo;</a>
      </div>
      <div id="home-rem-list"></div>
    </section>
  </div>

  <div class="home-row">
    <section class="dash-card home-main">
      <div class="dash-card-hd">
        <span class="dash-card-title">${ic('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>')}收支趋势图</span>
        <div class="period-tabs" id="home-trend-tabs">
          <button class="period-tab" data-range="7d" type="button">近7天</button>
          <button class="period-tab active" data-range="30d" type="button">近30天</button>
          <button class="period-tab" data-range="3m" type="button">近3个月</button>
          <button class="period-tab" data-range="1y" type="button">近1年</button>
        </div>
      </div>
      <div class="home-trend-body"><canvas id="home-trend-chart"></canvas></div>
    </section>
    <section class="dash-card home-side">
      <div class="dash-card-hd">
        <span class="dash-card-title">${ic('<circle cx="12" cy="12" r="10"/><path d="M12 2v10l7 4"/>')}本月收支概览 (按分类)</span>
      </div>
      <div class="donut-flex">
        <div class="donut-box"><canvas id="home-donut-chart"></canvas><div class="donut-center"><span>支出占比</span></div></div>
        <div class="dl-legend" id="home-donut-legend"></div>
      </div>
    </section>
  </div>
</div>`;
    // wire trend tabs
    const tabs = hc.querySelectorAll(".period-tab");
    tabs.forEach((t) => t.addEventListener("click", () => {
      tabs.forEach((x) => x.classList.remove("active"));
      t.classList.add("active");
      this._trendRange = t.dataset.range;
      this.renderTrend();
    }));
    this._trendRange = "30d";
  },

  renderCards(cards, meta) {
    const el = document.getElementById("home-stats");
    if (!el || !cards || !cards.length) return;
    const keep = ["month_income","month_expense","month_balance","total_asset"];
    const list = keep.map((k) => cards.find((c) => c.key === k)).filter(Boolean);
    const cfg = {
      month_income:  { cls:"stat-income",  sub:"本月", icon:'<path d="M12 19V5"/><path d="M5 12l7-7 7 7"/>' },
      month_expense: { cls:"stat-expense", sub:"本月", icon:'<path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/>' },
      month_balance: { cls:"stat-balance", sub:"本月", icon:'<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>' },
      total_asset:   { cls:"stat-asset",   sub:"较上月", icon:'<circle cx="12" cy="12" r="9"/><path d="M14.8 9.2a3 3 0 0 0-2.8-1.2c-1.5 0-2.5.8-2.5 1.9 0 2.4 5 1.4 5 3.8 0 1.1-1 1.9-2.5 1.9a3 3 0 0 1-2.8-1.2"/><path d="M12 6v12"/>' },
    };
    el.innerHTML = list.map((c) => {
      const p = cfg[c.key] || cfg.month_balance;
      const fmt = (v) => "¥ " + Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const tp = c.trend_pct;
      let trendHtml;
      if (tp === 0 || tp == null) trendHtml = `<span>${p.sub}</span>`;
      else {
        const up = tp >= 0;
        trendHtml = `<span>${p.sub}</span> <span class="${up ? "up" : "down"}">${up ? "↑" : "↓"} ${Math.abs(tp).toFixed(1)}%</span>`;
      }
      return `<div class="home-stat ${p.cls}">
        <div class="hs-top">
          <div class="hs-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p.icon}</svg></div>
        </div>
        <div class="hs-val">${fmt(c.amount)}</div>
        <div class="hs-sub">${trendHtml}</div>
      </div>`;
    }).join("");
  },

  renderQuick() {
    const grid = document.getElementById("home-quick-grid");
    if (!grid) return;
    const role = (window.API && API.currentRole) ? API.currentRole() : 0;
    const actions = [
      { label:"新增交易", cls:"qb-blue", route:"#/dashboard/bills", icon:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8"/><path d="M8 12h8"/>' },
      { label:"创建收租提醒", cls:"qb-amber", route:"#/dashboard/reminders", icon:'<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>' },
      { label:"添加用户", cls:"qb-green", route:"#/dashboard/members", admin:true, icon:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>' },
      { label:"批量导入", cls:"qb-purple", route:"#/dashboard/reports", icon:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>' },
      { label:"报表导出", cls:"qb-indigo", route:"#/dashboard/reports", icon:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>' },
      { label:"OCR 识票", cls:"qb-cyan", route:"#/dashboard/bills", icon:'<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>' },
    ];
    const shown = actions.filter((a) => !a.admin || role >= 1);
    grid.innerHTML = shown.map((a) => `
      <button class="quick-btn ${a.cls}" type="button" data-route="${a.route}">
        <span class="qb-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${a.icon}</svg></span>
        <span class="qb-label">${a.label}</span>
      </button>`).join("");
    grid.querySelectorAll(".quick-btn").forEach((b) => {
      b.addEventListener("click", () => { location.hash = b.dataset.route; });
    });
  },

  renderAbnormal(sm) {
    const grid = document.getElementById("home-abn-grid");
    if (!grid) return;
    const ic = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    const overdue = parseInt(sm.overdue, 10) || 0;
    const dueSoon = parseInt(sm.due_soon, 10) || 0;
    const lease = parseInt(sm.lease_end_soon, 10) || 0;
    grid.innerHTML = `
      <div class="abn-chip ac-red"><div class="ac-icon">${ic('<path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z"/><path d="M20 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/>')}</div><div class="ac-val">${overdue}</div><div class="ac-label">已逾期</div></div>
      <div class="abn-chip ac-amber"><div class="ac-icon">${ic('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z")')}</div><div class="ac-val">${dueSoon}</div><div class="ac-label">即将到期</div></div>
      <div class="abn-chip ac-gray"><div class="ac-icon">${ic('<path d="M18 8h1a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1h-5v1a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v12h5v-1a1 1 0 0 1 1-1h1"/><path d="M9 9h1"/>')}</div><div class="ac-val">${lease}</div><div class="ac-label">租期将结束</div></div>`;
  },

  renderRecentTx(items) {
    const body = document.getElementById("home-tx-body");
    if (!body) return;
    const list = (items || []).slice(0, 6);
    if (!list.length) { body.innerHTML = '<div class="tx-empty">暂无交易记录</div>'; return; }
    const rows = list.map((it) => {
      const isIn = it.type === "收入";
      const sign = isIn ? "+" : "-";
      const room = it.room_no ? (String(it.room_no) + " 室") : "";
      const desc = [room, it.description || it.note || ""].filter(Boolean).join(" ") || (isIn ? "收入" : "支出");
      const time = (it.trans_date || it.created_at || "").toString().slice(0, 16).replace("T", " ");
      return `<tr>
        <td class="tx-time">${escapeHtml(time)}</td>
        <td><span class="type-badge ${isIn ? "in" : "out"}">${escapeHtml(it.type || (isIn ? "收入" : "支出"))}</span></td>
        <td>${escapeHtml(it.category || "-")}</td>
        <td class="tx-desc">${escapeHtml(desc)}</td>
        <td class="amt ${isIn ? "in" : "out"}">${sign}${Number(it.amount || 0).toFixed(2)}</td>
      </tr>`;
    }).join("");
    body.innerHTML = `<table class="tx-table">
      <thead><tr><th>时间</th><th>类型</th><th>分类</th><th>描述</th><th>金额</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
  },

  renderUrgentReminders(reminders, sm) {
    const listEl = document.getElementById("home-rem-list");
    if (!listEl) return;
    const items = (reminders || []).slice(0, 5);
    const doorIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1h-5v1a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v12h5v-1a1 1 0 0 1 1-1h1"/><path d="M9 9h1"/></svg>';
    if (!items.length) { listEl.innerHTML = '<div class="rem-empty">暂无紧急收租提醒</div>'; this._sbBadge = 0; return; }
    const today = new Date(); today.setHours(0,0,0,0);
    const fmtD = (s) => { const d = new Date(s); return (isNaN(d) ? s : `${d.getMonth() + 1}月${d.getDate()}日`); };
    listEl.innerHTML = items.map((r) => {
      const room = r.room_no ? (String(r.room_no) + " 室") : "未指定房间";
      const amt = Number(r.rent_amount || r.amount || 0).toFixed(2);
      const tag = String(r.smart_tag || "normal");
      const due = r.due_date ? String(r.due_date) : "";
      const leaseEnd = r.lease_end_date ? String(r.lease_end_date) : "";
      let note = "暂无到期信息"; let badge = ""; let bcls = "b-soon";
      if (tag === "overdue") {
        const days = due ? Math.round((today - new Date(due)) / 86400000) : 0;
        note = "租金已逾期 " + Math.max(days, 0) + " 天"; badge = "逾期"; bcls = "b-overdue";
      } else if (tag === "due_soon") {
        const days = due ? Math.max(0, Math.round((new Date(due) - today) / 86400000)) : 0;
        note = "租金 " + days + " 天后到期" + (due ? " (" + fmtD(due) + ")" : ""); badge = "即将到期"; bcls = "b-soon";
      } else if (tag === "lease_end") {
        const days = leaseEnd ? Math.max(0, Math.round((new Date(leaseEnd) - today) / 86400000)) : 0;
        note = "租期 " + days + " 天后结束" + (leaseEnd ? " (" + fmtD(leaseEnd) + ")" : ""); badge = "租期将结束"; bcls = "b-lease";
      } else {
        note = due ? ("到期 " + fmtD(due)) : "正常"; badge = "正常"; bcls = "b-soon";
      }
      return `<div class="rem-row">
        <div class="rem-icon">${doorIcon}</div>
        <div class="rem-mid"><div class="rem-room">${escapeHtml(room)}</div><div class="rem-note">${escapeHtml(note)}</div></div>
        <div class="rem-amt">¥${amt}</div>
        <span class="rem-badge ${bcls}">${escapeHtml(badge)}</span>
      </div>`;
    }).join("");
    const abnormal = (parseInt(sm.overdue, 10) || 0) + (parseInt(sm.due_soon, 10) || 0) + (parseInt(sm.lease_end_soon, 10) || 0);
    this._sbBadge = abnormal;
  },

  updateTopbarBadges(sm) {
    const badge = document.getElementById("tb-bell-badge");
    if (!badge) return;
    const n = (parseInt(sm.overdue, 10) || 0) + (parseInt(sm.due_soon, 10) || 0) + (parseInt(sm.lease_end_soon, 10) || 0);
    badge.textContent = String(n || "");
    badge.classList.toggle("hidden", !n);
  },

  renderFeatureGuide() {
    try {
      // 顶栏左侧：操作手册按钮（index.html 里已直接渲染，这里只补绑定）
      const btn = document.getElementById("tb-manual-btn");
      if (!btn) return;

      // 功能简介浮层（懒创建，首次点击按钮时生成）
      const items = [
        ["首页", "系统总览：快速掌握收支、房间与收租情况，常用入口：今日账单速览、收租到期提醒、系统公告与快捷跳转"],
        ["交易记录", "收支流水：记录收入（房租/网费/取暖费/押金/违约金）与支出（网费/招租费/配件/工人费/保洁费）的增删改查，按类型、分类、房间号、日期区间和关键词筛选，支持批量导入导出"],
        ["收租提醒", "收租计划：为每个房间设定租金金额、到期日与租约结束日，自动标记未缴/已缴/逾期，到期前提醒避免漏收；支持拍照识别账单自动建提醒"],
        ["统计分析", "收支趋势与占比分析：按分类、月份对比收入支出结构，柱状图直观呈现各类收支占比，帮助掌握公寓经营全貌"],
        ["报表导出", "数据报表与导入导出：交易记录与收租提醒一键生成 Excel / CSV，批量导入前自动预览核对，避免误操作，便于离线整理与数据迁移"],
        ["管理中心", "用户账号与权限管理（普通/管理员/超级管理员）、公告发布、系统运行监控与操作日志查询"],
        ["人员管理", "人员档案与访客登记：管理住户/租客/员工完整档案，支持批量导入与历史追溯；外来访客登记身份、事由与限时离开，跟踪活动轨迹；物品进出登记名称、时间与备注"],
        ["局域网控制", "开关局域网共享，显示本机 IP 与访问地址，同一 WiFi 下手机、平板可直连本系统"],
        ["数据回收站", "误删除的交易记录与收租提醒暂存 60 天，支持批量恢复或彻底清除"],
        ["AI 检测", "一键检查 OCR 识别引擎、依赖包、数据库连接与 API 接口在当前环境是否可用"],
        ["远程访问", "管理外部网络访问白名单与认证方式，支持局域网内手机直连与公网远程访问开关"],
        ["系统设置", "修改密码、登录保护、文件存储路径切换、数据备份，以及危险操作（重置数据库等）的入口"],
      ];

      const ensureOverlay = () => {
        let overlay = document.getElementById("feature-manual-overlay");
        if (overlay) return overlay;
        overlay = document.createElement("div");
        overlay.id = "feature-manual-overlay";
        overlay.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,0.45);z-index:1000;display:flex;align-items:center;justify-content:center;padding:20px;";
        const panel = document.createElement("div");
        panel.style.cssText = "background:#ffffff;border-radius:14px;max-width:640px;width:100%;max-height:82vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,0.35);border:1px solid rgba(255,255,255,0.8);";
        const head = document.createElement("div");
        head.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #eef2f7;";
        head.innerHTML = '<span style="font-size:15px;font-weight:700;color:#1e3a5f;">功能简介 · 操作手册</span>';
        const closeBtn = document.createElement("button");
        closeBtn.textContent = "✕";
        closeBtn.style.cssText = "background:none;border:0;font-size:22px;cursor:pointer;color:#94a3b8;padding:0 4px;";
        head.appendChild(closeBtn);
        panel.appendChild(head);
        const body = document.createElement("div");
        body.style.cssText = "padding:14px 18px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px;";
        body.innerHTML = items.map(function (it) {
          return '<div style="background:#f5f6ff;border:1px solid #e0e7ff;border-radius:8px;padding:10px 12px;">' +
            '<div style="font-size:13px;font-weight:700;color:#1e3a5f;margin-bottom:4px;">' + it[0] + '</div>' +
            '<div style="font-size:12px;color:#475569;line-height:1.5;">' + it[1] + '</div>' +
          '</div>';
        }).join("");
        panel.appendChild(body);
        overlay.appendChild(panel);
        document.body.appendChild(overlay);
        overlay.addEventListener("click", (e) => { if (e.target === overlay) hideManual(); });
        closeBtn.addEventListener("click", hideManual);
        return overlay;
      };

      const hideManual = () => {
        const o = document.getElementById("feature-manual-overlay");
        if (o) o.style.display = "none";
      };

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const overlay = ensureOverlay();
        const visible = overlay.style.display !== "none";
        overlay.style.display = visible ? "none" : "flex";
      });
    } catch (e) { console.warn("[feature-guide]", e); }
  },

  /* ---------- trend ---------- */
  _buildDailySeries(days) {
    // fill gaps with 0
    const map = {};
    (this._dailyItems || []).forEach((it) => {
      const d = String(it.trans_date || "").slice(0, 10);
      if (!d) return;
      if (!map[d]) map[d] = { income: 0, expense: 0 };
      const v = Number(it.amount || 0);
      if (it.type === "收入") map[d].income += v;
      else map[d].expense += v;
    });
    const labels = [], income = [], expense = [], balance = [];
    let cum = 0;
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const cell = map[key] || { income: 0, expense: 0 };
      labels.push((d.getMonth() + 1) + "-" + String(d.getDate()).padStart(2, "0"));
      income.push(Math.round(cell.income * 100) / 100);
      expense.push(Math.round(cell.expense * 100) / 100);
      cum += cell.income - cell.expense;
      balance.push(Math.round(cum * 100) / 100);
    }
    return { labels, income, expense, balance };
  },

  renderTrend() {
    if (!window.Chart) return;
    const canvas = document.getElementById("home-trend-chart");
    if (!canvas) return;
    const range = this._trendRange || "30d";
    let labels = [], income = [], expense = [], balance = [];
    const m = this._monthlyTrend;
    if ((range === "3m" || range === "1y") && m && Array.isArray(m.months)) {
      const n = range === "3m" ? 3 : m.months.length;
      const start = m.months.length - n;
      labels = m.months.slice(start).map((s) => String(s).slice(5) + "月");
      income = m.income.slice(start);
      expense = m.expense.slice(start);
      balance = m.balance.slice(start);
    } else {
      const days = range === "7d" ? 7 : 30;
      const d = this._buildDailySeries(days);
      labels = d.labels; income = d.income; expense = d.expense; balance = d.balance;
    }
    this._destroy(this.charts.trend);
    const ctx = canvas.getContext("2d");
    this.charts.trend = new Chart(ctx, {
      data: {
        labels,
        datasets: [
          { type:"bar", label:"收入", data:income, backgroundColor:"rgba(34,197,94,.75)", borderRadius:3, barPercentage:.7 },
          { type:"bar", label:"支出", data:expense, backgroundColor:"rgba(248,113,113,.75)", borderRadius:3, barPercentage:.7 },
          { type:"line", label:"结余", data:balance, borderColor:"#3b82f6", backgroundColor:"transparent", tension:.35, fill:false, pointRadius:2.5, pointBackgroundColor:"#3b82f6", borderWidth:2, pointHoverRadius:4 },
        ],
      },
      options: {
        responsive:true, maintainAspectRatio:false,
        interaction:{ mode:"index", intersect:false },
        plugins:{ legend:{ position:"top", labels:{ boxWidth:12, padding:14, font:{ size:12 } } } },
        scales:{ x:{ grid:{ display:false }, ticks:{ color:"#6b7280", font:{ size:11 } } },
                 y:{ beginAtZero:true, grid:{ color:"rgba(148,163,184,.18)" }, ticks:{ color:"#6b7280", font:{ size:11 } } } },
      },
    });
  },

  async renderExpenseDonut(data) {
    if (!window.Chart) return;
    const canvas = document.getElementById("home-donut-chart");
    if (!canvas) return;
    const legend = document.getElementById("home-donut-legend");
    const exp = (data && data.expense) || {};
    const items = (exp.items || []).slice(0, 5);
    const total = Number(exp.total || 0);
    if (!items.length) {
      if (legend) legend.innerHTML = '<div class="dl-empty">本月暂无支出数据</div>';
      this._destroy(this.charts.donut);
      return;
    }
    const colors = ["#3b82f6","#22c55e","#f59e0b","#8b5cf6","#cbd5e1","#f472b6"];
    this._destroy(this.charts.donut);
    this.charts.donut = new Chart(canvas.getContext("2d"), {
      type:"doughnut",
      data:{ labels: items.map((c) => c.name), datasets:[{ data: items.map((c) => c.value), backgroundColor: colors.slice(0, items.length), borderWidth:2, borderColor:"#fff" }] },
      options:{ responsive:true, maintainAspectRatio:false, cutout:"62%", plugins:{ legend:{ display:false }, tooltip:{ callbacks:{ label: (ctx) => { const t = ctx.dataset.data.reduce((a,b)=>a+b,0); const p = t>0?Math.round(ctx.parsed/t*100):0; return ctx.label + ": " + Number(ctx.parsed).toLocaleString() + " (" + p + "%)"; } } } } },
    });
    if (legend) {
      legend.innerHTML = items.map((c, i) => {
        const pct = total > 0 ? Math.round((Number(c.value || 0) / total * 1000) ) / 10 : 0;
        return `<div class="dl-row"><span class="dl-dot" style="background:${colors[i % colors.length]}"></span><span class="dl-name">${escapeHtml(c.name || "未分类")}</span><span class="dl-pct">${pct.toFixed(1)}%</span><span class="dl-amt">¥${Number(c.value || 0).toFixed(2)}</span></div>`;
      }).join("");
    }
  },







  setupMobileSidebar() {


    const btn = document.getElementById("mobile-menu-btn");


    const sb = document.getElementById("sidebar");


    const mask = document.getElementById("mobile-menu-mask");


    if (!btn || !sb || !mask) return;


    if (btn.__mobileSidebarBound) return;


    btn.__mobileSidebarBound = true;


    const isMobile = () => window.matchMedia("(max-width: 768px)").matches;


    const open = () => {


      if (!isMobile()) return;


      sb.classList.add("mobile-open");


      mask.classList.remove("hidden");


      mask.style.pointerEvents = "auto";


      requestAnimationFrame(() => mask.classList.add("show"));


    };


    const close = () => {


      sb.classList.remove("mobile-open");


      mask.classList.remove("show");


      mask.style.pointerEvents = "none"; /* 立即停止拦截,不等 220ms 过渡 */


      setTimeout(() => mask.classList.add("hidden"), 220);


    };


    btn.addEventListener("click", (e) => {


      e.preventDefault();


      e.stopPropagation();


      sb.classList.contains("mobile-open") ? close() : open();


    });


    mask.addEventListener("click", close);


    sb.querySelectorAll("a.menu-item, a[href^='#/dashboard']").forEach((a) => {


      a.addEventListener("click", () => {


        if (isMobile()) setTimeout(close, 80);


      });


    });


    const logoutBtn = sb.querySelector("button[onclick*='logout']");


    if (logoutBtn) logoutBtn.addEventListener("click", () => { if (isMobile()) close(); });


    const mq = window.matchMedia("(max-width: 768px)");


    const onChange = (e) => {


      if (!e.matches) {


        sb.classList.remove("mobile-open");


        mask.classList.remove("show");


        mask.classList.add("hidden");


      }


    };


    try { mq.addEventListener("change", onChange); } catch (_) { try { mq.addListener(onChange); } catch (_) {} }





  },


  applyRoleUI() {


    try {







      // Try API.user first, then localStorage directly


      let u = {};


      if (window.API && typeof window.API.user === "function") {


        u = window.API.user() || {};


      }


      if (!u.role) {


        try {


          const stored = JSON.parse(localStorage.getItem("account_app_user") || "{}");


          if (stored && stored.role) u = stored;


        } catch (_) {}


      }


      const role = parseInt(u.role, 10) || 0;


      const adminMenus = document.querySelectorAll("[data-admin-menu]");


      adminMenus.forEach((el) => { el.style.display = role >= 2 ? "" : "none"; });


      const lanMenus = document.querySelectorAll("[data-lan-menu]");


      lanMenus.forEach((el) => { el.style.display = role >= 1 ? "" : "none"; });


      const allMenus = document.querySelectorAll("[data-all-menu]");


      allMenus.forEach((el) => { el.style.display = ""; });


      const sbUserCard = document.querySelector("#sidebar .sb-user-card");


      if (sbUserCard && !sbUserCard.querySelector(".flex-1")) {
        sbUserCard.innerHTML='<div class="w-10 h-10 rounded-full flex items-center justify-center shrink-0">U</div><div class="flex-1 min-w-0"><div class="truncate text-sm font-medium"></div><div class="text-xs text-white/50"></div></div>';
      }


      if (sbUserCard) {


        const sbNickEl = sbUserCard.querySelector(".flex-1 > div.truncate");


        const sbRoleEl = sbUserCard.querySelector(".flex-1 > div.text-xs");


        const sbAvatarEl = sbUserCard.querySelector(".w-10.h-10.rounded-full");


        const nickText = (u && (u.nickname || u.account_no)) || "用户";


        if (sbNickEl) sbNickEl.textContent = nickText;


        if (sbRoleEl) {


          sbRoleEl.textContent = role >= 2 ? "超级VIP管理员" : (role === 1 ? "管理员" : "普通用户");


          sbRoleEl.style.color = role >= 2 ? "#fbbf24" : "";


        }


        if (sbAvatarEl) {


          const firstChar = (u && u.nickname) ? u.nickname.charAt(0) : ((u && u.account_no) ? u.account_no.charAt(0) : "用");


          sbAvatarEl.textContent = firstChar;


          if (role >= 2) {


            sbAvatarEl.style.background = "linear-gradient(135deg,#f59e0b,#fbbf24)";


            sbAvatarEl.style.color = "#78350f";


          } else {


            sbAvatarEl.style.background = "";


            sbAvatarEl.style.color = "";


          }


        }


      }


    } catch (e) { console.warn("[applyRoleUI]", e); }


  },


  renderRecycleWarningBanner() {


    try {


      const mainEl = document.querySelector(".dashboard-main");


      if (!mainEl) return;


      // Remove ALL recycle tip elements (prevent duplicates from concurrent async calls)
      document.querySelectorAll("[id=\x22home-recycle-tip\x22]").forEach(el => el.remove());
      let tipDiv = document.getElementById("home-recycle-tip");


      if (tipDiv) tipDiv.remove();


      const uid = (window.API && typeof window.API.currentUserId === "function") ? window.API.currentUserId() : 0;


      if (!uid) return;


      API.recycleInfo().then((r) => {


        if (r && r.code === 0 && r.data) {


          const d = r.data;


          const totalDel = (d.transaction_count || 0) + (d.reminder_count || 0);


          if (totalDel <= 0) return;


          const html = "<div class=\"glass-card\" style=\"padding:10px 16px;background:#fef2f2;border-left:4px solid #ef4444;margin-bottom:12px;\"><strong>回收站提示</strong><br>您的回收站中有 " + (d.transaction_count || 0) + " 条交易记录和 " + (d.reminder_count || 0) + " 条提醒。数据将在 " + (d.purge_days || 60) + " 天后自动永久清除。如需恢复,请前往数据回收站操作。</div>";


          tipDiv = document.createElement("div");


          tipDiv.id = "home-recycle-tip";


          tipDiv.className = "px-5 pt-0";


          tipDiv.innerHTML = html;


          const tipsC = document.getElementById("home-tips-container"); if (tipsC) { tipsC.appendChild(tipDiv); } else { const hm = document.getElementById("module-home"); if (hm) { hm.insertBefore(tipDiv, hm.firstChild); } else { mainEl.prepend(tipDiv); } }


        }


      }).catch((e) => { console.warn("[recycle banner]", e); });


    } catch (e) { console.warn("[recycle banner]", e); }


  },


};





/* 移动端侧边栏抽屉绑定:DOM 就绪即执行,不依赖登录/路由切换 */


(function _bindMobileDrawerEarly() {


  const run = () => { try { if (window.DashApp && typeof window.DashApp.setupMobileSidebar === "function") window.DashApp.setupMobileSidebar(); } catch (_) {} };





  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);


  else run();


  if (!window.DashApp || !window.DashApp.setupMobileSidebar) {


    let tries = 0;


    const t = setInterval(() => {


      tries++;


      if (window.DashApp && typeof window.DashApp.setupMobileSidebar === "function") {


        clearInterval(t);


        run();


      } else if (tries > 30) clearInterval(t);


    }, 200);


  }


})();





/* 移动端横滑表格手势守卫:


 * 外层纵向容器是 touch-action: pan-y,用户在表格上手指斜滑时 90% 会被外层抢走纵向滚动；


 * 这里用 body 事件委托(表格是动态 DOM,每次 reload 会替换),touchmove 前 2 帧里


 * 一旦判定 |dx| > |dy| * 1.3 就 preventDefault 抢占,让 Chromium 判给横滑容器的原生滚动,


 * 不手写 scrollLeft(避免破坏惯性),只做手势抢占。 */


(function _bindHScrollGuard() {


  const run = () => {


    const isMobile = () => window.matchMedia && window.matchMedia("(max-width: 768px)").matches;


    const SELECTOR = ".data-table-wrap, .r-import-table-wrap, .table-wrap";


    let startX = 0, startY = 0, scrollEl = null, locked = null;


    const findScrollEl = (target) => target && target.closest ? target.closest(SELECTOR) : null;


    document.addEventListener("touchstart", (e) => {


      if (!isMobile() || !e.touches || e.touches.length !== 1) return;


      startX = e.touches[0].clientX;


      startY = e.touches[0].clientY;


      scrollEl = findScrollEl(e.target);


      locked = null;


    }, { passive: true });


    document.addEventListener("touchmove", (e) => {


      if (!isMobile() || !e.touches || e.touches.length !== 1 || !scrollEl) return;


      const dx = e.touches[0].clientX - startX;


      const dy = e.touches[0].clientY - startY;


      if (locked === null) {


        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;


        locked = Math.abs(dx) > Math.abs(dy) * 1.3 ? "h" : "v";


      }


      if (locked === "h") {


        try { e.preventDefault(); } catch (_) {}


      }


    }, { passive: false });


    document.addEventListener("touchend", () => { scrollEl = null; locked = null; }, { passive: true });


  };


  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);


  else run();


})();
