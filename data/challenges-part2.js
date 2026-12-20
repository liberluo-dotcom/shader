// Days 11 - 20: Chapter 2 Part B + Chapter 3 (VFX & Atmosphere) + Chapter 4 Part A (2D SDF & Lighting)
import { BILIBILI_COLLECTION_URL } from './chapters.js';

export const CHALLENGES_PART2 = [
  {
    id: 11,
    day: 'Day 11',
    slug: 'pool-caustics',
    title: '池底光斑',
    subtitle: 'Voronoi Pool Caustics & Interference',
    chapter: 2,
    difficulty: 2,
    estimatedMinutes: 30,
    tags: ['Voronoi细胞', '次近距离差', '水底焦散', '双层干涉'],
    source: { label: 'B站 Hankz__ · Shader 解析 11｜池底光斑', url: BILIBILI_COLLECTION_URL },
    description:
      '泳池底部波光粼粼的亮白色光网是怎么用数学生成的？使用 Voronoi（泰森多边形 / Worley 噪声）计算像素到最近特征点距离 d1，并利用两层反向流动的 Voronoi 晶胞边界叠加出如梦幻般的阳光水底焦散！',
    concepts: [
      'Voronoi 噪声：在 3×3 邻域中每个格子放一个动态移动的特征点，寻找最小距离 d1（与次小距离 d2）',
      '焦散亮网的两种经典写法：pow(d1, 3.5) 提亮脊线，或用 d2 - d1 精准勾勒多边形亮边',
      '双层不同频率与相位错开的焦散相乘/相加，再加上轻微 RGB 色散，质感立刻逼近电影级'
    ],
    steps: [
      '编写 voronoi(vec2 p, float t)：对 3×3 邻域内做圆周运动的随机特征点求最小距离 d1 与次小距离 d2。',
      '利用平滑指数函数 exp(-(d2 - d1) * 14.0) 或 pow(d1, 3.0) 提取亮网纹路。',
      '叠加两层不同缩放与流动方向的焦散层，让光网呈现动态汇聚与分离。',
      '对 R/G/B 通道做轻微的坐标色散偏移，叠加澄澈泳池浅蓝渐变底色。'
    ],
    hints: [
      '特征点圆周运动：vec2 pt = 0.5 + 0.42 * sin(t + 6.2831 * hash22(id + offs)); 保证点永不越界且运动丝滑。',
      '想同时拿到 d1 和 d2：if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }',
      '色散小技巧：分别采样 caustics(uv + vec2(0.006, 0.0))、caustics(uv)、caustics(uv - vec2(0.006, 0.0)) 作为 RGB 三通道！'
    ],
    bonus: '结合 Day 09 的泳池瓷砖底图，让焦散光网投射在随波轻微晃动的瓷砖上。',
    starterCode: `// Day 11: 池底光斑 (Voronoi Pool Caustics)
// 目标：实现动态 Voronoi 噪声，利用晶胞边界干涉与 RGB 色散渲染池底阳光焦散

vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}

// TODO 1: 实现 voronoi(uv) 函数，遍历 3x3 邻域计算最近距离 d1 与次近距离 d2
float voronoiEdge(vec2 uv) {
    return 0.0;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 2: 叠加双层反向流动的 Voronoi 光网，并添加微弱色散
    vec3 col = vec3(0.05, 0.32, 0.55);

    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 11: 池底光斑 (Voronoi Pool Caustics)
vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}

float voronoiCaustic(vec2 uv, float t) {
    vec2 n = floor(uv);
    vec2 f = fract(uv);

    float d1 = 8.0;
    float d2 = 8.0;

    for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash22(n + g);
            o = 0.5 + 0.42 * sin(t + 6.28318 * o);
            vec2 r = g + o - f;
            float d = length(r);
            if (d < d1) {
                d2 = d1;
                d1 = d;
            } else if (d < d2) {
                d2 = d;
            }
        }
    }
    float ridge = exp(-(d2 - d1) * 11.0);
    float cell = pow(clamp(d1, 0.0, 1.0), 3.2);
    return ridge * 0.7 + cell * 0.55;
}

float causticLayer(vec2 uv) {
    float c1 = voronoiCaustic(uv * 5.0 + vec2(iTime * 0.16, -iTime * 0.10), iTime * 1.1);
    float c2 = voronoiCaustic(uv * 7.2 - vec2(iTime * 0.12, iTime * 0.15) + 3.1, iTime * 1.45 + 1.7);
    return pow(clamp((c1 + c2) * 0.62, 0.0, 1.5), 1.9);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 轻微水波扭曲
    vec2 wUv = uv + 0.015 * vec2(sin(uv.y * 8.0 + iTime), cos(uv.x * 7.0 - iTime * 0.8));

    // 水底深浅渐变背景
    vec3 col = mix(vec3(0.02, 0.24, 0.44), vec3(0.07, 0.46, 0.68), uv.y + 0.55);

    // 柔和焦散色散偏移
    vec2 disp = vec2(0.008, 0.004);
    vec3 caustics;
    caustics.r = causticLayer(wUv + disp);
    caustics.g = causticLayer(wUv);
    caustics.b = causticLayer(wUv - disp);

    // 中心聚光衰减，增强水下氛围
    float spot = 1.15 - 0.45 * length(uv);
    col += caustics * vec3(0.55, 0.92, 1.0) * 0.95 * spot;
    col = 1.0 - exp(-col * 1.25);

    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 12,
    day: 'Day 12',
    slug: 'lightning-bolt',
    title: '闪电光带',
    subtitle: 'Electric Lightning Bolt & FBM Arc',
    chapter: 3,
    difficulty: 3,
    estimatedMinutes: 30,
    tags: ['1D FBM', '电弧抖动', '反比例发光', '多分支闪电'],
    source: { label: 'B站 Hankz__ · Shader 解析 12｜闪电光带', url: BILIBILI_COLLECTION_URL },
    description:
      '用 1D FBM 噪声折弯一条直线，再用强反比例辉光点亮它！学习如何让闪电两端锚定在正负电极上、中间剧烈高频劈裂抖动，并叠加多道电弧与高压电蓝紫辉光。',
    concepts: [
      '线段距离折弯：d = abs(uv.y - fbm1D(uv.x * freq, time) * amp * envelope)',
      '端点锚定包络：envelope = sin(clamp((uv.x + 0.65) / 1.3, 0.0, 1.0) * π) 保证闪电精准击中两极',
      '高压电弧质感：高频窄核 (0.004 / d) + 蓝紫宽光晕 (0.04 / d) + 随机闪烁脉冲'
    ],
    steps: [
      '实现 1D/2D 快速 FBM，沿横坐标 uv.x 采样并随时间高速推进产生折线感。',
      '构造两端为 0、中间为 1 的包络函数，将闪电起点和终点精准锁在左右两个电极球上。',
      '计算像素到折弯曲线的垂直距离 d，利用 pow(thickness / (d + eps), 1.4) 渲染耀眼白芯与电蓝光晕。',
      '用循环叠加 3~4 道不同振幅与相位的细分支电弧，再点亮左右两端的电极能量球。'
    ],
    hints: [
      '如果想让闪电具有“咔嚓”尖锐折角，可以把 FBM 中的噪声改为三角波或 1.0 - abs(noise * 2.0 - 1.0)（Ridged Noise）！',
      '两端限制长度：只在线段横坐标范围 [-0.6, 0.6] 内渲染，可以用 vec2 clamped = vec2(clamp(uv.x, -0.6, 0.6), yOffset); float d = length(uv - clamped); 避免电极外拖尾！',
      '加一点周期性高压闪频 flicker = 0.8 + 0.25 * sin(iTime * 37.0) * cos(iTime * 19.0) 会非常真实！'
    ],
    bonus: '让右端电极跟随鼠标 iMouse，拖动鼠标实时拉扯高压电弧！',
    starterCode: `// Day 12: 闪电光带 (Electric Lightning Bolt)
// 目标：使用 FBM 折弯直线 + 端点锚定包络 + 多层电弧辉光绘制高压闪电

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
    vec3 col = vec3(0.015, 0.02, 0.05);

    // TODO 1: 计算两端电极之间的 FBM 偏移量（乘以端点为 0 的包络）
    // TODO 2: 计算到电弧的距离 d，叠加高亮白芯与蓝紫辉光
    // TODO 3: 循环叠加多道电弧并点亮两端电极

    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 12: 闪电光带 (Electric Lightning Bolt)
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
        v += a * (noise(p) * 2.0 - 1.0);
        p = p * 2.18 + vec2(3.7, 9.1);
        a *= 0.5;
    }
    return v;
}

