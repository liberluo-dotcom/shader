// Days 01 - 10: Chapter 1 (Coordinates & Glow) + Chapter 2 Part A (Noise & Procedural Textures)
import { BILIBILI_COLLECTION_URL } from './chapters.js';

export const CHALLENGES_PART1 = [
  {
    id: 1,
    day: 'Day 01',
    slug: 'gradient-sky',
    title: '渐变天空',
    subtitle: 'Gradient Sky & Day-Night Cycle',
    chapter: 1,
    difficulty: 1,
    estimatedMinutes: 15,
    tags: ['UV归一化', 'mix插值', 'smoothstep', '太阳光晕'],
    source: { label: 'B站 Hankz__ · Shader 解析 01｜渐变天空', url: BILIBILI_COLLECTION_URL },
    description:
      '从零开始认识片元着色器！利用屏幕纵坐标 uv.y 混合天顶色、地平线暖色与太阳光晕，并结合 iTime 让天空呈现柔和的黄昏到暮色渐变与云层微光。',
    concepts: [
      '归一化坐标 uv = fragCoord / iResolution.xy 将像素映射到 [0, 1]',
      '使用 pow(uv.y, p) 或 smoothstep 塑造非线性的大气散射渐变',
      '使用宽高比校正坐标绘制正圆太阳，避免画面拉伸变形'
    ],
    steps: [
      '计算归一化坐标 uv，定义天顶色（深靛蓝）、中空色（暖橙紫）与地平线色（琥珀金）。',
      '用 smoothstep 分段混合天顶、中空和地平线颜色，形成平滑的大气垂直渐变。',
      '用居中并校正宽高比的坐标 p 计算到太阳中心的距离 d，叠加柔和太阳本体与外层散射光晕。',
      '加入缓慢起伏的远山剪影或低空薄雾，并随 iTime 做轻微的日落呼吸感。'
    ],
    hints: [
      '归一化坐标：vec2 uv = fragCoord / iResolution.xy; 太阳坐标需要校正宽高比：vec2 p = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;',
      '三段天空渐变可以先 mix(horizon, mid, smoothstep(0.0, 0.45, uv.y))，再 mix(..., zenith, smoothstep(0.35, 1.0, uv.y))。',
      '太阳本体可用 smoothstep(0.11, 0.095, d)，散射光晕可用 exp(-d * 4.5) 叠加。'
    ],
    bonus: '尝试引入 iTime 制作完整的“日出 → 正午 → 黄昏 → 星空夜晚”自动昼夜循环。',
    starterCode: `// Day 01: 渐变天空 (Gradient Sky)
// 目标：使用 UV 垂直渐变与宽高比校正，绘制黄昏渐变天空、太阳光晕与远山剪影

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec2 p = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 1: 定义地平线、中空和天顶三种颜色，根据 uv.y 做平滑混合
    vec3 col = vec3(uv.y);

    // TODO 2: 计算太阳位置 sunPos，叠加太阳本体与大气散射光晕

    // TODO 3: 添加底部起伏的远山剪影

    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 01: 渐变天空 (Gradient Sky)
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec2 p = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 随时间轻微呼吸的日落高度
    float sunY = -0.02 + 0.08 * sin(iTime * 0.45);
    vec2 sunPos = vec2(0.18 * sin(iTime * 0.25), sunY);

    // 三段式大气垂直渐变
    vec3 colZenith  = vec3(0.07, 0.13, 0.32);
    vec3 colMid     = vec3(0.56, 0.27, 0.46);
    vec3 colHorizon = vec3(1.00, 0.58, 0.30);

    vec3 sky = mix(colHorizon, colMid, smoothstep(0.05, 0.52, uv.y));
    sky = mix(sky, colZenith, smoothstep(0.42, 1.0, uv.y));

    // 太阳大气散射与太阳本体
    float d = length(p - sunPos);
    float glow = exp(-d * 3.8) * 0.65 + exp(-d * 14.0) * 0.6;
    float sunDisk = smoothstep(0.095, 0.088, d);
    sky += vec3(1.0, 0.72, 0.38) * glow;
    sky = mix(sky, vec3(1.0, 0.96, 0.85), sunDisk);

    // 柔和水平薄云条纹
    float cloudBand = sin(p.x * 5.0 + iTime * 0.3 + sin(p.y * 12.0)) * 0.5 + 0.5;
    float cloudMask = smoothstep(0.15, 0.48, uv.y) * smoothstep(0.85, 0.42, uv.y);
    sky += vec3(1.0, 0.65, 0.48) * cloudBand * cloudMask * 0.08;

    // 两层远山剪影
    float hBack = -0.22 + 0.07 * sin(p.x * 3.2 + 0.8) + 0.035 * sin(p.x * 7.5);
    float hFront = -0.30 + 0.06 * sin(p.x * 4.8 - 1.2) + 0.025 * cos(p.x * 11.0);
    sky = mix(sky, vec3(0.19, 0.14, 0.27), smoothstep(hBack + 0.005, hBack - 0.005, p.y));
    sky = mix(sky, vec3(0.08, 0.07, 0.14), smoothstep(hFront + 0.005, hFront - 0.005, p.y));

    fragColor = vec4(sky, 1.0);
}`
  },
  {
    id: 2,
    day: 'Day 02',
    slug: 'soft-glow',
    title: '柔边光晕',
    subtitle: 'Soft Glow, Halo & Exponential Falloff',
    chapter: 1,
    difficulty: 1,
    estimatedMinutes: 20,
    tags: ['距离场', '反比例衰减', '霓虹光晕', '色调映射'],
    source: { label: 'B站 Hankz__ · Shader 解析 02｜柔边光晕', url: BILIBILI_COLLECTION_URL },
    description:
      '理解 Shader 中“发光感”的数学本质！通过倒数衰减 k / d 与指数衰减 exp(-k*d) 制作核心高亮、边缘柔和发散的霓虹光环与浮动光球。',
    concepts: [
      '圆环有向距离场：abs(length(p) - radius)',
      '反比例发光函数 glow = pow(intensity / max(d, eps), falloff)',
      '防止高亮发白过曝的简易 Tone Mapping：col = 1.0 - exp(-col)'
    ],
    steps: [
      '将坐标原点移至画布中心并校正宽高比。',
      '计算圆环距离 dRing = abs(length(p) - r)，利用 0.015 / (dRing + 0.004) 生成霓虹发光环。',
      '用循环叠加多个沿轨道旋转的彩色光球，感受颜色的线性叠加（Additive Blending）。',
      '对最终累加结果做非线性色调映射与微弱暗角，使光心自然偏白而外晕保持饱和色彩。'
    ],
    hints: [
      '圆环的距离场只需一行：float d = abs(length(p) - 0.28);',
      '反比例函数在 d 趋近 0 时会趋向无穷大，务必加一个小偏移或用 pow(0.012 / (d + 0.005), 1.3)。',
      '多光源叠加时直接 col += color * glow; 最后用 col = 1.0 - exp(-col * 1.4) 压回 [0, 1] 范围。'
    ],
    bonus: '让其中一个光球跟随鼠标 iMouse 移动，靠近主光环时产生能量共鸣变亮！',
    starterCode: `// Day 02: 柔边光晕 (Soft Glow & Halo)
// 目标：利用反比例/指数衰减和加色混合，制作霓虹光环与环绕光球

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 p = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    vec3 col = vec3(0.02, 0.02, 0.05);

    // TODO 1: 计算主圆环距离 abs(length(p) - 0.26)，并用反比例衰减上色

    // TODO 2: 循环添加 5 个沿椭圆/圆形轨道旋转的彩色柔边光球

    // TODO 3: 使用 1.0 - exp(-col) 做色调映射防止刺眼截断

    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 02: 柔边光晕 (Soft Glow & Halo)
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 p = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 暗夜背景微弱径向光
    vec3 col = vec3(0.015, 0.02, 0.05) + vec3(0.03, 0.05, 0.12) * exp(-length(p) * 2.5);

    // 呼吸脉冲主光环
    float r = 0.25 + 0.018 * sin(iTime * 2.2);
    float dRing = abs(length(p) - r);
    float ringGlow = pow(0.014 / (dRing + 0.004), 1.35);
    vec3 ringTint = mix(vec3(0.2, 0.75, 1.0), vec3(0.85, 0.35, 1.0), 0.5 + 0.5 * sin(atan(p.y, p.x) * 2.0 - iTime));
    col += ringTint * ringGlow * 0.65;

    // 5 个轨道光球加色混合
    for (int i = 0; i < 5; i++) {
        float fi = float(i);
        float ang = iTime * (0.7 + fi * 0.12) + fi * 1.2566;
        vec2 orbPos = vec2(cos(ang), sin(ang)) * (0.25 + 0.08 * sin(iTime * 1.5 + fi));
        float dOrb = length(p - orbPos);
        float glow = 0.018 / (dOrb * dOrb + 0.0025);
        vec3 orbCol = 0.55 + 0.45 * cos(6.28318 * (fi * 0.2 + iTime * 0.08 + vec3(0.0, 0.33, 0.67)));
        col += orbCol * glow * 0.14;
    }

    // 色调映射 (Filmic-like exponential) & Gamma
    col = 1.0 - exp(-col * 1.35);
    col = pow(col, vec3(0.95));

    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 3,
    day: 'Day 03',
    slug: 'radar-scan',
    title: '扫描与余辉',
    subtitle: 'Radar Scan & Phosphor Afterglow',
    chapter: 1,
    difficulty: 1,
    estimatedMinutes: 25,
    tags: ['极坐标', 'atan', '角度环绕', '余辉拖尾'],
    source: { label: 'B站 Hankz__ · Shader 解析 03｜扫描与余辉', url: BILIBILI_COLLECTION_URL },
    description:
      '学习极坐标 (r, θ) 的核心技巧！制作经典的军工声呐雷达：同心圆刻度、十字准星、顺时针旋转的扫描光束，以及随时间指数衰减的荧光余辉与目标回波点。',
    concepts: [
      '直角坐标转极坐标：r = length(p), a = atan(p.y, p.x)',
      '利用 fract((a - scanAngle) / 2π) 实现无缝 360° 角度差计算，彻底避免 ±π 接缝',
      '扫描余辉本质上是对角度差做幂函数或指数衰减'
    ],
    steps: [
      '构建以原点为中心的极坐标 (r, a)，绘制雷达圆盘外框、4 圈同心圆与十字基准线。',
      '计算当前像素与旋转扫描线的归一化角度差 diff = fract((a + iTime * speed) / 6.2831853)。',
      '用 pow(1.0 - diff, 6.0) 形成锐利的扫描前沿与长长的绿色荧光余辉扇区。',
      '在圆盘内布置若干固定或移动的目标点，并用它们的角度差控制回波闪烁高亮！'
    ],
    hints: [
      '注意 atan(p.y, p.x) 返回 [-π, π]，除以 TAU (6.2831853) 再取 fract() 就能自动映射到无缝的 [0, 1)。',
      '同心圆环可以用 abs(fract(r * 8.0) - 0.5) 结合 smoothstep 快速一次性画出多圈！',
      '目标点回波：算出目标点自身的角度差 tDiff，让目标亮度乘上 pow(1.0 - tDiff, 4.0) 就能实现扫过时瞬间亮起、随后渐暗。'
    ],
    bonus: '给雷达屏幕加上外圈刻度齿（用 atan 分成 72 份）和随机出现的移动潜艇信号。',
    starterCode: `// Day 03: 扫描与余辉 (Radar Scan & Afterglow)
// 目标：利用极坐标与角度环绕 fract，实现雷达扫描光束、荧光余辉和目标回波

#define TAU 6.2831853

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 p = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    float r = length(p);
    float a = atan(p.y, p.x);

    vec3 col = vec3(0.01, 0.04, 0.03);

    // TODO 1: 绘制雷达圆盘遮罩、同心圆环与十字准星线

    // TODO 2: 计算旋转扫描角度差 diff = fract((a + iTime * 1.4) / TAU)
    //         叠加扫描前沿线与扇形荧光余辉

    // TODO 3: 添加 3 个被扫描时闪烁的目标回波点

    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 03: 扫描与余辉 (Radar Scan & Afterglow)
#define TAU 6.2831853

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 p = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    float r = length(p);
    float a = atan(p.y, p.x);

    vec3 green = vec3(0.12, 0.95, 0.52);
    vec3 col = vec3(0.01, 0.03, 0.025);

    float disk = smoothstep(0.455, 0.448, r);
    col += vec3(0.01, 0.07, 0.04) * disk;

    // 同心圆网格与十字线
    float rings = smoothstep(0.012, 0.002, abs(fract(r * 8.88) - 0.5) / 8.88);
    float crossHair = smoothstep(0.003, 0.001, min(abs(p.x), abs(p.y)));
    float outerRing = smoothstep(0.006, 0.002, abs(r - 0.45));
    col += green * (rings * 0.22 + crossHair * 0.25) * disk + green * outerRing * 0.7;

    // 外圈刻度
    float tickAng = abs(fract(a / TAU * 72.0) - 0.5);
    float ticks = smoothstep(0.16, 0.05, tickAng) * step(0.425, r) * step(r, 0.45);
    col += green * ticks * 0.4;

    // 顺时针旋转扫描光束与指数余辉
    float speed = 1.5;
    float diff = fract((a + iTime * speed) / TAU);
    float sweep = pow(1.0 - diff, 5.5) * 0.72;
    float beam = smoothstep(0.008, 0.0, diff) + smoothstep(0.996, 1.0, diff);
    col += green * (sweep + beam * 0.85) * disk;

    // 三个雷达目标回波点（扫过时亮起并缓慢余辉）
    vec2 targets[3];
    targets[0] = vec2(0.16, 0.19);
    targets[1] = vec2(-0.24, 0.09);
    targets[2] = vec2(0.08, -0.28) + 0.03 * vec2(cos(iTime * 0.7), sin(iTime * 0.7));

    for (int i = 0; i < 3; i++) {
        vec2 tp = targets[i];
        float ta = atan(tp.y, tp.x);
        float tDiff = fract((ta + iTime * speed) / TAU);
        float ping = pow(1.0 - tDiff, 3.2);
        float dT = length(p - tp);
        float dotCore = smoothstep(0.016, 0.006, dT);
        float echoRing = smoothstep(0.005, 0.001, abs(dT - (0.015 + tDiff * 0.07))) * (1.0 - tDiff);
        col += vec3(0.55, 1.0, 0.75) * (dotCore * 1.4 + echoRing * 0.7) * ping * disk;
    }

    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 4,
    day: 'Day 04',
    slug: 'twinkling-starfield',
    title: '会闪烁的星空',
    subtitle: 'Twinkling Multi-Layer Starfield',
    chapter: 1,
    difficulty: 1,
    estimatedMinutes: 25,
    tags: ['网格重复', 'Hash哈希', '十字星芒', '视差层次'],
    source: { label: 'B站 Hankz__ · Shader 解析 05｜会闪烁的星空', url: BILIBILI_COLLECTION_URL },
    description:
      '如何不用循环几百颗星星，就能在 GPU 上高效渲染浩瀚星空？学会网格分块 (floor/fract) + 2D 伪随机哈希 + 3×3 邻域采样，做出带十字星芒、色彩冷暖变化与深度视差闪烁的夜空！',
    concepts: [
      '空间划分：id = floor(uv * scale), gv = fract(uv * scale) - 0.5',
      '为每个网格单元生成独立随机偏移、大小、色温与闪烁相位',
      '3×3 邻域遍历解决星芒跨越网格边界被裁切的问题'
    ],
    steps: [
      '编写 2D→1D 伪随机函数 hash21(vec2 p)，保证每个网格格子都能得到稳定的随机数。',
      '编写单颗星星函数 star(uv, flare)：包含圆形核心光晕与水平/垂直十字星芒。',
      '在单层星空函数 starLayer(uv) 中遍历 (-1..1, -1..1) 九宫格，叠加每格随机偏移的星星，并根据随机数调制大小、颜色与 sin(iTime) 闪烁。',
      '叠加 3~4 层不同缩放、不同漂移速度的星空层，营造深邃宇宙立体感。'
    ],
    hints: [
      '单个网格内偏移范围控制在 [-0.38, 0.38]，避免星心跑出九宫格范围。',
      '十字星芒技巧：float rays = max(0.0, 1.0 - abs(uv.x * uv.y * 1000.0)); 可以一行画出极细的十字光芒！',
      '多层星空把每层 uv 乘以不同缩放并加上 iTime * 漂移向量，同时用不同种子偏移如 id + layer * 45.0。'
    ],
    bonus: '尝试把每层星空按深度做向镜头飞近的 3D 穿越效果（fract(depth - iTime * speed)）！',
    starterCode: `// Day 04: 会闪烁的星空 (Twinkling Starfield)
// 目标：用网格划分 + Hash 随机 + 3x3 邻域渲染多层闪烁星空与十字星芒

float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    vec3 col = vec3(0.01, 0.015, 0.04);

    // TODO 1: 划分网格 id = floor(uv * 8.0), gv = fract(uv * 8.0) - 0.5
    // TODO 2: 遍历 3x3 邻域，在每个格子随机位置画一颗带闪烁和十字星芒的星
    // TODO 3: 叠加多层不同缩放与漂移速度的星空

    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 04: 会闪烁的星空 (Twinkling Starfield)
mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

float star(vec2 uv, float flare) {
    float d = length(uv);
    float m = 0.032 / (d + 0.004);
    float rays = max(0.0, 1.0 - abs(uv.x * uv.y * 900.0));
    m += rays * flare;
    uv *= rot(0.785398);
    rays = max(0.0, 1.0 - abs(uv.x * uv.y * 1200.0));
    m += rays * 0.35 * flare;
    m *= smoothstep(0.65, 0.12, d);
    return m;
}

vec3 starLayer(vec2 uv) {
    vec3 col = vec3(0.0);
    vec2 gv = fract(uv) - 0.5;
    vec2 id = floor(uv);

    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec2 offs = vec2(float(x), float(y));
            float n = hash21(id + offs);
            float n2 = fract(n * 34.56);
            vec2 starPos = offs + vec2(n - 0.5, n2 - 0.5) * 0.72;

            float size = fract(n * 345.32);
            float twinkle = 0.65 + 0.35 * sin(iTime * (2.0 + n2 * 4.0) + n * 6.2831);
            float s = star(gv - starPos, smoothstep(0.72, 1.0, size) * 0.75);

            // 恒星色温：蓝白 -> 暖白 -> 橙金
            vec3 starCol = mix(vec3(0.65, 0.82, 1.0), vec3(1.0, 0.82, 0.62), fract(n * 19.7));
            col += s * size * twinkle * starCol;
        }
    }
    return col;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 柔和深空星云底色
    vec3 col = mix(vec3(0.01, 0.015, 0.045), vec3(0.04, 0.02, 0.08), uv.y + 0.5);
    col += vec3(0.06, 0.09, 0.18) * exp(-length(uv - vec2(0.2, 0.1)) * 2.4);

    // 叠加 4 层不同深度与漂移速度的星空
    for (float i = 0.0; i < 4.0; i++) {
        float scale = mix(5.5, 16.0, i / 3.0);
        vec2 drift = vec2(iTime * (0.04 + 0.025 * i), iTime * 0.015);
        col += starLayer(uv * scale + drift + i * 27.3) * mix(1.0, 0.35, i / 3.0);
    }

    col = 1.0 - exp(-col * 1.1);
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 5,
    day: 'Day 05',
    slug: 'truchet-arc-maze',
    title: '圆弧迷宫',
    subtitle: 'Truchet Tiles & Flowing Neon Circuit',
    chapter: 1,
    difficulty: 2,
    estimatedMinutes: 30,
    tags: ['Truchet瓷砖', '随机翻转', '局部极坐标', '能量流光'],
    source: { label: 'B站 Hankz__ · Shader 解析 04｜圆弧迷宫', url: BILIBILI_COLLECTION_URL },
    description:
      'Shader 艺术中最经典的图案算法之一：特鲁谢瓷砖 (Truchet Tiles)！只需在一个正方形格子里画两段 1/4 圆弧，再按哈希随机镜像翻转，就能无限拼接出首尾相连、永不中断的赛博霓虹迷宫。',
    concepts: [
      '每个格子根据 hash21(id) < 0.5 决定是否翻转 gv.x *= -1.0',
      '利用对称性找到离当前像素最近的那个对角圆心：cUv = gv - sign(gv.x + gv.y + 0.001) * 0.5',
      '结合棋盘格奇偶性 (id.x + id.y) 修正圆弧方向，让流光无缝连续穿梭全图！'
    ],
    steps: [
      '将画布划分为重复方格 (id, gv)，并让整体缓慢平移或旋转。',
      '根据每个格子的哈希值随机执行 gv.x *= -1.0，形成两种互补的连接瓷砖。',
      '利用对角线判断将像素归属到右上角 (+0.5, +0.5) 或左下角 (-0.5, -0.5) 的圆心，计算圆弧距离 d = abs(length(cUv) - 0.5)。',
      '利用 cUv 的极角与棋盘奇偶性构造沿管道流动的脉冲流光和霓虹辉光。'
    ],
    hints: [
      '寻找最近圆心的小妙招：vec2 cUv = gv - (gv.x + gv.y > 0.0 ? 0.5 : -0.5); 这样一次就能同时画出两段圆弧！',
      '线条宽度用 smoothstep(width, width - 0.02, abs(length(cUv) - 0.5))，外加 exp(-d * 18.0) 增加赛博发光感。',
      '想让流光方向在相邻格子间不冲突，可用 float checker = mod(id.x + id.y, 2.0) * 2.0 - 1.0; 来乘以角度！'
    ],
    bonus: '试试把圆弧改成 3D 管状明暗（根据 d 的正负模拟圆柱法线高光），或者在交叉点添加电路节点。',
    starterCode: `// Day 05: 圆弧迷宫 (Truchet Arc Maze)
// 目标：实现随机翻转的 Truchet 圆弧瓷砖，并让霓虹脉冲沿管道连续流动

float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    uv = uv * 6.0 + vec2(iTime * 0.35, iTime * 0.2);

    vec2 gv = fract(uv) - 0.5;
    vec2 id = floor(uv);

    // TODO 1: 根据 hash21(id) 随机翻转 gv.x

    // TODO 2: 找到最近对角圆心 cUv，计算到半径 0.5 圆弧的距离 d

    // TODO 3: 绘制霓虹轨道与沿曲线流动的能量脉冲

    vec3 col = vec3(0.03, 0.04, 0.08);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 05: 圆弧迷宫 (Truchet Arc Maze)
float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    uv = uv * 6.0 + vec2(iTime * 0.35, iTime * 0.2);

    vec2 gv = fract(uv) - 0.5;
    vec2 id = floor(uv);

    float n = hash21(id);
    if (n < 0.5) gv.x *= -1.0;

    float dSign = (gv.x + gv.y > 0.0) ? 1.0 : -1.0;
    vec2 cUv = gv - vec2(0.5) * dSign;
    float r = length(cUv);
    float d = abs(r - 0.5);

    // 棋盘格奇偶性保证相邻瓷砖流光方向一致
    float checker = mod(id.x + id.y, 2.0) * 2.0 - 1.0;
    float ang = atan(cUv.x, cUv.y) * checker;
    float flow = sin(ang * 4.0 - iTime * 4.5) * 0.5 + 0.5;
    flow = pow(flow, 3.0);

    // 背景微弱方格线
    vec3 col = vec3(0.02, 0.03, 0.07);
    float grid = smoothstep(0.48, 0.5, max(abs(gv.x), abs(gv.y)));
    col += vec3(0.04, 0.07, 0.14) * grid;

    // 轨道主体 + 立体高光 + 霓虹流光
    float track = smoothstep(0.11, 0.085, d);
    float core = smoothstep(0.038, 0.015, d);
    float glow = exp(-d * 14.0) * 0.55;

    vec3 baseTint = mix(vec3(0.08, 0.62, 0.95), vec3(0.78, 0.22, 0.95), 0.5 + 0.5 * sin(id.x * 0.3 + id.y * 0.4 + iTime * 0.5));
    col += baseTint * (track * 0.55 + glow * (0.4 + 0.8 * flow));
    col += mix(baseTint, vec3(0.95, 0.98, 1.0), 0.7) * core * (0.5 + 0.9 * flow);

    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 6,
    day: 'Day 06',
    slug: 'flowing-camouflage',
    title: '流动迷彩',
    subtitle: 'Flowing Camouflage & Value Noise',
    chapter: 2,
    difficulty: 2,
    estimatedMinutes: 25,
    tags: ['Value Noise', '双线性插值', '等高线色带', '迷彩纹理'],
    source: { label: 'B站 Hankz__ · Shader 解析 06｜流动迷彩', url: BILIBILI_COLLECTION_URL },
    description:
      '正式迈入程序化噪声的大门！手写 2D Value Noise（双线性平滑插值），叠加两层不同频率并随时间流动，再用阶梯式 smoothstep 将连续灰度切分为有机流动的战术/潮流迷彩斑块。',
    concepts: [
      '手写 Value Noise：对网格 4 个顶点哈希值做 Hermite 曲线 u = f*f*(3.0 - 2.0*f) 双线性插值',
      '多频率叠加（简化版 FBM）产生自然的大块轮廓与边缘细节',
      '通过多个阈值 smoothstep(t - aa, t + aa, n) 映射为 4 种迷彩色带'
    ],
    steps: [
      '实现 hash21 与 2D valueNoise(vec2 p) 函数，先输出灰度图确认噪声是否平滑无方格感。',
      '构造流动噪声场：叠加低频主体噪声与中频扰动噪声，并加入 iTime 漂移。',
      '设置 3 个高度阈值（如 0.36、0.54、0.70），使用窄过渡的 smoothstep 切分出 4 层有机色块。',
      '搭配高级迷彩色板（深橄榄、军绿、卡其沙、炭黑）并加上细微的布料编织颗粒感。'
    ],
    hints: [
      'Value Noise 四角插值：mix(mix(a, b, u.x), mix(c, d, u.x), u.y)，其中 u = f * f * (3.0 - 2.0 * f)。',
      '为了避免斑块单调平移，可以让第二层噪声按垂直或旋转方向流动，或用一层噪声去微偏另一层的 UV！',
      '色带切分时 smoothstep(0.45, 0.465, n) 既保留迷彩利落的硬边缘，又不会产生像素锯齿。'
    ],
    bonus: '尝试把颜色换成“熔岩迷彩”或“极地雪地迷彩”，并在色块边界描上一条发光等高线。',
    starterCode: `// Day 06: 流动迷彩 (Flowing Camouflage)
// 目标：手写 2D Value Noise，并用多层阈值色带渲染有机流动的迷彩图案

float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

// TODO 1: 补全 2D Value Noise 函数（四角哈希 + Hermite 平滑双线性插值）
float noise(vec2 p) {
    return 0.5;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 2: 叠加多层随时间流动的噪声
    float n = noise(uv * 4.0);

    // TODO 3: 用多个阈值 smoothstep 切分 4 色迷彩斑块
    vec3 col = vec3(n);

    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 06: 流动迷彩 (Flowing Camouflage)
float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = hash21(i + vec2(0.0, 0.0));
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.55;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
        v += amp * noise(p);
        p = m * p * 1.95 + vec2(1.7, 9.2);
        amp *= 0.48;
    }
    return v;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    vec2 p = uv * 3.4;

    // 轻微域扭曲，让迷彩斑块有缓慢蠕动与流动感
    vec2 q = vec2(
        fbm(p + vec2(0.0, iTime * 0.14)),
        fbm(p + vec2(5.2, -iTime * 0.11))
    );
    float n = fbm(p + q * 1.35 + vec2(iTime * 0.08, 0.0));

    // 四层迷彩色板
    vec3 cDark  = vec3(0.11, 0.13, 0.11);
    vec3 cOlive = vec3(0.24, 0.31, 0.21);
    vec3 cMoss  = vec3(0.41, 0.48, 0.30);
    vec3 cSand  = vec3(0.73, 0.68, 0.52);

    float aa = 0.012;
    vec3 col = cDark;
    col = mix(col, cOlive, smoothstep(0.42 - aa, 0.42 + aa, n));
    col = mix(col, cMoss,  smoothstep(0.56 - aa, 0.56 + aa, n));
    col = mix(col, cSand,  smoothstep(0.69 - aa, 0.69 + aa, n));

    // 细微织物斜纹质感
    float weave = 0.96 + 0.04 * sin((fragCoord.x + fragCoord.y) * 1.5);
    col *= weave;

    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 7,
    day: 'Day 07',
    slug: 'wood-grain-flow',
    title: '木纹流线',
    subtitle: 'Wood Grain & Domain Warping',
    chapter: 2,
    difficulty: 2,
    estimatedMinutes: 25,
    tags: ['FBM', '域扭曲', '年轮条纹', '程序化材质'],
    source: { label: 'B站 Hankz__ · Shader 解析 07｜木纹流线', url: BILIBILI_COLLECTION_URL },
    description:
      '体验“域扭曲 (Domain Warping)”的魔力！通过拉长 UV 比例并用 FBM 噪声扭曲同心圆/平行线的采样空间，就能从纯数学中长出逼真的原木年轮、树节与丝滑流动的木纹肌理。',
    concepts: [
      '各向异性缩放：将 uv.x 与 uv.y 按 1:6 等比例拉长，形成天然木纤维走向',
      '域扭曲：rings = fract(d * freq + fbm(p) * warp)',
      '利用平滑锯齿波模拟树木早材（浅色宽）与晚材（深色窄）的生长环'
    ],
    steps: [
      '将 UV 做非均匀缩放（横向压缩、纵向拉长），模拟木材切面纤维方向。',
      '用低频 FBM 计算空间偏移，对坐标长度或横坐标进行域扭曲，并加入局部“树节”涡旋。',
      '对扭曲后的标量场取 fract() 或 sin() 形成重复年轮条纹，用 pow/smoothstep 调整深浅纹比例。',
      '叠加细高频纤维噪点与柔和光影，映射为温暖的胡桃木 / 橡木色板。'
    ],
    hints: [
      '非对称年轮波纹：float g = fract(val); float ring = smoothstep(0.0, 0.18, g) * smoothstep(1.0, 0.72, g); 这样深色边界更清晰自然！',
      '木纹流动感可以在 FBM 坐标中缓慢加入 iTime * 0.12，像流动的丝绸木纹。',
      '树节效果可以通过在某一点 knotPos 附近对坐标叠加径向排斥偏移实现。'
    ],
    bonus: '尝试把配色改成大理石（白底+金灰脉络）或流体丝绸（暗蓝+金色流线），体会同一数学结构的百变能力！',
    starterCode: `// Day 07: 木纹流线 (Wood Grain & Domain Warping)
// 目标：用各向异性缩放 + FBM 域扭曲生成自然流动的木纹年轮与木纤维肌理

float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 1: 拉伸坐标比例，并用多层噪声做域扭曲
    // TODO 2: 利用 fract / sin 生成不对称宽窄年轮条纹
    // TODO 3: 映射深浅胡桃木色板并叠加细微木纤维噪点

    vec3 col = vec3(0.4, 0.25, 0.15);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 07: 木纹流线 (Wood Grain & Domain Warping)
float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = p * 2.05 + vec2(13.1, 7.7);
        a *= 0.5;
    }
    return v;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 拉伸坐标形成纵向木纹趋势
    vec2 p = vec2(uv.x * 5.0, uv.y * 1.15);

    // 树节局部扭曲
    vec2 knotPos = vec2(0.45, 0.05);
    vec2 dk = p - knotPos;
    float kDist = length(dk * vec2(1.0, 2.2));
    p += normalize(dk + 1e-4) * exp(-kDist * 2.6) * 0.45;

    // FBM 域扭曲 + 缓慢优雅流动
    float warp = fbm(p * vec2(0.9, 1.6) + vec2(0.0, -iTime * 0.12));
    float ringsCoord = length(p * vec2(1.0, 0.22) + vec2(1.2, 0.0)) * 5.2 + warp * 3.8;

    // 不对称年轮轮廓（窄暗边 + 宽亮面）
    float f = fract(ringsCoord);
    float ring = smoothstep(0.0, 0.16, f) * smoothstep(1.0, 0.78, f);
    float fineGrain = noise(vec2(uv.x * 95.0 + warp * 12.0, uv.y * 14.0));

    // 胡桃木色板
    vec3 darkWood  = vec3(0.16, 0.08, 0.04);
    vec3 midWood   = vec3(0.46, 0.25, 0.12);
    vec3 lightWood = vec3(0.73, 0.48, 0.25);

    vec3 col = mix(darkWood, midWood, ring);
    col = mix(col, lightWood, pow(ring, 2.5) * 0.65);
    col *= 0.88 + 0.22 * fineGrain;

    // 柔和斜向光照与微暗角
    float light = 0.85 + 0.25 * (1.0 - length(uv - vec2(-0.15, 0.15)));
    col *= light;

    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 8,
    day: 'Day 08',
    slug: 'cartoon-fire',
    title: '卡通火焰',
    subtitle: 'Stylized Toon Fire & Shape Erosion',
    chapter: 2,
    difficulty: 2,
    estimatedMinutes: 30,
    tags: ['UV滚动', '形状遮罩', '噪声侵蚀', '卡通色阶'],
    source: { label: 'B站 Hankz__ · Shader 解析 08｜卡通火焰', url: BILIBILI_COLLECTION_URL },
    description:
      '拆解游戏特效中最经典的“卡通火焰”公式：基础水滴形火焰遮罩 − 向上滚动的 FBM 噪声 = 跃动的火舌！再通过多层硬边阈值切分出白芯、亮黄、暖橙与暗红描边，极具二次元/风格化质感。',
    concepts: [
      '向上流动视觉：对噪声采样坐标减去 vec2(0.0, iTime * speed)',
      '火焰密度场 = 基础轮廓距离衰减 − 噪声扰动（顶部扰动强，底部稳固）',
      '风格化分层着色：用多组窄 smoothstep 取代连续渐变，呈现赛璐璐色块'
    ],
    steps: [
      '构造底部圆润、顶部收尖的水滴形火焰基础遮罩 mask（越靠上越窄）。',
      '采样向上滚动的 FBM 噪声，并让噪声随高度 y 增大权重（火苗根部稳、火尖飘逸摆动）。',
      '计算火焰强度字段 flame = mask - noise * strength，并用不同阈值切分外焰（红）、中焰（橙）、内焰（黄）与炽白火芯。',
      '在火焰周围添加暖色环境辉光与几颗向上飘飞的小火星。'
    ],
    hints: [
      '水滴形收窄技巧：把横向坐标乘以随 y 增大的系数，如 p.x *= 1.0 + max(0.0, p.y + 0.2) * 1.4;',
      '火焰摇曳：给 p.x 加上 sin(p.y * 5.0 - iTime * 4.0) * 0.05 * smoothstep(-0.3, 0.4, p.y)。',
      '分层色阶示例：float outer = smoothstep(0.18, 0.21, flame); float mid = smoothstep(0.38, 0.41, flame); float core = smoothstep(0.62, 0.65, flame);'
    ],
    bonus: '把火焰改成幽灵鬼火（青蓝/紫配色），或者制作一个可以调节风向吹偏火焰的交互效果！',
    starterCode: `// Day 08: 卡通火焰 (Cartoon Stylized Fire)
// 目标：通过火焰轮廓遮罩 + 向上滚动噪声侵蚀 + 卡通硬边色阶，绘制风格化火焰

float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    vec3 col = vec3(0.05, 0.03, 0.06);

    // TODO 1: 构建底部圆润、顶部渐窄的火焰轮廓密度场
    // TODO 2: 叠加向上滚动的多层噪声侵蚀火舌边缘
    // TODO 3: 用多层硬边 smoothstep 切分红/橙/黄/白卡通色阶

    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 08: 卡通火焰 (Cartoon Stylized Fire)
float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = p * 2.02 + vec2(4.3, 1.7);
        a *= 0.5;
    }
    return v;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    vec2 p = uv + vec2(0.0, 0.16);

    // 随高度增加轻微左右摇曳
    float h = clamp(p.y + 0.15, 0.0, 1.0);
    p.x += sin(p.y * 6.5 - iTime * 5.2) * 0.045 * h;

    // 水滴状火焰轮廓：越往上越收窄
    vec2 q = p;
    q.x *= 1.35 + h * 1.6;
    q.y *= 0.85;
    float shape = 1.0 - length(q) * 2.15;

    // 向上滚动的湍流噪声侵蚀
    float n1 = fbm(vec2(p.x * 4.5, p.y * 3.6 - iTime * 2.6));
    float n2 = fbm(vec2(p.x * 8.5, p.y * 7.0 - iTime * 4.2));
    float erosion = (n1 * 0.7 + n2 * 0.3) * (0.35 + 0.85 * h);

    float flame = shape - erosion + 0.45;

    // 暗夜暖光背景
    vec3 col = vec3(0.06, 0.03, 0.07);
    col += vec3(0.45, 0.12, 0.04) * exp(-length(p - vec2(0.0, 0.08)) * 3.2);

    // 卡通硬边多层色阶
    float aa = 0.014;
    float maskOuter = smoothstep(0.18 - aa, 0.18 + aa, flame);
    float maskMid   = smoothstep(0.36 - aa, 0.36 + aa, flame);
    float maskInner = smoothstep(0.55 - aa, 0.55 + aa, flame);
    float maskCore  = smoothstep(0.74 - aa, 0.74 + aa, flame);

    vec3 cRed    = vec3(0.88, 0.17, 0.10);
    vec3 cOrange = vec3(1.00, 0.48, 0.08);
    vec3 cYellow = vec3(1.00, 0.86, 0.22);
    vec3 cWhite  = vec3(1.00, 0.98, 0.85);

    col = mix(col, cRed,    maskOuter);
    col = mix(col, cOrange, maskMid);
    col = mix(col, cYellow, maskInner);
    col = mix(col, cWhite,  maskCore);

    // 上升小火星
    for (int i = 0; i < 6; i++) {
        float fi = float(i);
        float t = fract(iTime * (0.35 + 0.08 * fi) + fi * 0.19);
        vec2 sp = vec2(sin(fi * 4.1 + t * 5.0) * (0.12 + 0.08 * t), -0.15 + t * 0.72);
        float dSpark = length(p - sp);
        float spark = smoothstep(0.014 * (1.0 - t), 0.004, dSpark) * (1.0 - t);
        col += vec3(1.0, 0.78, 0.3) * spark * 1.4;
    }

    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 9,
    day: 'Day 09',
    slug: 'water-ripples',
    title: '水波扭曲',
    subtitle: 'Water Ripples, Gradient Normal & Refraction',
    chapter: 2,
    difficulty: 2,
    estimatedMinutes: 30,
    tags: ['高度场', '有限差分法线', 'UV折射', '镜面高光'],
    source: { label: 'B站 Hankz__ · Shader 解析 09｜水波扭曲', url: BILIBILI_COLLECTION_URL },
    description:
      '学会用数学高度场模拟水面折射！叠加多组同心圆雨滴涟漪与微风波纹，用有限差分求出每一点的水面法线，再用该法线偏移背景 UV 实现逼真的水底折射扭曲与水面高光反射。',
    concepts: [
      '水面高度函数 height(p)：多个扩散波源 sin(dist * freq - iTime * speed) * exp(-dist * decay)',
      '数值梯度求法线：normal = normalize(vec3(hL - hR, hD - hU, 2.0 * eps))',
      '利用 normal.xy 偏移水底采样坐标实现折射，结合 dot(normal, halfVec) 生成晶莹水光'
    ],
    steps: [
      '先绘制一个清晰的程序化水底背景（如泳池瓷砖网格），方便直观观察折射变形。',
      '编写 height(vec2 p) 函数，叠加周期性落下的多处圆形扩散涟漪与柔和斜向波浪。',
      '对 p 做微小偏移 ±eps 计算梯度，构造三维水面法线 normal。',
      '用 normal.xy * strength 偏移瓷砖 UV，再叠加来自右上方的 Blinn-Phong 镜面高光与清透水蓝染色。'
    ],
    hints: [
      '单个扩散涟漪的生命周期可以用 float t = fract(iTime * 0.35 + seed); 半径 r = t * 0.65; 让波环只在 d 接近 r 处出现：exp(-abs(d - r) * 18.0) * (1.0 - t)。',
      '有限差分求偏导：vec2 e = vec2(0.004, 0.0); vec3 n = normalize(vec3(height(p - e.xy) - height(p + e.xy), height(p - e.yx) - height(p + e.yx), 0.05));',
      '高光计算：float spec = pow(max(dot(n, normalize(vec3(0.4, 0.6, 1.0))), 0.0), 48.0);'
    ],
    bonus: '接入 iMouse，让鼠标点击/划过水面的位置实时激起一圈圈涟漪！',
    starterCode: `// Day 09: 水波扭曲 (Water Ripples & Refraction)
// 目标：构建水面高度场 -> 差分求法线 -> 折射水底瓷砖 + 水面镜面高光

float waterHeight(vec2 p) {
    // TODO 1: 叠加多个同心圆扩散涟漪与基础水波
    return 0.0;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 2: 用有限差分法计算水面梯度与法线 normal

    // TODO 3: 用 normal.xy 偏移背景瓷砖 UV，并叠加镜面高光与清澈水色调
    vec2 tile = fract(uv * 8.0);
    float border = smoothstep(0.04, 0.07, tile.x) * smoothstep(0.04, 0.07, tile.y);
    vec3 col = mix(vec3(0.08, 0.35, 0.52), vec3(0.18, 0.65, 0.82), border);

    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 09: 水波扭曲 (Water Ripples & Refraction)
float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

float waterHeight(vec2 p) {
    float h = 0.0;
    // 基础柔和微风波纹
    h += sin(p.x * 11.0 + iTime * 1.8) * cos(p.y * 9.0 - iTime * 1.4) * 0.008;
    h += sin((p.x + p.y) * 16.0 - iTime * 2.5) * 0.004;

    // 4 组周期扩散水滴涟漪
    for (int i = 0; i < 4; i++) {
        float fi = float(i);
        float cycle = floor(iTime * 0.45 + fi * 0.25);
        float t = fract(iTime * 0.45 + fi * 0.25);
        vec2 center = vec2(
            hash21(vec2(cycle, fi * 7.1)) - 0.5,
            hash21(vec2(fi * 3.7, cycle + 1.3)) - 0.5
        ) * vec2(1.1, 0.72);

        float d = length(p - center);
        float waveR = t * 0.65;
        float env = exp(-abs(d - waveR) * 16.0) * (1.0 - t);
        h += sin((d - waveR) * 48.0) * env * 0.028;
    }

    // 鼠标互动波纹
    if (iMouse.z > 0.0) {
        vec2 m = (iMouse.xy - 0.5 * iResolution.xy) / iResolution.y;
        float dm = length(p - m);
        h += sin(dm * 42.0 - iTime * 8.0) * exp(-dm * 6.0) * 0.03;
    }
    return h;
}

vec3 poolTiles(vec2 uv) {
    vec2 g = fract(uv * 7.0);
    vec2 id = floor(uv * 7.0);
    float grout = smoothstep(0.04, 0.075, g.x) * smoothstep(0.04, 0.075, g.y)
                * smoothstep(0.04, 0.075, 1.0 - g.x) * smoothstep(0.04, 0.075, 1.0 - g.y);
    float tint = hash21(id);
    vec3 tileCol = mix(vec3(0.10, 0.56, 0.76), vec3(0.18, 0.74, 0.88), tint);
    return mix(vec3(0.06, 0.28, 0.42), tileCol, grout);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 有限差分求水面法线
    vec2 e = vec2(0.004, 0.0);
    float hL = waterHeight(uv - e.xy);
    float hR = waterHeight(uv + e.xy);
    float hD = waterHeight(uv - e.yx);
    float hU = waterHeight(uv + e.yx);
    vec3 normal = normalize(vec3(hL - hR, hD - hU, 0.055));

    // 水底折射采样 + 轻微色散
    vec2 refractUv = uv + normal.xy * 0.14;
    vec3 col;
    col.r = poolTiles(refractUv + normal.xy * 0.012).r;
    col.g = poolTiles(refractUv).g;
    col.b = poolTiles(refractUv - normal.xy * 0.012).b;

    // 水面镜面高光与环境微光
    vec3 lightDir = normalize(vec3(0.45, 0.65, 0.9));
    float spec = pow(max(dot(normal, lightDir), 0.0), 56.0);
    float caustic = pow(max(0.0, normal.z), 4.0);
    col *= 0.88 + 0.18 * caustic;
    col += vec3(0.85, 0.96, 1.0) * spec * 1.1;

    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 10,
    day: 'Day 10',
    slug: 'burning-dissolve',
    title: '燃烧溶解',
    subtitle: 'Burning Dissolve Edge & Embers',
    chapter: 2,
    difficulty: 2,
    estimatedMinutes: 30,
    tags: ['噪声阈值', '燃烧边缘带', '灰烬过渡', '游戏消融特效'],
    source: { label: 'B站 Hankz__ · Shader 解析 10｜燃烧溶解', url: BILIBILI_COLLECTION_URL },
    description:
      '游戏中怪物死亡、卡片化灰、传送消散的王牌特效！利用 FBM 噪声图与动态阈值 progress 进行比较，在溶解临界带绘制碳化黑边、炽热橙红余烬线与金色高亮火边。',
    concepts: [
      '溶解核心判据：float edge = noiseVal - progress;',
      'edge > 0 为未燃烧表面，edge ∈ [0, burnWidth] 为灼热火边，edge < 0 为已燃尽镂空',
      '在未燃区与火边之间叠加一圈焦黑碳化带，瞬间提升真实烧灼质感'
    ],
    steps: [
      '先绘制一张待燃烧的目标卡片或羊皮纸纹理（圆角矩形 SDF + 纹路）。',
      '构造周期性往复的燃烧进度 progress，结合方向渐变（如从左下角向右上角蔓延）与 FBM 噪声得到溶解场 d = n - progress。',
      '用 d < 0 裁切掉已烧毁部分，露出背后深邃虚空；在 d ∈ [0, 0.06] 绘制白黄→橙红炽热燃烧线。',
      '在燃烧线内侧 [0.04, 0.14] 叠加焦黑碳化阴影，并在烧毁区域叠加飘散火星。'
    ],
    hints: [
      '方向性燃烧技巧：把溶解场设为 float field = fbm(uv * 5.0) * 0.55 + (uv.x + uv.y) * 0.35 + 0.5; 这样火焰会沿着斜对角自然推进！',
      '燃烧带遮罩：float burnLine = smoothstep(0.07, 0.0, d) * step(0.0, d);',
      '碳化暗边：float charMask = smoothstep(0.14, 0.03, d); 未燃表面乘以 mix(1.0, 0.25, charMask)。'
    ],
    bonus: '把燃烧颜色改成“赛博数字消融”（青蓝色像素块边界 + 扫描格网）！',
    starterCode: `// Day 10: 燃烧溶解 (Burning Dissolve Edge)
// 目标：用 FBM 噪声阈值裁剪图形，并在临界带渲染碳化黑边与炽热火焰边缘

float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 1: 绘制一张居中的羊皮纸/卡片，并计算其表面纹理
    // TODO 2: 结合 FBM 噪声与时间进度 progress 计算溶解距离 d = field - progress
    // TODO 3: 对 d < 0 裁剪镂空，在临界带叠加炽热火边与焦黑碳化过渡

    vec3 col = vec3(0.05, 0.05, 0.07);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 10: 燃烧溶解 (Burning Dissolve Edge)
float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) {
        v += a * noise(p);
        p = p * 2.04 + vec2(7.1, 3.3);
        a *= 0.5;
    }
    return v;
}

float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 深色背景
    vec3 bg = mix(vec3(0.03, 0.03, 0.05), vec3(0.09, 0.05, 0.06), 0.5 - uv.y);

    // 待溶解的符文羊皮纸卡片
    float cardD = sdRoundBox(uv, vec2(0.32, 0.39), 0.035);
    float cardMask = smoothstep(0.005, -0.005, cardD);

    // 卡片表面纹理（纸纹 + 几何金框）
    float paperNoise = fbm(uv * 16.0);
    vec3 paperCol = mix(vec3(0.72, 0.61, 0.45), vec3(0.86, 0.77, 0.60), paperNoise);
    float innerFrame = smoothstep(0.008, 0.002, abs(sdRoundBox(uv, vec2(0.26, 0.33), 0.02)));
    float centerSigil = smoothstep(0.008, 0.002, abs(length(uv) - 0.13))
                      + smoothstep(0.007, 0.002, abs(length(uv) - 0.09));
    paperCol = mix(paperCol, vec3(0.45, 0.25, 0.14), clamp(innerFrame + centerSigil, 0.0, 1.0) * 0.8);

    // 溶解场：斜向推进 + 多层 FBM 噪声
    float progress = 0.5 + 0.52 * sin(iTime * 0.75 - 1.2);
    float n = fbm(uv * 6.5 + vec2(1.4, -0.8));
    float dirGrad = (uv.x * 0.5 + uv.y * 0.6 + 0.45);
    float dissolveField = n * 0.55 + dirGrad * 0.55;
    float d = dissolveField - progress * 1.15;

    // 碳化焦黑带 + 炽热燃烧边
    float alive = smoothstep(0.0, 0.012, d);
    float charBand = smoothstep(0.14, 0.025, d);
    vec3 surface = paperCol * mix(1.0, 0.16, charBand);

    float burnOuter = smoothstep(0.085, 0.0, abs(d - 0.012));
    float burnCore  = smoothstep(0.028, 0.0, abs(d - 0.005));
    vec3 emberCol = vec3(1.0, 0.22, 0.02) * burnOuter * 1.9 + vec3(1.0, 0.92, 0.55) * burnCore * 2.4;

    // 最终合成（只在卡片区域内燃烧）
    vec3 col = mix(bg, surface, cardMask * alive);
    col += emberCol * smoothstep(0.03, -0.01, cardD);

    // 燃尽后的飘浮火星
    float sparkN = noise(vec2(uv.x * 38.0, uv.y * 38.0 - iTime * 5.0));
    float sparkZone = smoothstep(-0.22, -0.01, d) * smoothstep(0.02, -0.02, d);
    float sparks = smoothstep(0.82, 0.95, sparkN) * sparkZone * cardMask;
    col += vec3(1.0, 0.55, 0.12) * sparks * 2.5;

    col = 1.0 - exp(-col * 1.2);
    fragColor = vec4(col, 1.0);
}`
  }
];
