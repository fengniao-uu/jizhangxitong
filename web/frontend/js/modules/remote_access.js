(function () {
  window.ModRemoteAccess = {
    _enabled: false,
    _publicUrl: "",
    _pollTimer: null,
    
    init: function () {
      var c = document.getElementById("mod-remote_access-content");
      if (!c) return;
      c.innerHTML = this._buildHTML();
      this._loadStatus();
      this._bindEvents();
    },
    
    _buildHTML: function () {
      var h = "";
      h += "<div class=\"mcb-shell\">";
      
      // 标题卡片
      h += "<div class=\"glass-card\" style=\"padding:20px;margin-bottom:16px;\">";
      h += "<div style=\"display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;\">";
      h += "<div>";
      h += "<h2 style=\"margin:0;font-size:20px;color:#1e293b;\">🌐 远程访问控制</h2>";
      h += "<p style=\"margin:8px 0 0;color:#64748b;font-size:13px;\">开启后，手机可在任何地方通过公网地址访问系统</p>";
      h += "</div>";
      h += "<div id=\"remote-status-badge\" style=\"padding:6px 16px;border-radius:20px;font-size:13px;font-weight:600;background:#fef2f2;color:#dc2626;\">已关闭</div>";
      h += "</div></div>";
      
      // 状态卡片
      h += "<div class=\"glass-card\" style=\"padding:20px;margin-bottom:16px;\">";
      h += "<div style=\"font-size:15px;font-weight:600;color:#1e293b;margin-bottom:16px;\">📊 访问状态</div>";
      h += "<div style=\"display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;\">";
      h += "<div style=\"padding:12px 16px;background:#f8fafc;border-radius:8px;\">";
      h += "<div style=\"font-size:12px;color:#94a3b8;margin-bottom:4px;\">本机局域网IP</div>";
      h += "<div id=\"remote-local-ip\" style=\"font-size:16px;font-weight:600;color:#3b82f6;font-family:monospace;\">127.0.0.1</div>";
      h += "</div>";
      h += "<div style=\"padding:12px 16px;background:#f8fafc;border-radius:8px;\">";
      h += "<div style=\"font-size:12px;color:#94a3b8;margin-bottom:4px;\">本地端口</div>";
      h += "<div style=\"font-size:16px;font-weight:600;color:#3b82f6;font-family:monospace;\">18923</div>";
      h += "</div>";
      h += "<div style=\"padding:12px 16px;background:#f8fafc;border-radius:8px;\">";
      h += "<div style=\"font-size:12px;color:#94a3b8;margin-bottom:4px;\">公网访问地址</div>";
      h += "<div id=\"remote-public-url\" style=\"font-size:14px;font-weight:600;color:#3b82f6;word-break:break-all;\">-</div>";
      h += "</div>";
      h += "<div style=\"padding:12px 16px;background:#f8fafc;border-radius:8px;\">";
      h += "<div style=\"font-size:12px;color:#94a3b8;margin-bottom:4px;\">最后更新</div>";
      h += "<div id=\"remote-updated-at\" style=\"font-size:14px;color:#64748b;\">-</div>";
      h += "</div></div></div>";
      
      // 控制面板
      h += "<div class=\"glass-card\" style=\"padding:20px;margin-bottom:16px;\">";
      h += "<div style=\"font-size:15px;font-weight:600;color:#1e293b;margin-bottom:16px;\">🎛️ 控制面板</div>";
      h += "<div style=\"display:flex;gap:12px;flex-wrap:wrap;align-items:center;\">";
      h += "<button id=\"remote-toggle-btn\" class=\"btn-primary\" style=\"min-width:140px;\">开启远程访问</button>";
      h += "<button id=\"remote-refresh-btn\" class=\"btn-ghost-sm\">刷新状态</button>";
      h += "<div style=\"flex:1;min-width:200px;\"></div>";
      h += "<button id=\"remote-copy-url-btn\" class=\"btn-ghost-sm\" disabled>复制地址</button>";
      h += "</div></div>";
      
      // 局域网使用说明
      h += "<div class=\"glass-card\" style=\"padding:20px;margin-bottom:16px;\">";
      h += "<div style=\"font-size:15px;font-weight:600;color:#1e293b;margin-bottom:16px;\">📶 局域网访问</div>";
      h += "<div style=\"background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:16px;\">";
      h += "<div style=\"font-size:14px;color:#0369a1;font-weight:600;margin-bottom:8px;\">同一 WiFi 下手机直接访问：</div>";
      h += "<div style=\"font-size:16px;font-weight:700;color:#1e40af;font-family:monospace;margin:8px 0;\">http://<span id=\"remote-lan-ip-display\">192.168.0.150</span>:18923</div>";
      h += "<div style=\"font-size:13px;color:#64748b;\">确保手机和电脑连接同一个 WiFi 网络</div>";
      h += "</div></div>";
      
      // 远程访问说明
      h += "<div class=\"glass-card\" style=\"padding:20px;margin-bottom:16px;\">";
      h += "<div style=\"font-size:15px;font-weight:600;color:#1e293b;margin-bottom:16px;\">🌍 远程访问（任意网络）</div>";
      h += "<div style=\"background:#fef3c7;border:1px solid #fde68a;border-radius:8px;padding:16px;margin-bottom:12px;\">";
      h += "<div style=\"font-size:14px;color:#92400e;font-weight:600;margin-bottom:8px;\">操作步骤：</div>";
      h += "<ol style=\"margin:0;padding-left:20px;color:#78350f;font-size:13px;line-height:1.8;\">";
      h += "<li>点击上方\"开启远程访问\"按钮</li>";
      h += "<li>系统自动启动隧道，等待 5-10 秒</li>";
      h += "<li>上方\"公网访问地址\"会自动显示公网地址</li>";
      h += "<li>手机浏览器输入该地址即可访问</li>";
      h += "</ol></div>";
      h += "<div style=\"background:#fee2e2;border:1px solid #fca5a5;border-radius:8px;padding:12px 16px;font-size:13px;color:#991b1b;\">";
      h += "⚠️ <strong>注意：</strong>远程访问地址每次启动都会变化，请每次重启后重新获取。";
      h += "</div></div>";
      
      h += "</div>";
      return h;
    },
    
    _loadStatus: function () {
      var self = this;
      window.API.remoteGetStatus().then(function (res) {
        if (res && res.code === 0 && res.data) {
          self._render(res.data);
        }
      }).catch(function (e) {
        console.warn("[remote status]", e);
      });
    },
    
    _render: function (s) {
      this._enabled = !!(s && s.enabled);
      this._publicUrl = s.public_url || "";
      
      // 更新状态徽章
      var badge = document.getElementById("remote-status-badge");
      if (badge) {
        if (this._enabled) {
          badge.style.background = "#f0fdf4";
          badge.style.color = "#16a34a";
          badge.textContent = "已开启";
        } else {
          badge.style.background = "#fef2f2";
          badge.style.color = "#dc2626";
          badge.textContent = "已关闭";
        }
      }
      
      // 更新显示
      var localIp = document.getElementById("remote-local-ip");
      var publicUrl = document.getElementById("remote-public-url");
      var updatedAt = document.getElementById("remote-updated-at");
      var toggleBtn = document.getElementById("remote-toggle-btn");
      var copyBtn = document.getElementById("remote-copy-url-btn");
      var lanIpDisplay = document.getElementById("remote-lan-ip-display");
      
      if (localIp) localIp.textContent = s.local_ip || "127.0.0.1";
      if (publicUrl) publicUrl.textContent = s.public_url || "-";
      if (updatedAt) updatedAt.textContent = s.updated_at || "-";
      if (toggleBtn) toggleBtn.textContent = this._enabled ? "关闭远程访问" : "开启远程访问";
      if (toggleBtn) toggleBtn.style.background = this._enabled ? "#ef4444" : "";
      if (copyBtn) copyBtn.disabled = !this._publicUrl;
      if (lanIpDisplay) lanIpDisplay.textContent = s.local_ip || "192.168.0.150";
    },
    
    _startPolling: function () {
      var self = this;
      if (this._pollTimer) clearInterval(this._pollTimer);
      this._pollTimer = setInterval(function () {
        window.API.remoteCheckUrl().then(function (res) {
          if (res && res.code === 0 && res.data) {
            var d = res.data;
            if (d.url && d.url !== self._publicUrl) {
              self._publicUrl = d.url;
              self._enabled = true;
              self._render(d);
            }
            if (d.enabled || d.url) {
              self._loadStatus();
            }
          }
        });
      }, 2000);
    },
    
    _stopPolling: function () {
      if (this._pollTimer) {
        clearInterval(this._pollTimer);
        this._pollTimer = null;
      }
    },
    
    _bindEvents: function () {
      var self = this;
      
      // 切换开关
      document.getElementById("remote-toggle-btn").onclick = function () {
        var enabled = !self._enabled;
        var btn = document.getElementById("remote-toggle-btn");
        btn.textContent = enabled ? "启动中..." : "关闭远程访问";
        btn.disabled = true;
        
        window.API.remoteToggle(enabled).then(function (res) {
          btn.disabled = false;
          if (res && res.code === 0) {
            if (enabled) {
              btn.textContent = "启动中...";
              self._startPolling();
            } else {
              self._enabled = false;
              self._publicUrl = "";
              self._stopPolling();
              self._loadStatus();
            }
          } else {
            btn.textContent = enabled ? "开启远程访问" : "关闭远程访问";
            alert(res && res.msg || "操作失败");
          }
        }).catch(function (e) {
          btn.disabled = false;
          btn.textContent = enabled ? "开启远程访问" : "关闭远程访问";
          console.warn("[remote toggle]", e);
        });
      };
      
      // 刷新状态
      document.getElementById("remote-refresh-btn").onclick = function () {
        self._stopPolling();
        self._loadStatus();
      };
      
      // 复制地址
      document.getElementById("remote-copy-url-btn").onclick = function () {
        if (self._publicUrl) {
          navigator.clipboard.writeText(self._publicUrl).then(function () {
            alert("地址已复制到剪贴板:\n" + self._publicUrl);
          }).catch(function () {
            alert("复制失败，请手动复制");
          });
        }
      };
    }
  };
})();
