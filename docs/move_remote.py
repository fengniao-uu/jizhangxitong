with open(r'D:\GitHub_智能记账\frontend\index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Move remote_access before settings
old = '''        <a href=\"#/dashboard/settings\" class=\"menu-item flex items-center gap-3 px-5 py-2.5 rounded hover:bg-white/10 text-white/80\">
          <span class=\"icon-20 w-5 h-5 shrink-0\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06-.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z\"/></svg></span>
          <span>系统设置</span>
        </a>
        <a href=\"#/dashboard/remote_access\" class=\"menu-item flex items-center gap-3 px-5 py-2.5 rounded hover:bg-white/10 text-white/80\">
          <span class=\"icon-20 w-5 h-5 shrink-0\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6\"/><polyline points=\"15 3 21 3 21 9\"/><line x1=\"10\" y1=\"14\" x2=\"21\" y2=\"3\"/></svg></span>
          <span>远程访问</span>
        </a></nav>'''

new = '''        <a href=\"#/dashboard/remote_access\" class=\"menu-item flex items-center gap-3 px-5 py-2.5 rounded hover:bg-white/10 text-white/80\">
          <span class=\"icon-20 w-5 h-5 shrink-0\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6\"/><polyline points=\"15 3 21 3 21 9\"/><line x1=\"10\" y1=\"14\" x2=\"21\" y2=\"3\"/></svg></span>
          <span>远程访问</span>
        </a>
        <a href=\"#/dashboard/settings\" class=\"menu-item flex items-center gap-3 px-5 py-2.5 rounded hover:bg-white/10 text-white/80\">
          <span class=\"icon-20 w-5 h-5 shrink-0\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l.06-.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z\"/></svg></span>
          <span>系统设置</span>
        </a></nav>'''

content = content.replace(old, new)
content = content.replace('cacheBust0831k18', 'cacheBust0831k19')
with open(r'D:\GitHub_智能记账\frontend\index.html', 'w', encoding='utf-8') as f:
    f.write(content)
print('Done')
