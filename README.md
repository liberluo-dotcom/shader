# ShaderDaily · 每日着色器实验室

一套从零基础到 3D 光线步进与分形的 **30 天每日 Shadertoy 训练营网站**，融合 B 站 UP 主 **Hankz__**《[Shader 解析与应用](https://space.bilibili.com/16681535/lists/434820?type=season)》全部 25 个实战效果与 5 个经典 Shadertoy 3D 大师里程碑。

## 核心亮点

- **30 天由浅入深完整路线图（6 大章节）**：
  1. **光与坐标启蒙**：渐变天空、柔边光晕、扫描与余辉、会闪烁的星空、圆弧迷宫 (Truchet)
  2. **噪声与自然肌理**：流动迷彩、木纹流线、卡通火焰、水波扭曲、燃烧溶解、池底光斑 (Voronoi)
  3. **能量场与大气特效**：闪电光带、能量旋涡、极光光幕、火焰拖尾、雨滴玻璃窗
  4. **2D SDF 与交互光影**：迪士尼动画法则、Grok 动态表情、潜行手电筒 2D 软阴影、镭射闪卡、伪 3D 视差空间
  5. **复古美学与空间穿越**：CRT 赛博故障、蒸汽波公路、光速虫洞、3D 霓虹走廊
  6. **3D 光线步进与大师殿堂**：3D Raymarching 基础雕像、液态金属融合 (smin)、无限赛博城市、体积星云与云海、3D KIFS 分形圣殿
- **内置 Shadertoy 兼容 WebGL2 实时对比编辑器**：
  - 完整支持 `mainImage(out vec4 fragColor, in vec2 fragCoord)` 及 `iResolution / iTime / iMouse / iFrame`
  - **4 种画面对比模式**：双屏对比 / 卷帘拖动对比 / 像素差异热力图 / 专注作品
  - 实时像素匹配度评分、GLSL 语法高亮、精准错误行号定位、3 级渐进式提示与快捷代码片段
- **直接集成到 `shadertoy.com` 官网**：
  - 油猴脚本：`integrations/shadertoy-daily-companion.user.js`
  - Chrome / Edge 扩展：`integrations/shadertoy-extension/`
  - 在 `shadertoy.com/new` 右侧注入每日题库悬浮面板，支持实时预览目标效果、一键填入框架代码并自动编译、打卡与导出进度！
- **零构建纯静态架构 · 任意电脑打开与同步**：
  - 无需 Node 编译，可直接部署到 GitHub Pages / Cloudflare Pages / Vercel
  - 内置 **便携 JSON 导入导出** 与 **GitHub Gist 云同步**，在家里电脑与公司电脑间一键同步代码、笔记与打卡进度。

## 本地运行

```bash
cd shader-daily
py -m http.server 8765
# 浏览器打开 http://localhost:8765
```

## 免费部署上线（不同电脑随时打开）

### 方式一：GitHub Pages（推荐）
1. 在 GitHub 新建仓库并将 `shader-daily` 目录内的所有文件推送到 `main` 分支。
2. 进入仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**（仓库已内置 `.github/workflows/deploy.yml`）。
3. 等待约 30 秒，即可通过 `https://<你的用户名>.github.io/<仓库名>/` 在任意电脑打开！

### 方式二：Cloudflare Pages / Vercel / Netlify
直接拖拽上传整个 `shader-daily` 文件夹，无需任何构建命令，10 秒即可获得全球 HTTPS 网址。

## 集成到 Shadertoy 官网

- **油猴脚本**：安装 Tampermonkey / Violentmonkey 后，新建脚本并导入 `integrations/shadertoy-daily-companion.user.js`，打开 [shadertoy.com/new](https://www.shadertoy.com/new) 即可使用。
- **Chrome / Edge 扩展**：打开 `chrome://extensions`（开启开发者模式）→「加载已解压的扩展程序」→ 选择 `integrations/shadertoy-extension`。
