window.ModAIDetect = {
  report: null,
  async init() {
    const c = document.getElementById("mod-ai_detect-content");
    if (!c) return;
    c.innerHTML = `
    <div class="mcb-shell">
      <div class="glass-card" style="padding:20px;margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div>
            <h2 style="margin:0;font-size:20px;color:#1e293b;">AI 功能检测</h2>
            <p style="margin:8px 0 0;color:#64748b;font-size:13px;">检测 OCR 识别、数据库、依赖包等 AI 功能是否正常</p>
          </div>
          <button id="ai-btn-scan" class="btn-primary" onclick="window.ModAIDetect.runCheck()">🔍 开始检测</button>
        </div>
      </div>
      <div id="ai-status-wrap" style="margin-bottom:16px;"></div>
      <div id="ai-report-wrap"></div>
    </div>`;
    this.runCheck();
  },
  async runCheck() {
    const statusWrap = document.getElementById('ai-status-wrap');
    const reportWrap = document.getElementById('ai-report-wrap');
    if (statusWrap) statusWrap.innerHTML = '<div class="glass-card" style="padding:16px;text-align:center;color:#64748b;">🔄 正在检测中，请稍候...</div>';
    if (reportWrap) reportWrap.innerHTML = '';
    try {
      const r = await API.aiDetectHealth();
      if (r && r.code === 0 && r.data) {
        this.renderReport(r.data, statusWrap, reportWrap);
      } else {
        const msg = (r && r.msg) || '未知错误';
        if (statusWrap) statusWrap.innerHTML = '<div class="glass-card" style="padding:16px;color:#dc2626;">❌ 检测失败: ' + msg + '</div>';
        if (reportWrap) reportWrap.innerHTML = '';
      }
    } catch(e) {
      const msg = (e && e.message) || '网络连接失败';
      if (statusWrap) statusWrap.innerHTML = '<div class="glass-card" style="padding:16px;color:#dc2626;">❌ 网络错误: ' + msg + '</div>';
      if (reportWrap) reportWrap.innerHTML = '';
    }
  },
  renderReport(data, statusWrap, reportWrap) {
    if (!reportWrap) return;
    const checks = data.checks || {};
    const overall = data.overall || 'normal';
    const statusColors = { normal: '#16a34a', warning: '#d97706', error: '#dc2626' };
    const statusLabels = { normal: '全部正常', warning: '存在警告', error: '存在错误' };
    const color = statusColors[overall] || '#6b7280';
    const label = statusLabels[overall] || '未知';
    let html = '';
    html += '<div class="glass-card" style="padding:16px;margin-bottom:16px;border-left:4px solid ' + color + ';">';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">';
    html += '<span style="font-size:16px;font-weight:600;color:#1e293b;">检测结果: <span style="color:' + color + ';">' + label + '</span></span>';
    html += '<span style="font-size:12px;color:#94a3b8;">检测时间: ' + (data.timestamp || '-') + '</span>';
    html += '</div>';
    html += '<div style="margin-top:8px;font-size:14px;color:#475569;">' + (data.summary || '') + '</div>';
    html += '</div>';
    const ocr = checks.ocr || {};
    const ocrColor = ocr.status === 'ok' ? '#16a34a' : (ocr.status === 'warning' ? '#d97706' : '#dc2626');
    const ocrIcon = ocr.status === 'ok' ? '✅' : (ocr.status === 'warning' ? '⚠️' : '❌');
    html += '<div class="glass-card" style="padding:16px;margin-bottom:12px;">';
    html += '<div style="display:flex;align-items:center;gap:12px;">';
    html += '<div style="font-size:28px;">' + ocrIcon + '</div>';
    html += '<div style="flex:1;">';
    html += '<div style="font-size:15px;font-weight:600;color:#1e293b;">OCR 文字识别引擎</div>';
    html += '<div style="font-size:13px;color:' + ocrColor + ';margin-top:2px;">' + (ocr.msg || '-') + '</div>';
    if (ocr.elapsed_ms) html += '<div style="font-size:12px;color:#94a3b8;margin-top:2px;">响应耗时: ' + ocr.elapsed_ms + 'ms</div>';
    html += '</div></div></div>';
    const pkgs = checks.packages || {};
    html += '<div class="glass-card" style="padding:16px;margin-bottom:12px;">';
    html += '<div style="font-size:15px;font-weight:600;color:#1e293b;margin-bottom:10px;">依赖包状态</div>';
    html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;">';
    for (const [pkg, status] of Object.entries(pkgs)) {
      const sc = status === 'installed' ? '#16a34a' : '#dc2626';
      const si = status === 'installed' ? '✅' : '❌';
      html += '<div style="padding:8px 12px;background:#f8fafc;border-radius:8px;border-left:3px solid ' + sc + ';">';
      html += '<div style="font-size:13px;font-weight:500;color:#1e293b;">' + pkg + '</div>';
      html += '<div style="font-size:12px;color:' + sc + ';margin-top:2px;">' + si + ' ' + status + '</div>';
      html += '</div>';
    }
    html += '</div></div>';
    const db = checks.database || {};
    const dbColor = db.status === 'ok' ? '#16a34a' : '#dc2626';
    const dbIcon = db.status === 'ok' ? '✅' : '❌';
    html += '<div class="glass-card" style="padding:16px;margin-bottom:12px;">';
    html += '<div style="display:flex;align-items:center;gap:12px;">';
    html += '<div style="font-size:28px;">' + dbIcon + '</div>';
    html += '<div style="flex:1;">';
    html += '<div style="font-size:15px;font-weight:600;color:#1e293b;">数据库连接</div>';
    html += '<div style="font-size:13px;color:' + dbColor + ';margin-top:2px;">' + (db.msg || '-') + '</div>';
    if (db.user_count !== undefined) html += '<div style="font-size:12px;color:#94a3b8;margin-top:2px;">用户数: ' + db.user_count + '</div>';
    html += '</div></div></div>';
    const api = checks.api || {};
    const apiColor = api.status === 'ok' ? '#16a34a' : '#dc2626';
    const apiIcon = api.status === 'ok' ? '✅' : '❌';
    html += '<div class="glass-card" style="padding:16px;margin-bottom:12px;">';
    html += '<div style="display:flex;align-items:center;gap:12px;">';
    html += '<div style="font-size:28px;">' + apiIcon + '</div>';
    html += '<div style="flex:1;">';
    html += '<div style="font-size:15px;font-weight:600;color:#1e293b;">API 接口</div>';
    html += '<div style="font-size:13px;color:' + apiColor + ';margin-top:2px;">' + (api.msg || '-') + '</div>';
    html += '</div></div></div>';
    reportWrap.innerHTML = html;
    if (statusWrap) statusWrap.innerHTML = '<div class="glass-card" style="padding:12px 16px;background:#f0fdf4;border-left:4px solid #22c55e;">✅ 检测完成！所有项目已检查完毕。</div>';
  }
};
