(function () {
  var ModLan = {
    _enabled: false,
    init: function () {
      var c = document.getElementById('mod-lan-content');
      if (!c) return;
      c.innerHTML = this._buildHTML();
      this._bindEvents();
      this._loadStatus();
    },
        _buildHTML: function () {
      var h = '<div class="glass-card" style="padding:20px 24px;">';
      h += '<h3 style="margin:0 0 16px 0;font-size:16px;font-weight:700;color:#1e293b;">局域网访问控制</h3>';
      h += '<div id="lan-status-card" style="background:#fef2f2;border:1px solid #fca5a5;border-radius:12px;padding:16px 20px;display:flex;align-items:center;gap:16px;">';
      h += '<div id="lan-indicator" style="width:12px;height:12px;border-radius:50%;background:#ef4444;flex-shrink:0;"></div>';
      h += '<div style="flex:1;"><div id="lan-status-text" style="font-size:15px;font-weight:600;color:#dc2626;">局域网已关闭</div>';
      h += '<div style="font-size:12px;color:#64748b;margin-top:4px;">点击下方开关开启局域网访问</div></div></div>';
      h += '<div style="margin-top:16px;display:flex;flex-direction:column;gap:10px;">';
      h += '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#f8fafc;border-radius:8px;">';
      h += '<span style="font-size:13px;color:#64748b;">本机IP</span>';
      h += '<code style="font-size:13px;color:#3b82f6;background:#dbeafe;padding:4px 8px;border-radius:4px;" id="lan-local-ip">127.0.0.1</code></div>';
      h += '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#f8fafc;border-radius:8px;">';
      h += '<span style="font-size:13px;color:#64748b;">访问地址</span>';
      h += '<a id="lan-access-url" href="http://127.0.0.1:18923" target="_blank" style="font-size:13px;color:#3b82f6;text-decoration:none;">http://127.0.0.1:18923</a></div></div>';
      h += '<div style="margin-top:12px;padding:10px 14px;background:#fff7ed;border-radius:8px;font-size:13px;color:#c2410c;">同局域网内可访问。</div>';
      h += '<div style="margin-top:16px;display:flex;gap:8px;justify-content:flex-end;">';
      h += '<button id="lan-refresh-btn" class="btn-ghost-sm">刷新IP</button>';
      h += '<button id="lan-toggle-btn" class="btn-primary-sm">开启局域网</button></div></div>';
      return h;
    },
    _loadStatus: async function () {
      try {
        var res = await window.API.lanGetStatus();
        if (res && res.code === 0) { this._render(res.data); this._enabled = !!(res.data && res.data.enabled); }
      } catch (e) { console.warn("[lan status]", e); }
    },
    _render: function (s) {
      var card = document.getElementById("lan-status-card");
      var indicator = document.getElementById("lan-indicator");
      var statusText = document.getElementById("lan-status-text");
      var localIp = document.getElementById("lan-local-ip");
      var accessUrl = document.getElementById("lan-access-url");
      var toggleBtn = document.getElementById("lan-toggle-btn");
      if (!card) return;
      var enabled = s && s.enabled;
      if (enabled) {
        card.style.background = "#f0fdf4"; card.style.borderColor = "#86efac";
        indicator.style.background = "#22c55e";
        if (statusText) statusText.textContent = "局域网已开启";
        if (toggleBtn) { toggleBtn.textContent = "关闭局域网"; toggleBtn.style.background = "#ef4444"; }
      } else {
        card.style.background = "#fef2f2"; card.style.borderColor = "#fca5a5";
        indicator.style.background = "#ef4444";
        if (statusText) statusText.textContent = "局域网已关闭";
        if (toggleBtn) { toggleBtn.textContent = "开启局域网"; toggleBtn.style.background = "#22c55e"; }
      }
      if (localIp) localIp.textContent = s && s.local_ip ? s.local_ip : "127.0.0.1";
      if (accessUrl) { var url = s && s.access_url ? s.access_url : "http://127.0.0.1:18923"; accessUrl.textContent = url; accessUrl.href = url; }
    },
    _bindEvents: function () {
      var toggleBtn = document.getElementById("lan-toggle-btn");
      if (toggleBtn) {
        toggleBtn.addEventListener("click", async function () {
          try { var res = await window.API.lanToggle(!ModLan._enabled); ModLan._enabled = !ModLan._enabled;
            if (res && res.code === 0) ModLan._loadStatus(); }
          catch (e) { console.warn("[lan toggle]", e); }
        });
      }
      var refreshBtn = document.getElementById("lan-refresh-btn");
      if (refreshBtn) {
        refreshBtn.addEventListener("click", async function () {
          try { var res = await window.API.lanRefresh();
            if (res && res.code === 0) ModLan._render(res.data); }
          catch (e) { console.warn("[lan refresh]", e); }
        });
      }
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { ModLan.init(); });
  else ModLan.init();
  window.ModLan = ModLan;
})()