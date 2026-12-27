# 智能记账系统 - Electron 桌面版

## 项目结构

- `electron/` - Electron 桌面应用
- `backend/` - Flask 后端
- `frontend/` - 前端页面
- `icons/` - 应用图标

## 运行方式

### 方式1: 双击启动
直接双击 `build-electron.bat` 即可打包成可执行文件。

### 方式2: 开发运行
```bash
cd electron
npm start
```

## 打包说明

运行 `build-electron.bat` 会：
1. 检查并安装 Node.js 依赖
2. 使用 electron-builder 打包为 Windows 安装程序
3. 输出到 `dist/` 目录

## 图标

双击安装后的 .exe 文件即可启动系统，所有功能保持不变。

## 技术栈

- **前端**: 原生 HTML/CSS/JS
- **后端**: Python Flask
- **桌面封装**: Electron 33
- **打包工具**: electron-builder