float bolt(vec2 uv, float span, float seed, float amp, float thickness) {
    float t = clamp((uv.x + span) / (2.0 * span), 0.0, 1.0);
    float env = sin(t * 3.14159265);
    float jitter = fbm(vec2(uv.x * 4.2 + seed * 7.3, iTime * 3.8 + seed * 11.1));
    float y = jitter * amp * env;

    vec2 closest = vec2(clamp(uv.x, -span, span), y);
    float d = length(uv - closest);
    return pow(thickness / (d + 0.0025), 1.35);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 暗蓝紫高压背景
    vec3 col = vec3(0.015, 0.02, 0.055);
    float span = 0.62;

    float flicker = 0.85 + 0.2 * sin(iTime * 31.0) * cos(iTime * 17.0);

    // 主电弧 + 3 条细分支电弧
    vec3 electric = vec3(0.0);
    for (int i = 0; i < 4; i++) {
        float fi = float(i);
        float isMain = (i == 0) ? 1.0 : 0.45;
        float amp = mix(0.18, 0.30, fi / 3.0);
        float thick = mix(0.011, 0.0045, fi / 3.0);
        float g = bolt(uv, span, fi * 1.9 + 0.4, amp, thick);
        vec3 arcTint = mix(vec3(0.32, 0.68, 1.0), vec3(0.68, 0.42, 1.0), fi / 3.0);
        electric += arcTint * g * isMain * 0.55;
        electric += vec3(0.92, 0.97, 1.0) * pow(g * 0.35, 2.2) * isMain;
    }

    col += electric * flicker;

    // 左右两个电极能量核心
    for (int s = -1; s <= 1; s += 2) {
        vec2 node = vec2(float(s) * span, 0.0);
        float dn = length(uv - node);
        col += vec3(0.35, 0.72, 1.0) * (0.025 / (dn + 0.015)) * flicker;
        col += vec3(1.0) * smoothstep(0.032, 0.012, dn);
    }

    col = 1.0 - exp(-col * 1.15);
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 13,
    day: 'Day 13',
    slug: 'energy-vortex',
    title: '能量旋涡',
    subtitle: 'Polar Energy Vortex & Singularity',
    chapter: 3,
    difficulty: 3,
    estimatedMinutes: 30,
    tags: ['极坐标扭曲', '螺旋吸积', 'FBM流线', '黑洞能量核'],
    source: { label: 'B站 Hankz__ · Shader 解析 13｜能量旋涡', url: BILIBILI_COLLECTION_URL },
    description:
      '制作充满吸入感的传送门与奇点能量旋涡！通过对极角施加随半径 r 急剧增大的扭转 angle + k / (r + eps)，将普通的周期波纹与 FBM 噪声扭成高速旋转的螺旋能量流，再配以中心暗核与耀眼吸积环。',
    concepts: [
      '螺旋空间映射：swirlAngle = atan(uv.y, uv.x) + twist / (r + 0.12) - iTime * speed',
      '在极坐标空间采样噪声时，用 vec2(cos(a), sin(a)) 或无缝周期拼接避免 -π/+π 接缝',
      '中心奇点暗核 + 锐利亮边吸积环，强化三维吸力与层次对比'
    ],
    steps: [
      '将坐标转换为极坐标 (r, a)，构造随半径变小而加速弯曲的螺旋角 swirl。',
      '利用 log(r) - iTime * speed 制造源源不断被吸入中心的径向流动坐标。',
      '用多层旋转后的直角坐标采样 FBM，彻底消除极坐标接缝，生成炽热螺旋能量臂。',
      '叠加奇点暗核遮罩、耀眼事件视界亮环和围绕飞舞的能量粒子。'
    ],
    hints: [
      '极坐标采样最容易踩坑的是在 x 负半轴出现一条接缝！最优雅的无接缝解法：直接用旋转矩阵 rot(twist / (r + 0.15) - iTime) 旋转直角坐标 p，再对旋转后的 p 采样噪声！',
      '吸入动画：对半径用 fract 或 sin(log(r + 0.05) * 8.0 + iTime * 4.0) 叠加在旋臂上，视觉吸力极强。',
      '中心暗核用 smoothstep(0.08, 0.14, r) 挖黑，再在 r = 0.115 处叠一圈 exp(-abs(r - 0.115) * 45.0) 吸积亮环。'
    ],
    bonus: '尝试把配色切换为奇异博士金色火花传送门，或用鼠标控制旋涡中心位置！',
    starterCode: `// Day 13: 能量旋涡 (Energy Vortex Swirl)
// 目标：对坐标施加随半径增强的螺旋扭曲，结合 FBM 渲染奇点能量旋涡

mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    float r = length(uv);

    // TODO 1: 计算随半径增大的螺旋旋转矩阵，将 uv 扭曲成旋涡坐标
    // TODO 2: 结合多层噪声与径向吸入波纹生成能量旋臂
    // TODO 3: 添加中心暗核与高亮吸积光环

    vec3 col = vec3(0.02, 0.01, 0.05);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 13: 能量旋涡 (Energy Vortex Swirl)
mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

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
        p = rot(0.55) * p * 2.05 + vec2(3.2, 1.9);
        a *= 0.5;
    }
    return v;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    float r = length(uv);
    float a = atan(uv.y, uv.x);

    // 随半径变小急剧加速的螺旋扭转（无极坐标接缝）
    float swirlAngle = 2.6 / (r + 0.14) - iTime * 1.9;
    vec2 p = rot(swirlAngle) * uv;

    // 径向吸入相位与旋臂条纹
    float arms = sin(a * 4.0 + 7.0 / (r + 0.25) - iTime * 3.2) * 0.5 + 0.5;
    float n1 = fbm(p * 4.5 + vec2(0.0, iTime * 0.6));
    float n2 = fbm(rot(-iTime * 0.7) * p * 7.5);

    float energy = pow(clamp(n1 * 0.8 + n2 * 0.5 + arms * 0.35, 0.0, 1.4), 2.1);
    float radialFade = exp(-r * 2.6) * smoothstep(0.055, 0.13, r);

    // 深空背景
    vec3 col = vec3(0.015, 0.01, 0.04);

    // 紫蓝 -> 青白能量光谱
    vec3 cOuter = vec3(0.42, 0.12, 0.92);
    vec3 cMid   = vec3(0.12, 0.68, 1.00);
    vec3 cHot   = vec3(0.95, 0.98, 1.00);

    vec3 swirlCol = mix(cOuter, cMid, clamp(energy * 0.95, 0.0, 1.0));
    swirlCol = mix(swirlCol, cHot, smoothstep(0.65, 1.25, energy));
    col += swirlCol * energy * radialFade * 2.4;

    // 中心奇点黑核与炽热事件视界光环
    float hole = smoothstep(0.085, 0.108, r);
    col *= hole;
    float horizon = exp(-abs(r - 0.105) * 42.0);
    col += mix(cMid, cHot, 0.65) * horizon * (1.2 + 0.5 * n1);

    col = 1.0 - exp(-col * 1.15);
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 14,
    day: 'Day 14',
    slug: 'aurora-borealis',
    title: '极光光幕',
    subtitle: 'Aurora Borealis Sky Curtains',
    chapter: 3,
    difficulty: 3,
    estimatedMinutes: 35,
    tags: ['极光幕布', '垂向拉丝', '伪透视投影', '光谱融合'],
    source: { label: 'B站 Hankz__ · Shader 解析 14｜极光光幕', url: BILIBILI_COLLECTION_URL },
    description:
      '在冰岛夜空中舞动的梦幻极光！将多条起伏的波浪丝带做垂向积分拉丝，下沿锐利明亮呈翡翠绿，向上渐变为青蓝与梦幻紫红，再配上微弱繁星与雪山湖面倒影。',
    concepts: [
      '极光丝带原理：沿一条起伏曲线 y = wave(x, t) 向上做指数衰减，向下做陡峭截断',
      '垂向光柱细纹：叠加高频横向噪声模拟太阳风粒子沿地磁力线沉降的垂直条纹',
      '极光经典高度光谱：低空氧原子跃迁（翠绿）→ 中空（青蓝）→ 高空氮/氧（紫红）'
    ],
    steps: [
      '渲染深邃寒夜渐变天空与细小繁星。',
      '编写单层极光光幕函数 curtain(uv, offset, speed)：计算波浪底边高度、垂向渐淡包络以及竖向拉丝纹理。',
      '在循环中叠加 5~6 层不同深度和高度偏移的极光幕布，并按高度赋予绿→青→紫红渐变。',
      '在画面下方添加雪山剪影与平静冰湖的微弱水波倒影，完成绝美极地明信片！'
    ],
    hints: [
      '极光光幕的灵魂在于“底边清晰、顶边拉长羽化”：float dy = uv.y - baseLine; float mask = smoothstep(-0.02, 0.04, dy) * exp(-max(dy, 0.0) * 5.2);',
      '竖向拉丝纹理：只让高频噪声强烈依赖 uv.x 而弱依赖 uv.y，如 noise(vec2(uv.x * 16.0, uv.y * 1.8 - iTime * 0.3))！',
      '倒影超级简单：当 uv.y < -0.22 时把采样坐标沿地平线镜像，加上一点横向正弦波抖动并降低亮度即可！'
    ],
    bonus: '尝试把极光光幕改造成透视穹顶投影（用 uv.xz / uv.y 映射到高空云层平面）增强空间纵深感！',
    starterCode: `// Day 14: 极光光幕 (Aurora Borealis Curtains)
// 目标：叠加多层波浪形垂向拉丝极光幕布，呈现绿→青→紫红光谱与雪山湖面倒影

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

    // TODO 1: 绘制深邃极夜星空背景
    // TODO 2: 叠加多层带竖向拉丝纹理的极光光幕（下绿上紫红）
    // TODO 3: 添加远山剪影与下方湖面倒影

    vec3 col = vec3(0.01, 0.02, 0.06);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 14: 极光光幕 (Aurora Borealis Curtains)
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

vec3 auroraSky(vec2 uv) {
    // 寒夜星空底色
    vec3 col = mix(vec3(0.015, 0.04, 0.09), vec3(0.01, 0.015, 0.05), clamp(uv.y + 0.4, 0.0, 1.0));

    // 稀疏繁星
    vec2 sg = floor(uv * 52.0);
    vec2 sf = fract(uv * 52.0) - 0.5;
    float sn = hash21(sg);
    if (sn > 0.92) {
        float star = smoothstep(0.14, 0.02, length(sf)) * (0.6 + 0.4 * sin(iTime * 3.0 + sn * 50.0));
        col += vec3(0.75, 0.88, 1.0) * star * smoothstep(-0.15, 0.25, uv.y);
    }

    // 5 层起伏舞动的极光光幕
    vec3 aurora = vec3(0.0);
    for (int i = 0; i < 5; i++) {
        float fi = float(i);
        float t = iTime * (0.28 + 0.06 * fi) + fi * 1.7;
        float wave = 0.06 * sin(uv.x * (2.6 + fi * 0.7) + t)
                   + 0.04 * cos(uv.x * (5.2 - fi * 0.4) - t * 1.3);
        float baseH = -0.05 + fi * 0.055 + wave;
        float dy = uv.y - baseH;

        // 底部锐利明亮、顶部向上拉长羽化
        float vertical = smoothstep(-0.025, 0.045, dy) * exp(-max(dy, 0.0) * (5.0 - fi * 0.35));

        // 垂直磁力线拉丝纹路
        float rays = noise(vec2(uv.x * (11.0 + fi * 3.5) + sin(t * 0.5), dy * 1.4 - iTime * 0.25));
        float fineRays = noise(vec2(uv.x * 26.0 + fi * 5.0, dy * 2.2 - iTime * 0.4));
        float intensity = vertical * pow(rays * 0.65 + fineRays * 0.45, 1.5);

        // 高度光谱：底部翡翠绿 -> 中部青蓝 -> 顶部极光紫红
        vec3 cGreen  = vec3(0.12, 0.96, 0.58);
        vec3 cCyan   = vec3(0.10, 0.72, 0.92);
        vec3 cPurple = vec3(0.68, 0.22, 0.86);
        vec3 ribbonCol = mix(cGreen, cCyan, smoothstep(0.04, 0.22, dy));
        ribbonCol = mix(ribbonCol, cPurple, smoothstep(0.18, 0.42, dy));

        aurora += ribbonCol * intensity * (0.48 - fi * 0.05);
    }

    col += aurora;
    return col;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    float horizon = -0.22;

    vec3 col;
    if (uv.y >= horizon) {
        col = auroraSky(uv);
        // 远山雪峰剪影
        float mtn = horizon + 0.075 * noise(vec2(uv.x * 4.5 + 1.2, 2.0))
                  + 0.04 * abs(sin(uv.x * 3.2 - 0.5));
        col = mix(col, vec3(0.015, 0.025, 0.045), smoothstep(mtn + 0.004, mtn - 0.004, uv.y));
    } else {
        // 平静冰湖微波倒影
        float distDown = horizon - uv.y;
        vec2 refUv = vec2(uv.x, horizon + distDown * 1.1);
        refUv.x += sin(distDown * 95.0 - iTime * 2.4) * 0.014 * (0.4 + distDown * 3.0);
        col = auroraSky(refUv) * (0.58 - distDown * 0.55);
        col += vec3(0.02, 0.06, 0.09) * 0.4;
    }

    col = 1.0 - exp(-col * 1.25);
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 15,
    day: 'Day 15',
    slug: 'fire-trail',
    title: '火焰拖尾',
    subtitle: 'Fire Trail, Motion Lag & Ribbon SDF',
    chapter: 3,
    difficulty: 3,
    estimatedMinutes: 35,
    tags: ['轨迹采样', '时间延迟', '胶囊段SDF', '湍流焰尾'],
    source: { label: 'B站 Hankz__ · Shader 解析 23｜火焰拖尾', url: BILIBILI_COLLECTION_URL },
    description:
      '不需要多 Pass 缓冲区，单文件 Fragment Shader 也能写出炫酷的火球彗星拖尾！通过解析轨迹函数 pos(t) 回溯过去 N 个历史时刻的位置，连接平滑火焰胶囊段，并随拖尾进度叠加噪声湍流扩散与热色衰减。',
    concepts: [
      '单 Pass 运动拖尾技巧：对历史时间 t_k = iTime - k * dt 采样轨迹函数 pos(t_k)',
      '线段距离场 sdSegment(p, a, b) 把离散历史点连接成丝滑无断层的连续光带',
      '拖尾由头到尾依次变宽、扰动增强、温度从炽白→金黄→橙红→烟灰衰减'
    ],
    steps: [
      '定义一条优雅的火球飞行轨迹 path(float t)（例如 8 字利萨如曲线，按住鼠标时可吸引轨迹）。',
      '编写线段距离函数 sdSegment(p, a, b)，在循环中采样 18 个历史时间点组成连续尾巴。',
      '对每个历史段落施加随尾部索引增大的 FBM 向上漂移与抖动，模拟热气上升与尾焰散开。',
      '在火球头部叠加耀眼炽白核心，并沿尾巴按黑体辐射温度渐变着色。'
    ],
    hints: [
      '线段 SDF 标准写法：vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h);',
      '热气上浮效果：对第 k 个历史点加上 vec2(0.0, age * 0.14) 和少量 noise 扰动，拖尾立刻像真火焰一样向上飘散！',
      '每段尾焰的亮度乘以 pow(1.0 - age, 1.8)，半径从头到尾先微张后收细，火舌会非常灵动。'
    ],
    bonus: '尝试把火焰拖尾改成双色剑气刀光（青白主弧 + 紫色残影），或支持鼠标自由甩动！',
    starterCode: `// Day 15: 火焰拖尾 (Fire Trail & Motion Lag)
// 目标：回溯历史轨迹并用线段距离场 + 噪声扰动渲染丝滑炽热的火球拖尾

vec2 fireballPath(float t) {
    return vec2(sin(t * 1.7) * 0.48, sin(t * 3.4) * 0.22);
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
    return length(pa - ba * h);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    vec3 col = vec3(0.02, 0.015, 0.03);

    // TODO 1: 循环回溯多个历史时刻的轨迹点，连接相邻线段计算距离
    // TODO 2: 给拖尾叠加随年龄增大的湍流扰动与向上热气飘移
    // TODO 3: 按温度渐变（炽白->金黄->深橙红）累加火球核心与尾焰

    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 15: 火焰拖尾 (Fire Trail & Motion Lag)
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
        p = p * 2.1 + vec2(5.1, 2.3);
        a *= 0.5;
    }
    return v;
}

vec2 fireballPath(float t) {
    vec2 p = vec2(sin(t * 1.55) * 0.46, sin(t * 3.1) * 0.21 + 0.04 * cos(t * 2.2));
    return p;
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
    return length(pa - ba * h);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 暗色氛围背景
    vec3 col = vec3(0.025, 0.015, 0.035);

    // 火焰湍流位移场
    vec2 turb = vec2(
        fbm(uv * 6.5 - vec2(0.0, iTime * 3.2)) - 0.5,
        fbm(uv * 6.5 + vec2(4.2, -iTime * 3.8)) - 0.5
    );

    const int STEPS = 18;
    float dt = 0.038;
    vec2 prevP = fireballPath(iTime);

    for (int i = 1; i <= STEPS; i++) {
        float age = float(i) / float(STEPS);
        float tPast = iTime - float(i) * dt;
        vec2 curP = fireballPath(tPast);
        // 尾焰受热浮力微微上飘
        curP.y += age * age * 0.16;

        // 越靠尾端，湍流扰动越强烈
        vec2 pDisplaced = uv + turb * (0.04 + 0.16 * age);
        float d = sdSegment(pDisplaced, prevP, curP);

        float width = mix(0.026, 0.004, age);
        float glow = exp(-d / (width * 1.65)) * pow(1.0 - age, 1.35);

        // 黑体温度渐变：炽白 -> 明黄 -> 焰橙 -> 深红
        vec3 cHead = vec3(1.0, 0.96, 0.72);
        vec3 cMid  = vec3(1.0, 0.46, 0.08);
        vec3 cTail = vec3(0.65, 0.08, 0.02);
        vec3 segCol = mix(cHead, cMid, smoothstep(0.0, 0.42, age));
        segCol = mix(segCol, cTail, smoothstep(0.35, 0.95, age));

        col += segCol * glow * 0.34;
        prevP = curP;
    }

    // 耀眼火球核心与环境光晕
    vec2 headPos = fireballPath(iTime);
    float dh = length(uv - headPos);
    col += vec3(1.0, 0.52, 0.14) * exp(-dh * 4.5) * 0.45;
    col += vec3(1.0, 0.95, 0.80) * (0.018 / (dh + 0.008)) * 0.6;

    col = 1.0 - exp(-col * 1.2);
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 16,
    day: 'Day 16',
    slug: 'rainy-window',
    title: '雨滴玻璃窗',
    subtitle: 'Rainy Window Glass & Bokeh Lights',
    chapter: 3,
    difficulty: 3,
    estimatedMinutes: 35,
    tags: ['拉长网格', '水滴重力', '拖尾水珠', '散景折射'],
    source: { label: 'B站 Hankz__ · Shader 解析与应用（一）：雨天', url: BILIBILI_COLLECTION_URL },
    description:
      'Shadertoy 上最受欢迎的浪漫氛围特效之一（The Art of Code 经典 + Hankz__ 首篇解析）！在垂直拉长的网格中模拟重力下坠并左右扭动的雨滴，留下一串静止小水珠拖尾，并利用水滴法线折射窗外模糊的都市霓虹散景灯！',
    concepts: [
      '雨滴轨迹：在细长网格中，主水滴按锯齿波下滑（快落慢停），同时叠加 sin 波模拟玻璃表面阻力扭动',
      '拖尾水珠：把同一网格纵向再细分，在主水滴上方留下一串渐渐变小的残留小水珠',
      '折射 + 散景对比：窗外默认呈柔焦模糊，只有水滴内部清晰折射出锐利倒影，质感瞬间逼真！'
    ],
    steps: [
      '先编写窗外夜景散景函数 cityBokeh(uv, blur)，绘制温暖霓虹光斑（红/橙/青/紫）构成的城市夜景。',
      '编写雨滴层函数 rainLayer(uv, t)：将坐标划分成窄长网格，在每格中生成周期下坠、左右蛇行的主水滴，并算出折射偏移向量 offs。',
      '在同一列网格的主水滴上方生成一串更小、逐渐衰减的拖尾水珠，合并它们的偏移向量。',
      '叠加两层不同尺寸的雨滴，用总偏移量折射窗外夜景，并在水滴内减小模糊度且加上微小镜面高光。'
    ],
    hints: [
      '雨滴重力感关键函数：float y = -sin(t + sin(t + sin(t) * 0.5)) * 0.42; 嵌套正弦会让水滴呈现出“停顿积聚 → 突然加速下滑 → 再次停顿”的神奇物理节奏！',
      '水滴折射偏移向量非常简单：vec2 offs = (gv - dropPos) * dropMask; 水滴越圆润，内部指向中心的向量就越像凸透镜法线！',
      '为了让雨滴不被相邻列截断，记得保持横向摆动幅度在 ±0.3 以内。'
    ],
    bonus: '在窗玻璃上再加一层极微小的静止冷凝水雾颗粒，并用鼠标擦除水雾！',
    starterCode: `// Day 16: 雨滴玻璃窗 (Rainy Window Glass)
// 目标：模拟玻璃窗下滑的主雨滴与拖尾小水珠，折射窗外梦幻霓虹夜景散景

float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

// TODO 1: 实现单层雨滴函数，返回 vec3(折射偏移xy, 水滴遮罩z)
vec3 rainDropLayer(vec2 uv, float t) {
    return vec3(0.0);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 2: 叠加多层雨滴折射向量
    // TODO 3: 渲染窗外都市散景霓虹灯，在水滴处施加折射偏移与清晰度提升

    vec3 col = vec3(0.05, 0.06, 0.12);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 16: 雨滴玻璃窗 (Rainy Window Glass)
float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

vec3 rainLayer(vec2 uv, float t) {
    vec2 aspect = vec2(2.0, 1.0);
    vec2 st = uv * aspect;
    st.y += t * 0.22;

    vec2 id = floor(st);
    float n = hash21(id);
    t += n * 6.28318;

    // 让相邻列错开下落相位
    st.y += n * 3.5;
    id = floor(st);
    vec2 gv = fract(st) - 0.5;

    // 嵌套正弦模拟雨滴“停顿 -> 突然加速下滑”物理节奏
    float y = -sin(t + sin(t + sin(t) * 0.5)) * 0.41;
    // 下滑时的玻璃表面微弱蛇形摆动
    float w = uv.y * 10.0;
    float x = (hash21(id + 17.3) - 0.5) * 0.55;
    x += (0.4 - abs(x)) * sin(3.0 * w) * pow(sin(w), 6.0) * 0.42;

    vec2 dropPos = (gv - vec2(x, y)) / aspect;
    float drop = smoothstep(0.055, 0.025, length(dropPos));

    // 上方残留拖尾小水珠
    vec2 trailPos = (gv - vec2(x, t * 0.22)) / aspect;
    trailPos.y = (fract(trailPos.y * 8.0) - 0.5) / 8.0;
    float trailMask = smoothstep(-0.02, 0.02, gv.y - y) * smoothstep(0.5, y, gv.y);
    float trail = smoothstep(0.026, 0.012, length(trailPos)) * trailMask;

    // 水滴内部凸透镜法线偏移
    vec2 offs = drop * dropPos * 14.0 + trail * trailPos * 10.0;
    float mask = clamp(drop + trail * 0.7, 0.0, 1.0);
    return vec3(offs, mask);
}

vec3 cityBokeh(vec2 uv, float sharpness) {
    // 深夜蓝紫天幕
    vec3 col = mix(vec3(0.04, 0.05, 0.11), vec3(0.11, 0.07, 0.16), uv.y + 0.5);
    col += vec3(0.18, 0.09, 0.06) * smoothstep(0.25, -0.45, uv.y);

    // 14 盏窗外霓虹与车灯散景
    for (int i = 0; i < 14; i++) {
        float fi = float(i);
        vec2 lp = vec2(
            fract(hash21(vec2(fi, 1.7)) + iTime * (0.01 + 0.015 * mod(fi, 3.0)) * (mod(fi, 2.0) * 2.0 - 1.0)) * 1.8 - 0.9,
            hash21(vec2(fi, 9.3)) * 0.85 - 0.42
        );
        float radius = mix(0.085, 0.028, sharpness) * (0.65 + 0.6 * hash21(vec2(fi, 4.1)));
        float d = length(uv - lp);
        float disk = smoothstep(radius, radius * mix(0.15, 0.65, sharpness), d);
        vec3 lightCol = mix(
            vec3(1.0, 0.45, 0.16),
            mix(vec3(0.22, 0.75, 1.0), vec3(1.0, 0.22, 0.52), hash21(vec2(fi, 5.5))),
            hash21(vec2(fi, 2.9))
        );
        col += lightCol * disk * mix(0.32, 0.72, sharpness);
    }
    return col;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 叠加两层不同大小的雨滴
    vec3 r1 = rainLayer(uv * 3.0, iTime * 0.85);
    vec3 r2 = rainLayer(uv * 5.2 + vec2(3.7, 1.9), iTime * 1.15);

    vec2 totalOffs = r1.xy * 0.24 + r2.xy * 0.14;
    float focusMask = clamp(r1.z + r2.z * 0.8, 0.0, 1.0);

    // 玻璃折射窗外散景：水滴内变清晰且图像微倒转
    vec3 col = cityBokeh(uv - totalOffs, focusMask);

    // 水滴边缘高光
    float rim = smoothstep(0.15, 0.9, length(totalOffs) * 4.5);
    col += vec3(0.65, 0.82, 1.0) * rim * 0.22;

    // 暗角氛围
    col *= 1.0 - 0.35 * dot(uv, uv);
    col = 1.0 - exp(-col * 1.25);
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 17,
    day: 'Day 17',
    slug: 'disney-squash-stretch',
    title: '迪士尼动画法则',
    subtitle: 'Squash & Stretch, Anticipation & Easing',
    chapter: 4,
    difficulty: 3,
    estimatedMinutes: 30,
    tags: ['挤压拉伸', '体积守恒', '缓动曲线', '角色动效'],
    source: { label: 'B站 Hankz__ · Shader 解析 15｜迪士尼动画法则', url: BILIBILI_COLLECTION_URL },
    description:
      '让数学图形瞬间“活”过来！在 Shader 中运用迪士尼经典十二动画法则：预备动作 (Anticipation)、挤压与拉伸 (Squash & Stretch，且保持面积守恒 sx * sy = 1)、抛物线重力弹跳与随高度缩放的柔边地面投影。',
    concepts: [
      '体积/面积守恒变形：拉伸系数为 s，则 X 方向除以 s、Y 方向乘以 s（或反之）',
      '时间重映射与相位拆解：把 1 秒周期划分为“落地蓄力挤压 → 猛然拉长起跳 → 滞空圆润 → 加速下落”',
      '运动联动：地面投影大小和清晰度随球体离地高度动态变化，大幅提升物理真实感'
    ],
    steps: [
      '绘制干净的摄影棚渐变背景与地面分界线，构造循环周期相位 t = fract(iTime * 0.9)。',
      '分阶段编写高度曲线 height(t) 与形变系数 stretch(t)：起跳与落地瞬间剧烈拉伸，触地瞬间压扁蓄力。',
      '将缩放中心锚定在球体底部（确保挤压时紧贴地面不穿模），用 2D SDF 绘制弹性角色球体与俏皮双眸！',
      '给球体添加卡通立体高光、底面环境光遮蔽与随高度联动的地面椭圆阴影。'
    ],
    hints: [
      '紧贴地面不穿模的秘诀：球心基准位置设为 groundY + radius * scaleY，先平移再把相对坐标 p / vec2(scaleX, scaleY)！',
      '面积守恒：令 float sx = 1.0 / sy; 这样无论怎么挤压或拉长，球看起来都像同一个果冻球！',
      '在球体上画两只随速度方向轻微偏移的眼睛（预判视线 Follow-through），可爱度直接翻倍！'
    ],
    bonus: '尝试加入“残影拖尾”或把球体换成弹跳小方块，在空中翻滚 360° 落地缓冲！',
    starterCode: `// Day 17: 迪士尼动画法则 (Squash & Stretch)
// 目标：实现体积守恒的挤压拉伸、抛物线弹跳、接地锚点防穿模与地面联动投影

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 1: 设计周期相位 t = fract(iTime * 0.9)，计算高度 y 与弹性形变系数 sy (sx = 1.0 / sy)
    // TODO 2: 以地面为锚点对角色局部坐标施加体积守恒缩放，绘制弹性果冻球与表情
    // TODO 3: 绘制随高度缩放与淡化的椭圆地面投影

    vec3 col = mix(vec3(0.95, 0.94, 0.90), vec3(0.84, 0.88, 0.95), uv.y + 0.5);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 17: 迪士尼动画法则 (Squash & Stretch)
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    float groundY = -0.27;
    // 暖调皮克斯摄影棚背景与地板
    vec3 col = mix(vec3(0.14, 0.16, 0.24), vec3(0.07, 0.08, 0.14), clamp(uv.y + 0.4, 0.0, 1.0));
    if (uv.y < groundY) {
        float depth = (groundY - uv.y) * 3.0;
        col = mix(vec3(0.18, 0.20, 0.30), vec3(0.09, 0.10, 0.16), clamp(depth, 0.0, 1.0));
    }
    col += vec3(0.28, 0.32, 0.45) * smoothstep(0.004, 0.0, abs(uv.y - groundY)) * 0.35;

    // 动画周期拆分: [0, 0.22] 落地挤压蓄力, [0.22, 1.0] 抛物线腾空与下落
    float t = fract(iTime * 0.85);
    float jumpH = 0.0;
    float sy = 1.0;
    float velY = 0.0;

    if (t < 0.22) {
        // 预备动作 & 落地缓冲挤压 (Squash)
        float u = t / 0.22;
        float squash = sin(u * 3.14159265);
        sy = 1.0 - 0.38 * pow(squash, 0.85);
        velY = (u - 0.5) * 0.6;
    } else {
        // 抛物线起跳、滞空、加速下落 (Stretch)
        float u = (t - 0.22) / 0.78;
        jumpH = 4.0 * u * (1.0 - u) * 0.44;
        velY = (1.0 - 2.0 * u);
        // 速度越快拉得越长，最高点恢复正圆
        float stretch = abs(velY);
        sy = 1.0 + 0.34 * pow(stretch, 1.4);
    }

    // 体积/面积守恒
    float sx = 1.0 / sy;
    float radius = 0.125;
    float ballCenterY = groundY + radius * sy + jumpH;

    // 联动地面软投影
    vec2 shP = (uv - vec2(0.0, groundY - 0.008)) / vec2(0.15 * sx * (1.0 + jumpH * 0.8), 0.028 * (1.0 + jumpH * 0.6));
    float shadow = exp(-dot(shP, shP) * 1.4) * (0.65 / (1.0 + jumpH * 3.2));
    col = mix(col, vec3(0.02, 0.02, 0.05), shadow);

    // 角色局部坐标（应用挤压拉伸形变）
    vec2 p = (uv - vec2(0.0, ballCenterY)) / vec2(sx, sy);
    float d = length(p) - radius;

    if (d < 0.01) {
        float mask = smoothstep(0.004, -0.004, d);
        // 伪 3D 球面法线光照
        vec2 n2 = p / radius;
        float nz = sqrt(max(0.0, 1.0 - dot(n2, n2)));
        vec3 n = normalize(vec3(n2, nz));
        vec3 lDir = normalize(vec3(-0.45, 0.65, 0.85));

        float diff = max(dot(n, lDir), 0.0);
        float rim = pow(1.0 - nz, 3.0);
        float spec = pow(max(dot(reflect(-lDir, n), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);

        vec3 bodyCol = mix(vec3(0.96, 0.34, 0.26), vec3(1.0, 0.56, 0.32), diff);
        bodyCol += vec3(0.25, 0.45, 0.95) * rim * 0.45;
        bodyCol += vec3(1.0, 0.95, 0.90) * spec * 0.75;

        // 可爱动态双眼（跟随垂直速度产生视差延迟）
        float eyeShiftY = clamp(velY * 0.025, -0.025, 0.025);
        vec2 ep = vec2(abs(p.x) - 0.036, p.y - 0.015 - eyeShiftY);
        float blink = smoothstep(0.015, 0.035, abs(t - 0.11));
        vec2 eyeS = vec2(ep.x, ep.y / max(blink, 0.12));
        float eyeWhite = smoothstep(0.022, 0.019, length(eyeS));
        float pupil = smoothstep(0.011, 0.008, length(eyeS - vec2(0.0, eyeShiftY * 0.25)));
        bodyCol = mix(bodyCol, vec3(1.0), eyeWhite);
        bodyCol = mix(bodyCol, vec3(0.08, 0.08, 0.14), pupil);

        col = mix(col, bodyCol, mask);
    }

    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 18,
    day: 'Day 18',
    slug: 'grok-expression',
    title: 'Grok 动态表情',
    subtitle: 'Procedural SDF Robot Eyes & Moods',
    chapter: 4,
    difficulty: 3,
    estimatedMinutes: 30,
    tags: ['2D SDF组合', '眨眼与眼动', '情绪切换', '鼠标交互'],
    source: { label: 'B站 Hankz__ · Shader 解析 16｜Grok表情', url: BILIBILI_COLLECTION_URL },
    description:
      '用纯 2D 有向距离场塑造灵动的 AI 伴侣电子眼！学习圆角矩形 SDF、对称折叠、眼睑布尔裁切（笑眼弯月、专注眯眼、好奇睁大），并让眼神自动环顾四周或丝滑追踪你的鼠标光标！',
    concepts: [
      '对称空间技巧：vec2 ep = vec2(abs(p.x) - eyeSpacing, p.y) 一次绘制左右双眼',
      '情绪表达 = 眼框圆角矩形高度缩放 + 上下眼睑 SDF 布尔差集 (max(eye, -eyelid))',
      '微表情生命力：定时自然眨眼 + 呼吸微漂浮 + 鼠标追踪视差偏移'
    ],
    steps: [
      '绘制深黑 OLED 面板背景与微弱像素点阵纹理，营造高质感智能硬件屏幕氛围。',
      '利用 X 轴绝对值对称绘制一对圆角矩形电子眼，并加入轻微呼吸浮动。',
      '用时间周期在 3 种情绪状态之间平滑过渡：自然好奇、开心笑眼（底部弧形遮罩切出弯月）、专注思考（斜向眼睑裁切）。',
      '加入周期性快速眨眼动画与鼠标视线跟随（按住拖动或移动即可看他注视你），叠一层青蓝发光辉光。'
    ],
    hints: [
      '笑眼弯月切法：在眼眶下方放一个大圆 sdCircle(ep - vec2(0.0, -0.14), 0.14)，用 max(eyeD, -smileCut) 就能切出超治愈的 ^_^ 弯月笑眼！',
      '自然眨眼曲线：float b = fract(iTime * 0.32); float blink = 1.0 - smoothstep(0.0, 0.04, b) * smoothstep(0.09, 0.04, b); 把眼睛的纵向半径乘以 max(blink, 0.06)。',
      '视线跟随：用 iMouse.z > 0.0 时把眼睛整体向鼠标偏移 clamp(m * 0.22, -0.16, 0.16)，未按下时用平滑随机/正弦四处张望！'
    ],
    bonus: '再多设计一种“惊讶/电量低/爱心眼”情绪，或者加上底部同步律动的 AI 语音波形条！',
    starterCode: `// Day 18: Grok 动态表情 (Procedural Robot Eyes)
// 目标：用 2D 圆角矩形 SDF、眼睑布尔裁切、自然眨眼与视线跟随制作灵动 AI 电子眼

float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 1: 计算视线偏移（跟随鼠标或自动张望）和周期性眨眼系数
    // TODO 2: 对称绘制左右圆角矩形电子眼，并用眼睑 SDF 做多种情绪切换
    // TODO 3: 添加青白色发光电子眼与 OLED 微像素点阵效果

    vec3 col = vec3(0.02, 0.025, 0.04);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 18: Grok 动态表情 (Procedural Robot Eyes)
float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // OLED 机身暗屏底色与微妙边框
    vec3 col = vec3(0.018, 0.022, 0.035);
    float bezel = sdRoundBox(uv, vec2(0.58, 0.38), 0.08);
    col += vec3(0.03, 0.05, 0.09) * smoothstep(0.02, -0.02, bezel);
    col += vec3(0.14, 0.22, 0.35) * smoothstep(0.008, 0.002, abs(bezel)) * 0.6;

    // 视线方向：鼠标交互优先，否则灵动自主环顾
    vec2 look = vec2(
        sin(iTime * 0.7) * 0.08 + sin(iTime * 1.9) * 0.03,
        cos(iTime * 0.55) * 0.04
    );
    if (iMouse.z > 0.0) {
        vec2 m = (iMouse.xy - 0.5 * iResolution.xy) / iResolution.y;
        look = clamp(m * 0.28, vec2(-0.18, -0.10), vec2(0.18, 0.10));
    }

    // 情绪循环（0: 好奇正常, 1: 开心笑眼, 2: 专注思考）
    float phase = mod(iTime * 0.22, 3.0);
    float happy = smoothstep(0.85, 1.15, phase) * smoothstep(2.15, 1.85, phase);
    float focus = smoothstep(1.85, 2.15, phase) * smoothstep(3.0, 2.8, phase);

    // 自然眨眼动画
    float bt = fract(iTime * 0.35);
    float blink = 1.0 - smoothstep(0.0, 0.035, bt) * smoothstep(0.085, 0.035, bt);
    float openH = max(blink, 0.07);

    // 呼吸浮动 + 局部双眼对称坐标
    vec2 faceUv = uv - look - vec2(0.0, 0.012 * sin(iTime * 2.2));
    float side = sign(faceUv.x);
    vec2 ep = vec2(abs(faceUv.x) - 0.165, faceUv.y);

    // 眼睛主体：专注时稍窄，笑眼时微宽
    float eyeW = mix(0.082, 0.096, happy);
    float eyeH = mix(0.115, 0.075, focus) * openH;
    float dEye = sdRoundBox(ep, vec2(eyeW, eyeH), min(eyeW, eyeH) * 0.72);

    // 开心笑眼下眼睑弧形裁切
    float smileCut = length(ep - vec2(0.0, -0.145 + happy * 0.045)) - 0.125;
    dEye = mix(dEye, max(dEye, -smileCut), happy);

    // 专注思考斜眉裁切
    float browCut = (ep.y + side * ep.x * 0.22) - mix(0.25, 0.035, focus);
    dEye = max(dEye, browCut);

    // 电子眼发光渲染
    vec3 eyeTint = mix(vec3(0.32, 0.86, 1.0), vec3(0.42, 1.0, 0.72), happy);
    eyeTint = mix(eyeTint, vec3(0.72, 0.62, 1.0), focus);

    float fill = smoothstep(0.005, -0.005, dEye);
    float glow = exp(-max(dEye, 0.0) * 18.0) * 0.55;

    // 内部柔和电子高光
    float innerGrad = smoothstep(-0.08, 0.08, ep.y) * 0.25 + 0.85;
    col += eyeTint * glow;
    col = mix(col, mix(eyeTint, vec3(0.95, 0.99, 1.0), 0.65) * innerGrad, fill);

    // 细微 OLED 像素格网质感
    vec2 pix = fract(fragCoord * 0.35);
    float ledGrid = 0.90 + 0.10 * smoothstep(0.08, 0.2, pix.x) * smoothstep(0.08, 0.2, pix.y);
    col *= ledGrid;

    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 19,
    day: 'Day 19',
    slug: 'stealth-flashlight',
    title: '潜行手电筒与 2D 阴影',
    subtitle: 'Stealth Flashlight & 2D Raymarching Soft Shadows',
    chapter: 4,
    difficulty: 3,
    estimatedMinutes: 35,
    tags: ['2D光线步进', '软阴影', '手电锥形光', '潜行视野'],
    source: { label: 'B站 Hankz__ · Shader 解析 20｜潜行手电筒', url: BILIBILI_COLLECTION_URL },
    description:
      '俯视角潜行游戏（如《Darkwood》《迈阿密热线》）最迷人的 2D 动态手电筒光影！通过 2D SDF 描述房间柱子与墙体，从当前像素向手电光源发射 2D Raymarching 阴影射线，实时算出丝滑的半影软阴影与锥形光束！',
    concepts: [
      '2D 场景 SDF map(vec2 p)：用 min() 组合多个圆形柱子、矩形掩体墙',
      '2D 软阴影算法 (Inigo Quilez)：从像素向光源步进，记录最小的 penumbra = min(res, k * d / t)',
      '锥形手电光束：利用光源方向与像素方向的点积 dot(dir, flashDir) 裁剪扇形光照角'
    ],
    steps: [
      '编写 2D 场景距离场 sceneSDF(vec2 p)，在地板上布置几根立柱和 L 型掩体墙壁。',
      '确定手电位置 lightPos 与照射方向 flashDir（自动缓慢巡逻扫视，按住鼠标可自由控制手电指向！）。',
      '编写 calcSoftShadow(ro, rd, maxDist) 函数：沿射线步进，遇到障碍物截断，贴近边缘产生柔和半影。',
      '将软阴影 × 锥形光束衰减 × 距离平方反比衰减叠加到地砖纹理上，再绘制清晰的墙体顶面轮廓。'
    ],
    hints: [
      '软阴影核心循环：\nfloat res = 1.0; float t = 0.01;\nfor (int i = 0; i < 40; i++) { float h = sceneSDF(ro + rd * t); if (h < 0.001) return 0.0; res = min(res, 14.0 * h / t); t += h; if (t > maxDist) break; }',
      '锥形光束角度裁剪：float cone = smoothstep(cos(0.62), cos(0.28), dot(normalize(uv - lightPos), flashDir));',
      '给光照加一点极淡的空气浮尘噪声，手电筒的电影氛围感立刻拉满！'
    ],
    bonus: '在房间里加第二盏红色闪烁警报灯，体验多光源叠加彩色阴影的震撼效果！',
    starterCode: `// Day 19: 潜行手电筒与 2D 软阴影 (Stealth Flashlight)
// 目标：用 2D SDF 布置掩体 + 2D Raymarching 软阴影 + 锥形手电光束

float sdBox(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

// TODO 1: 定义包含若干墙体与柱子的 2D 场景距离场 sceneSDF(vec2 p)
float sceneSDF(vec2 p) {
    return length(p - vec2(0.2, 0.1)) - 0.08;
}

// TODO 2: 实现从像素到光源的 2D Raymarching 软阴影函数 softShadow

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 3: 计算锥形手电筒光照、软阴影并叠加在地板与障碍物上
    vec3 col = vec3(0.03, 0.04, 0.06);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 19: 潜行手电筒与 2D 软阴影 (Stealth Flashlight)
float sdBox(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

float sceneSDF(vec2 p) {
    float d = 1e5;
    // 若干立柱与战术掩体
    d = min(d, length(p - vec2(-0.18, 0.16)) - 0.065);
    d = min(d, length(p - vec2(0.24, -0.14)) - 0.055);
    d = min(d, sdBox(rot(0.35) * (p - vec2(0.18, 0.18)), vec2(0.11, 0.032)));
    d = min(d, sdBox(rot(-0.2) * (p - vec2(-0.22, -0.18)), vec2(0.12, 0.03)));
    d = min(d, sdBox(p - vec2(0.45, 0.02), vec2(0.03, 0.16)));
    return d;
}

float softShadow(vec2 ro, vec2 rd, float maxDist) {
    float res = 1.0;
    float t = 0.012;
    for (int i = 0; i < 42; i++) {
        float h = sceneSDF(ro + rd * t);
        if (h < 0.001) return 0.0;
        res = min(res, 14.0 * h / t);
        t += clamp(h, 0.008, 0.08);
        if (t >= maxDist) break;
    }
    return clamp(res, 0.0, 1.0);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 玩家/手电位置与照射方向（支持鼠标瞄准）
    vec2 lightPos = vec2(-0.48, -0.02) + 0.05 * vec2(cos(iTime * 0.8), sin(iTime * 1.1));
    float sweepAng = sin(iTime * 0.95) * 0.62;
    vec2 flashDir = vec2(cos(sweepAng), sin(sweepAng));
    if (iMouse.z > 0.0) {
        vec2 m = (iMouse.xy - 0.5 * iResolution.xy) / iResolution.y;
        flashDir = normalize(m - lightPos + 1e-4);
    }

    // 工业风混凝土地砖底纹
    vec2 grid = abs(fract(uv * 10.0) - 0.5);
    float tileLine = smoothstep(0.46, 0.49, max(grid.x, grid.y));
    vec3 floorBase = mix(vec3(0.16, 0.18, 0.21), vec3(0.10, 0.11, 0.13), tileLine);

    float dScene = sceneSDF(uv);

    // 光照向量、锥形角裁剪与 2D 软阴影
    vec2 toLight = lightPos - uv;
    float dist = length(toLight);
    vec2 rd = toLight / max(dist, 1e-4);

    float cone = smoothstep(cos(0.56), cos(0.22), dot(-rd, flashDir));
    float nearHalo = exp(-dist * 5.5) * 0.45;
    float atten = 1.0 / (1.0 + dist * dist * 2.4);

    float sh = 1.0;
    if (dScene > 0.0 && (cone > 0.001 || nearHalo > 0.01)) {
        sh = softShadow(uv, rd, dist);
    }

    // 合成地板照明（极暗环境光 + 暖白手电光束）
    vec3 lightColor = vec3(1.0, 0.92, 0.72);
    vec3 col = floorBase * 0.06;
    col += floorBase * lightColor * (cone * atten * 2.1 + nearHalo) * sh;

    // 空气体积光雾感
    col += lightColor * cone * exp(-dist * 1.6) * sh * 0.16;

    // 绘制障碍物主体与受光边缘高光
    if (dScene < 0.005) {
        float wallMask = smoothstep(0.004, -0.004, dScene);
        float edgeGlow = smoothstep(-0.015, 0.0, dScene) * sh * (cone * atten + nearHalo);
        vec3 wallCol = vec3(0.06, 0.07, 0.09) + lightColor * edgeGlow * 0.9;
        col = mix(col, wallCol, wallMask);
    }

    // 手电筒/角色发光源标记
    float dl = length(uv - lightPos);
    col += vec3(1.0, 0.95, 0.8) * smoothstep(0.025, 0.01, dl);
    col += vec3(1.0, 0.82, 0.45) * exp(-dl * 14.0) * 0.7;

    col = 1.0 - exp(-col * 1.25);
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 20,
    day: 'Day 20',
    slug: 'holographic-foil-card',
    title: '镭射闪卡',
    subtitle: 'Holographic Foil Card & Iridescence',
    chapter: 4,
    difficulty: 3,
    estimatedMinutes: 35,
    tags: ['光栅衍射', '彩虹余弦色板', '3D倾斜投影', 'Fresnel扫光'],
    source: { label: 'B站 Hankz__ · Shader 解析 22｜镭射闪卡', url: BILIBILI_COLLECTION_URL },
    description:
      '复刻宝可梦 / 游戏王 SSR 典藏级镭射闪卡！模拟卡片在三维空间随时间/鼠标倾斜时的视角变化，结合光栅干涉条纹、Inigo Quilez 彩虹余弦色板、星芒暗纹与随倾角滑过的斜向扫光高光！',
    concepts: [
      '伪 3D 卡片倾角：构造倾斜法线 N = normalize(vec3(tilt.x, tilt.y, 1.0)) 并对卡片坐标做轻微透视偏移',
      '光学衍射彩虹光谱：phase = dot(uv, viewDir.xy) * freq + foilPattern，输入余弦调色板输出七彩虹光',
      '镜面扫光与暗纹分离：只在卡片特定浮雕/网格层上叠加高强镭射反射，层次极为高级'
    ],
    steps: [
      '定义卡片倾斜角度 tilt（自动优雅摆动，按住鼠标即可手持晃动卡片看镭射变色！）。',
      '用圆角矩形 SDF 绘制卡片外框、金色描边、内部主图案几何纹章与柔和投影。',
      '构建全息微纹网格（斜向细光栅 + 星形闪点），结合视角向量与表面法线计算衍射相位。',
      '将衍射相位映射为七彩余弦调色板，叠加上随倾斜掠过的镜面高光扫光带。'
    ],
    hints: [
      '彩虹余弦色板函数：\nvec3 rainbow(float t) { return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))); }',
      '让镭射反光只在倾斜角度恰到好处时闪耀：计算 specBand = exp(-pow(dot(uv, normalize(vec2(1.0, 0.6))) - tilt.x * 0.9, 2.0) * 18.0)。',
      '给卡片背面背景加一点轻微暗纹网格，在卡片旋转时用伪透视 uv.x *= 1.0 + tilt.x * uv.y * 0.3 增强立体转动感！'
    ],
    bonus: '在卡片图案内部再加一层“深度视差背景层”，做出真正 3D 立体裸眼闪卡！',
    starterCode: `// Day 20: 镭射闪卡 (Holographic Foil Card)
// 目标：模拟手持卡片倾斜时的光栅衍射七彩虹光、全息微纹与镜面扫光高光

vec3 rainbow(float t) {
    return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}

float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 1: 计算卡片倾斜角度 tilt（自动摇摆或跟随鼠标 iMouse）
    // TODO 2: 绘制圆角卡片边框、浮雕纹章与深色背景投影
    // TODO 3: 利用倾角、斜向微光栅和 rainbow() 叠加七彩镭射与镜面扫光

    vec3 col = vec3(0.05, 0.06, 0.09);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 20: 镭射闪卡 (Holographic Foil Card)
vec3 rainbow(float t) {
    return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}

float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 卡片倾角（自动优雅晃动，支持鼠标手动翻转欣赏）
    vec2 tilt = vec2(sin(iTime * 1.15) * 0.45, cos(iTime * 0.85) * 0.35);
    if (iMouse.z > 0.0) {
        vec2 m = (iMouse.xy - 0.5 * iResolution.xy) / iResolution.y;
        tilt = clamp(m * 1.4, vec2(-0.7), vec2(0.7));
    }

    // 暗调展示台背景
    vec3 col = mix(vec3(0.04, 0.05, 0.08), vec3(0.10, 0.12, 0.18), 0.5 - length(uv) * 0.7);

    // 伪 3D 透视倾斜变形
    vec2 p = uv;
    float persp = 1.0 + dot(uv, tilt) * 0.32;
    p *= persp;
    p += tilt * 0.025;

    // 卡片柔和投影
    float dShadow = sdRoundBox(uv - vec2(0.02, -0.03) + tilt * 0.03, vec2(0.255, 0.365), 0.032);
    col *= 1.0 - 0.62 * smoothstep(0.07, -0.02, dShadow);

    float dCard = sdRoundBox(p, vec2(0.25, 0.36), 0.028);
    if (dCard < 0.005) {
        float cardMask = smoothstep(0.003, -0.003, dCard);

        // 卡片基底深蓝金属材质
        vec3 base = mix(vec3(0.07, 0.09, 0.16), vec3(0.15, 0.19, 0.32), p.y + 0.5);

        // 几何纹章：六芒星环 + 内边框 + 视差核心
        vec2 innerUv = p - tilt * 0.035;
        float r = length(innerUv);
        float a = atan(innerUv.y, innerUv.x);
        float starShape = abs(r - (0.11 + 0.035 * cos(a * 6.0 + iTime * 0.35)));
        float emblem = smoothstep(0.012, 0.003, starShape)
                     + smoothstep(0.010, 0.003, abs(r - 0.165))
                     + smoothstep(0.032, 0.025, r);
        float border = smoothstep(0.012, 0.003, abs(sdRoundBox(p, vec2(0.215, 0.325), 0.018)));
        float foilMask = clamp(emblem + border, 0.0, 1.0);

        // 全息微光栅纹理 + 闪烁颗粒
        float grating = sin((p.x * 1.2 + p.y * 0.9) * 95.0) * 0.5 + 0.5;
        float diagPattern = sin((p.x - p.y) * 32.0 + tilt.x * 6.0) * 0.5 + 0.5;
        vec2 sg = floor(p * 42.0);
        float sparkle = pow(hash21(sg), 8.0) * smoothstep(0.4, 1.0, sin(hash21(sg + 9.1) * 12.0 + dot(tilt, vec2(8.0, 6.0))));

        // 光栅衍射七彩相位
        float phase = p.x * 1.4 + p.y * 1.1 + dot(tilt, vec2(1.5, 1.1)) + diagPattern * 0.18;
        vec3 holo = rainbow(phase);

        // 掠过卡片表面的镜面扫光带
        float sheenPos = dot(p, normalize(vec2(1.0, 0.65))) - dot(tilt, vec2(0.45, 0.3));
        float sheen = exp(-sheenPos * sheenPos * 26.0);

        vec3 cardCol = base;
        // 卡片底层微弱彩虹暗反光
        cardCol += holo * (0.16 + 0.28 * grating * sheen + 0.14 * diagPattern);
        // 纹章与边框强金属镭射高光
        cardCol = mix(cardCol, mix(vec3(0.88, 0.82, 0.62), holo * 1.25, 0.65), foilMask * 0.88);
        // 全息星点与镜面高光条
        cardCol += holo * sparkle * 2.4;
        cardCol += vec3(1.0, 0.98, 0.95) * sheen * (0.28 + 0.45 * foilMask);

        // 卡片立体亮边
        float edgeBevel = smoothstep(-0.014, 0.0, dCard);
        cardCol += mix(vec3(0.6, 0.75, 1.0), holo, 0.5) * edgeBevel * 0.55;

        col = mix(col, cardCol, cardMask);
    }

    col = 1.0 - exp(-col * 1.25);
    fragColor = vec4(col, 1.0);
}`
  }
];
