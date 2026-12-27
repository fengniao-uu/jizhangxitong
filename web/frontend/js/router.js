(function () {

  const TOKEN_KEY = 'account_app_token';

  const MODULE_MAP = {

    home: '\u9996\u9875',

    bills: '\u4ea4\u6613\u8bb0\u5f55',

    reminders: '\u6536\u79df\u63d0\u9192',

    stats: '\u7edf\u8ba1\u5206\u6790',

    reports: '\u62a5\u8868\u5bfc\u51fa',

    admin: '\u7ba1\u7406\u4e2d\u5fc3',

    members: '\u4eba\u5458\u7ba1\u7406',

    lan: '\u5c40\u57df\u7f51\u63a7\u5236',

    recycle: '\u6570\u636e\u56de\u6536\u7ad9',

    ai_detect: '\u2728 AI\u68c0\u6d4b',

    remote_access: '\u8fdc\u7a0b\u8bbf\u95ee',

    settings: '\u7cfb\u7edf\u8bbe\u7f6e'

  };

  const MODULE_INIT = {

    home: () => { try { if (window.DashApp && typeof window.DashApp.init === 'function') window.DashApp.init(); } catch (e) { console.warn('[dash init]', e); } },

    bills: () => { try { if (window.ModBills) window.ModBills.init(); } catch (e) { console.warn('[bills init]', e); } },

    reminders: () => { try { if (window.ModReminders) window.ModReminders.init(); } catch (e) { console.warn('[reminders init]', e); } },

    stats: () => { try { if (window.ModStats) window.ModStats.init(); } catch (e) { console.warn('[stats init]', e); } },

    reports: () => { try { if (window.ModReports) window.ModReports.init(); } catch (e) { console.warn('[reports init]', e); } },

    admin: () => { try { if (window.ModAdmin) window.ModAdmin.init(); } catch (e) { console.warn('[admin init]', e); } },

    members: () => { try { if (window.ModMembers) window.ModMembers.init(); } catch (e) { console.warn('[members init]', e); } },

    lan: () => { try { if (window.ModLan) window.ModLan.init(); } catch (e) { console.warn('[lan init]', e); } },

    recycle: () => { try { if (window.ModRecycle) window.ModRecycle.init(); } catch (e) { console.warn('[recycle init]', e); } },

    settings: () => { try { if (window.ModSettings) window.ModSettings.init(); } catch (e) { console.warn('[settings init]', e); } },

    ai_detect: () => { try { if (window.ModAIDetect) window.ModAIDetect.init(); } catch (e) { console.warn('[ai_detect init]', e); } },

    remote_access: () => { try { if (window.ModRemoteAccess) window.ModRemoteAccess.init(); } catch (e) { console.warn('[remote_access init]', e); } }

  };

  function show(which) {

    const l = document.getElementById('screen-login');

    const d = document.getElementById('screen-dashboard');

    if (!l || !d) return;

    if (which === 'login') { l.classList.remove('hidden'); d.classList.add('hidden'); }

    else { l.classList.add('hidden'); d.classList.remove('hidden'); }

  }

  const _inited = {};

  function showModule(name) { try { if (name !== "home") { var tc = document.getElementById("home-tips-container"); if (tc) tc.innerHTML = ""; var tip = document.getElementById("home-system-tip"); if (tip) tip.remove(); var rec = document.getElementById("home-recycle-tip"); if (rec) rec.remove(); } } catch (e) {} _inited[name] = false;    if (name !== 'home') _inited['home'] = false; else _inited['home'] = false;

    try {

      Object.keys(MODULE_MAP).forEach(function (n) {

        const el = document.getElementById('module-' + n);

        if (el) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); }

      });

      const target = document.getElementById('module-' + name);

      if (target) { if (target.classList.contains('hidden')) target.classList.remove('hidden'); }

      try { const main = document.querySelector('.dashboard-main'); if (main) main.scrollTop = 0; } catch (_) {}

      // Always render tips for home module

      if (name === 'home' && window.DashApp && typeof window.DashApp.renderSystemTip === 'function') {

        try { window.DashApp.renderSystemTip(); } catch (e) { console.warn('[tips render]', e); }

      }

      const init = MODULE_INIT[name];

      if (typeof init === 'function') {

        try { init(); } catch (e) { console.warn('[module init fail]', name, e); }

      }

    } catch (e) { console.warn('[showModule]', name, e); }

  }

    function highlightActiveMenu() {
    try {
      const cur = (location.hash || "").replace(/^#\//, "");
      document.querySelectorAll(".menu-item").forEach(function (a) {
        a.classList.remove("active");
      });
      var target = document.querySelector('.menu-item[href="#/dashboard/" + cur + ""]');
      if (!target && cur === "") target = document.querySelector('.menu-item[href="#/dashboard/home"]');
      if (target) {
        target.classList.add("active");
      }
    } catch (e) {}
  }

  const TOPBAR_SUB = {
    home: '系统总览 · 快速掌握收支、房间与收租情况，常用入口：今日账单速览、收租到期提醒、系统公告与快捷跳转',
    bills: '收支流水：记录收入（房租/网费/取暖费/押金/违约金）与支出（网费/招租费/配件/工人费/保洁费）的增删改查，按类型、分类、房间号、日期区间和关键词筛选，支持批量导入导出',
    reminders: '收租计划：为每个房间设定租金金额、到期日与租约结束日，自动标记未缴/已缴/逾期，到期前提醒避免漏收；支持拍照识别账单自动建提醒',
    stats: '收支趋势与占比分析：按分类、月份对比收入支出结构，柱状图直观呈现各类收支占比，帮助掌握公寓经营全貌',
    reports: '数据报表与导入导出：交易记录与收租提醒一键生成 Excel / CSV，批量导入前自动预览核对，避免误操作，便于离线整理与数据迁移',
    admin: '管理中心：用户账号与权限管理（普通/管理员/超级管理员）、公告发布、系统运行监控与操作日志查询',
    members: '人员档案与访客登记：管理住户/租客/员工完整档案（身份证、紧急联系人、楼栋楼层房间、入住退租时间），支持批量导入与历史追溯；外来访客登记身份、事由与限时离开，跟踪活动轨迹并提醒超时未离开；物品进出登记名称、时间与备注，实现人员与物品双重管控',
    lan: '局域网访问控制：开关局域网共享，显示本机 IP 与访问地址，同一 WiFi 下手机、平板可直连本系统',
    recycle: '数据回收站：误删除的交易记录与收租提醒暂存于此，支持批量恢复或彻底清除，60 天后自动清理',
    ai_detect: 'AI 功能检测：一键检查 OCR 识别引擎、依赖包、数据库连接与 API 接口在当前环境是否可用',
    remote_access: '远程安全访问：管理外部网络访问白名单与认证方式，支持局域网内手机直连与公网远程访问开关',
    settings: '账号安全与系统参数：修改密码、登录保护、文件存储路径切换、数据备份，以及危险操作（重置数据库等）的入口'
  };

  function updateTopbar(name) {
    try {
      const t = document.getElementById('topbar-title');
      const s = document.getElementById('topbar-sub');
      if (t) t.textContent = MODULE_MAP[name] || name;
      if (s) s.textContent = TOPBAR_SUB[name] || '';
    } catch (e) {}
  }



  function route() {

    const rawHash = (location.hash || '');

    let hash = rawHash;

    if (hash.length >= 1 && hash.charAt(0) === '#') { hash = hash.slice(1); }

    const hasToken = !!localStorage.getItem(TOKEN_KEY);

    if (hash.startsWith('/dashboard')) {

      if (!hasToken) {
        var rt = localStorage.getItem(TOKEN_KEY);
        if (!rt) { location.replace('#/login'); return; }
      }

      let name = 'home';

      let needRedirect = false;

      if (hash === '/dashboard') { needRedirect = true; }

      else if (hash.length > '/dashboard/'.length && hash.slice(0, '/dashboard/'.length) === '/dashboard/') {

        const rest = hash.slice('/dashboard/'.length);

        const slashIdx = rest.indexOf('/');

        const candidate = (slashIdx !== -1) ? rest.slice(0, slashIdx) : rest;

        if (MODULE_MAP.hasOwnProperty(candidate)) { name = candidate; } else { needRedirect = true; }

      } else { needRedirect = true; }

      if (!needRedirect && name === 'admin') {

        try { let curRole = 0; try { const u = JSON.parse(localStorage.getItem('account_app_user') || 'null'); curRole = parseInt((u && u.role) || 0, 10) || 0; } catch (_) { curRole = 0; } if (curRole < 1) { needRedirect = true; } } catch (_) { needRedirect = true; }

      }

      if (needRedirect) { location.replace('#/dashboard/home'); return; }

      try { if (window.DashApp && (window.DashApp.applyRoleUI || window.DashApp.init)) window.DashApp.applyRoleUI(); } catch (_) {}

      show('dashboard');

      highlightActiveMenu();

      showModule(name);
      if (typeof updateTopbar === 'function') updateTopbar(name);

      return;

    }

    if (hash.startsWith('/login')) { if (hasToken) { location.replace('#/dashboard'); return; } show('login'); return; }

    location.replace(hasToken ? '#/dashboard' : '#/login');

  }

  window.addEventListener('hashchange', route);

  // 立即从 localStorage 预应用角色，防止首次渲染闪烁「普通用户」

  (function _preloadRole() {

    try {

      var stored = JSON.parse(localStorage.getItem('account_app_user') || 'null');

      var role = parseInt((stored && stored.role) || 0, 10) || 0;

      var sbRoleEl = document.querySelector('#sidebar .sb-user-card .text-xs');

      if (sbRoleEl) sbRoleEl.textContent = role >= 2 ? '超级VIP管理员' : (role === 1 ? '管理员' : '普通用户');

      var sbNickEl = document.querySelector('#sidebar .sb-user-card .truncate');

      if (sbNickEl) sbNickEl.textContent = (stored && (stored.nickname || stored.account_no)) || '用户昵称';

      document.querySelectorAll('[data-admin-menu]').forEach(function(el) { el.style.display = role >= 2 ? '' : 'none'; });

      document.querySelectorAll('[data-lan-menu]').forEach(function(el) { el.style.display = role >= 1 ? '' : 'none'; });

    } catch (e) {}

  })();

  window.addEventListener('DOMContentLoaded', function () { route(); setTimeout(function () { try { highlightActiveMenu(); } catch (e) {} }, 0); });

// 等待 dashboard.js 加载后再应用角色UI

(function _waitForDashApp() {

  const run = () => { try { if (window.DashApp) { if (typeof window.DashApp.applyRoleUI === 'function') window.DashApp.applyRoleUI(); if (typeof window.DashApp.init === 'function') window.DashApp.init(); } } catch (_) {} };

  if (document.readyState === 'loading') {

    document.addEventListener('DOMContentLoaded', run);

  } else { run(); }

  if (!window.DashApp || (!window.DashApp.applyRoleUI && !window.DashApp.init)) {

    let tries = 0;

    const t = setInterval(() => { tries++; if (window.DashApp && (window.DashApp.applyRoleUI || window.DashApp.init)) { clearInterval(t); run(); } else if (tries > 30) clearInterval(t); }, 200);

  }

})();

  window.Router = window.Router || {};

  window.Router.showScreen = show;

  window.Router.showModule = showModule;

  window.Router.highlightActiveMenu = highlightActiveMenu;

  window.Router.route = route;
  window.Router.updateTopbar = updateTopbar;
  window.Router.TOPBAR_SUB = TOPBAR_SUB;

  window.Router.go = (hash) => { if (!hash) hash = '#/login'; if (hash.charAt(0) !== '#') hash = '#' + hash; location.hash = hash; };

  window.Router.resetInit = (name) => { if (name) delete _inited[name]; else Object.keys(_inited).forEach((k) => delete _inited[k]); };

  window.Router.logout = () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem('userInfo'); localStorage.removeItem('account_app_user'); Object.keys(_inited).forEach((k) => delete _inited[k]); const cur = (location.hash || '').replace(/^#/, ''); show('login'); if (cur !== '/login') { location.hash = '#/login'; } };

  window.App = { gotoLogin: () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem('userInfo'); localStorage.removeItem('account_app_user'); const cur = (location.hash || '').replace(/^#/, ''); show('login'); if (cur !== '/login') { location.hash = '#/login'; } }, gotoDashboard: () => { location.hash = '#/dashboard'; } };

})();



