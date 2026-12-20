// Curriculum chapters and GLSL quick-reference cheat sheet

export const CHAPTERS = [
  {
    id: 1,
    name: '第一章 · 光与坐标启蒙',
    en: 'Coordinates, UV & Glow',
    level: '入门',
    color: '#38bdf8',
    description: '掌握像素归一化坐标、宽高比校正、距离场、极坐标与伪随机网格，建立 GPU 并行思维。'
  },
  {
    id: 2,
    name: '第二章 · 噪声与自然肌理',
    en: 'Noise, FBM & Procedural Textures',
    level: '进阶',
    color: '#34d399',
    description: '深入 Value Noise、分形布朗运动 FBM、域扭曲与 Voronoi 细胞噪声，创造火焰、水波、木纹与池底焦散。'
  },
  {
    id: 3,
    name: '第三章 · 能量场与大气特效',
    en: 'VFX, Atmosphere & Trails',
    level: '熟练',
    color: '#a78bfa',
    description: '结合极坐标扭曲、轨迹残影与折射模拟，制作闪电、旋涡、极光、火焰拖尾与雨滴玻璃窗等实战游戏特效。'
  },
  {
    id: 4,
    name: '第四章 · 2D SDF 与交互光影',
    en: '2D SDF, Motion & Lighting',
    level: '熟练',
    color: '#fb923c',
    description: '学习 2D 有向距离场组合、迪士尼动画弹性法则、2D 射线软阴影、全息光学衍射与多层视差立体感。'
  },
  {
    id: 5,
    name: '第五章 · 复古美学与空间穿越',
    en: 'Retro Post-FX & Tunnels',
    level: '精通',
    color: '#f472b6',
    description: '构建 CRT 赛博屏幕、透视蒸汽波公路、光速弯曲虫洞与 3D 霓虹走廊，打通 2D 到 3D 投影的任督二脉。'
  },
  {
    id: 6,
    name: '第六章 · 3D 光线步进与大师殿堂',
    en: '3D Raymarching, Volumetrics & Fractals',
    level: '大师',
    color: '#facc15',
    description: '完整掌握 Shadertoy 核心绝技：3D Sphere Tracing、法线光照与 AO、平滑融合液态金属、无限空间折叠、体积星云与 3D 分形。'
  }
];

export const DIFFICULTY_META = {
  1: { label: '入门', stars: '★☆☆☆☆', color: '#38bdf8' },
  2: { label: '进阶', stars: '★★☆☆☆', color: '#34d399' },
  3: { label: '熟练', stars: '★★★☆☆', color: '#a78bfa' },
  4: { label: '精通', stars: '★★★★☆', color: '#f472b6' },
  5: { label: '大师', stars: '★★★★★', color: '#facc15' }
};

export const BILIBILI_COLLECTION_URL =
  'https://space.bilibili.com/16681535/lists/434820?type=season';

export const GLSL_CHEATSHEET = [
  {
    category: 'Shadertoy 内置 Uniform',
    items: [
      { code: 'uniform vec3 iResolution;', desc: '画布分辨率 (width, height, 1.0)' },
      { code: 'uniform float iTime;', desc: '着色器运行秒数 (持续递增)' },
      { code: 'uniform float iTimeDelta;', desc: '当前帧耗时 (秒)' },
      { code: 'uniform int iFrame;', desc: '当前帧编号' },
      { code: 'uniform vec4 iMouse;', desc: 'xy: 当前鼠标像素位置; zw: 按下起点 (按住时 z>0)' }
    ]
  },
  {
    category: '高频数学与插值函数',
    items: [
      { code: 'vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;', desc: '居中且保持正圆宽高比的标准坐标 (y ∈ [-0.5, 0.5])' },
      { code: 'mix(a, b, t)', desc: '线性插值: a * (1.0 - t) + b * t' },
      { code: 'smoothstep(e0, e1, x)', desc: '平滑阶跃 (0→1)，消除硬锯齿的核心工具' },
      { code: 'clamp(x, minVal, maxVal)', desc: '限制数值在区间内，防颜色溢出或负值' },
      { code: 'fract(x) / floor(x)', desc: '取小数部分 / 向下取整，网格重复必备' },
      { code: 'atan(uv.y, uv.x)', desc: '极角 (-π ~ π)，配合 length(uv) 转极坐标' }
    ]
  },
  {
    category: '常用工具代码片段',
    items: [
      {
        code: 'mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }',
        desc: '2D 旋转矩阵'
      },
      {
        code: 'float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
        desc: '无纹理 2D→1D 伪随机哈希'
      },
      {
        code: 'float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }',
        desc: '2D 矩形有向距离场 (Inigo Quilez)'
      },
      {
        code: 'float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }',
        desc: '多项式平滑并集 (Smooth Min)，用于液态融合'
      },
      {
        code: 'vec3 palette(float t) { return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))); }',
        desc: 'IQ 余弦彩虹调色板'
      }
    ]
  }
];
