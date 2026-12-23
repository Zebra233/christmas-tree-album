# 我们的 3D 圣诞树情侣相册

基于 **Vite + 原生 Three.js + Vanilla CSS** 构建的浪漫 3D 交互式圣诞树网页，支持挂上你们的拍立得照片、开场逐层点灯仪式、树下情书礼物盒、多种灯光氛围、八音盒/本地 MP3/Apple Music 嵌入，以及一键导出高清贺卡壁纸。

## 快速启动

```bash
npm install
npm run dev
```

构建生产版本：

```bash
npm run build
npm run preview
```

## 个性化定制指南

### 1. 修改标题、情书与文案
打开 `src/config/siteConfig.js`，可以直接修改：
- `title` / `subtitle`：顶部标题与导出贺卡文字
- `letter`：点击树下主礼盒展开的圣诞情书内容
- `themes`：暖金经典 / 冰蓝极光 / 莓果暖红 三套配色

### 2. 替换成你们的真实照片
有两种方式：
- **方式 A（网页内直接操作）**：点击右下角「照片管理」，拖拽或上传你们的照片，编辑日期、正面短句与背面情话。所有修改会自动保存在当前浏览器（IndexedDB）。点击「导出配置」可下载 `photos.json`。
- **方式 B（打包发布到 GitHub Pages）**：将真实照片放到 `public/photos/` 目录，并更新 `public/photos/photos.json` 中的 `image` 路径（例如 `./photos/our-1.jpg`），再推送到仓库即可。

### 3. 设置背景音乐
- **默认八音盒**：无需任何文件，内置 Web Audio API 实时合成的圣诞旋律（*We Wish You a Merry Christmas* & *Silent Night*），并精准驱动圣诞灯律动。
- **自定义 MP3**：将歌曲放到 `public/audio/bgm.mp3`，然后在 `src/config/siteConfig.js` 中设置：
  ```js
  audio: {
    defaultMode: 'mp3',
    mp3Url: './audio/bgm.mp3',
    mp3Title: '我们的圣诞歌',
  }
  ```
- **接入 Apple Music**：在 `src/config/siteConfig.js` 的 `appleMusicUrl` 中填入歌曲或歌单的分享链接（如 `https://music.apple.com/cn/album/...`），音乐面板会自动渲染 Apple Music 官方迷你播放器。
  > 提示：由于 Apple Music 官方嵌入限制，未登录 Apple Music 的访客仅能试听 30 秒片段，且跨域限制下灯光会切换为柔和呼吸律动。

## 部署到 GitHub Pages

工程已内置 `vite.config.js`（`base: './'`）和 `.github/workflows/deploy.yml`：
1. 在 GitHub 创建一个新仓库并将本项目推送到 `main` 分支。
2. 打开仓库 **Settings → Pages → Build and deployment**，将 **Source** 设为 **GitHub Actions**。
3. 推送后约 1 分钟即可获得可分享的在线链接！
