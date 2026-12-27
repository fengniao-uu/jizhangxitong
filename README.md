# 智能记账系统

多端互通的智能记账与收支管理系统，支持网页端和移动端。

## 支持平台

| 平台 | 访问方式 | 状态 |
|------|----------|------|
| **网页端 (Windows)** | http://127.0.0.1:18923 | ✅ 已支持 |
| **网页端 (macOS)** | https://127.0.0.1:18923 | ✅ PWA 支持 |
| **移动端 (iOS/Android)** | http://127.0.0.1:18923/mobile.html | ✅ PWA 支持 |

> **注意**：macOS 仅支持网页端，不支持桌面客户端。请使用网页端或 iOS PWA。

## 快速开始

### Windows 网页端
双击 `启动快捷方式\网页端.lnk` 或运行 `web/启动系统.bat`
- 自动启动后端服务器（后台运行）
- 自动打开浏览器
- 关闭启动窗口，服务器继续运行

### macOS 网页端（iOS PWA 支持）
双击 `启动快捷方式\苹果网页端.command`
- 自动检测依赖，缺失时提示安装
- 自动启动 HTTPS 服务器（后台运行）
- 自动打开 Safari
- 支持 iOS PWA 添加到主屏幕

### iOS Safari 添加到主屏幕
1. 用 Safari 打开 https://127.0.0.1:18923
2. 点击分享按钮 → 添加到主屏幕
3. 首次访问需信任自签名证书

---

## 依赖管理

### Windows
```powershell
cd windows
.\检查依赖.bat          # 检查并安装依赖
.\卸载依赖.bat          # 一键卸载依赖
.\build-electron.bat    # 打包 Windows 安装程序
.\electron-start.bat    # 启动开发模式
```

### macOS（网页端）
```bash
cd web
./启动HTTPS系统.command  # 一键启动（推荐）
./启动系统.command       # HTTP 模式
```

或在 macos 目录检查依赖：
```bash
cd macos
./检查依赖_web.command   # 检查网页端依赖
```

---

## PWA 安装（移动端）

在 iOS Safari 中访问 mobile.html 后：
1. 点击底部分享按钮
2. 选择"添加到主屏幕"
3. 即可像原生 App 一样使用

在 Android Chrome 中：
1. 点击右上角菜单
2. 选择"安装应用"

## 默认账号

- 首次启动时会自动创建管理员账号，密码见启动日志或 .env；生产部署请修改 ADMIN_PASSWORD 并设置 DISABLE_DEMO_USER=1
