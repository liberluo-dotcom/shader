// Days 21 - 30: Chapter 4 Part B + Chapter 5 (Retro & Tunnels) + Chapter 6 (3D Raymarching Mastery)
import { BILIBILI_COLLECTION_URL } from './chapters.js';

export const CHALLENGES_PART3 = [
  {
    id: 21,
    day: 'Day 21',
    slug: 'pseudo-3d-parallax',
    title: '伪 3D 视差空间',
    subtitle: 'Pseudo-3D Parallax Layers & Depth Fog',
    chapter: 4,
    difficulty: 3,
    estimatedMinutes: 30,
    tags: ['多层视差', '2.5D景深', '大气雾效', '镜头交互'],
    source: { label: 'B站 Hankz__ · Shader 解析与应用（二）：伪 3D', url: BILIBILI_COLLECTION_URL },
    description:
      '不需要昂贵的 3D 网格，仅靠 2D 多层视差投影就能欺骗大脑产生惊人的 2.5D 立体空间感！按不同深度 z 对每一层施加反比例缩放与视差位移 (uv + cam * depth)，结合近暗远雾的大气透视，构建穿梭在霓虹赛博浮岛间的伪 3D 场景。',
    concepts: [
      '视差核心公式：layerUv = (uv - camOffset * depth) * scale(depth)，近景移动快、远景移动慢',
      '大气透视 (Aerial Perspective)：越远的图层对比度越低，逐渐融入雾色',
      '周期深度循环 fract(z - iTime) 可无限生成迎面飞来的 2.5D 立体切面'
    ],
    steps: [
      '定义相机微移偏移 camOffset（自动缓慢 8 字巡航，或由鼠标拖动实时环视！）。',
      '构建由远到近的 7 层山脉/建筑切面，每层分配递增的深度权重 depth ∈ [0.15, 1.0]。',
      '每层按 depth 计算视差横向偏移与垂直高度轮廓，并按深度混入暖紫暮霭雾色。',
      '在层间加入随深度漂浮的发光萤火粒子，强化前后遮挡的立体错觉。'
    ],
    hints: [
      '层间雾效混合技巧：vec3 layerCol = mix(fogColor, darkSilhouette, depth); 这样远山自动发淡、近山剪影锐利深沉！',
      '在每层山脊顶部加一条极细的背光轮廓边缘光，立体层级会瞬间炸裂清晰！',
      '前景粒子只需复用同样的 depth 视差偏移公式，立刻拥有“近大远小、近快远慢”的真 3D 悬浮感。'
    ],
    bonus: '把横向视差升级为“向镜头内部无限缩放穿越”的 2.5D 立体门框森林！',
    starterCode: `// Day 21: 伪 3D 视差空间 (Pseudo-3D Parallax)
// 目标：通过多层视差偏移、大气透视雾效与浮空光点营造惊艳的 2.5D 立体景深

float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 1: 计算相机偏移 cam（自动巡航或鼠标控制）
    // TODO 2: 从远到近循环绘制 7 层视差剪影与层间大气雾效
    // TODO 3: 添加随深度产生不同移动速度的悬浮光点

    vec3 col = vec3(0.08, 0.06, 0.16);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 21: 伪 3D 视差空间 (Pseudo-3D Parallax)
float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    return fract(p * (p + p));
}

float ridgeNoise(float x, float seed) {
    float i = floor(x);
    float f = fract(x);
    float u = f * f * (3.0 - 2.0 * f);
    return mix(hash11(i + seed * 37.0), hash11(i + 1.0 + seed * 37.0), u);
}

float mountainHeight(float x, float seed) {
    float h = ridgeNoise(x * 1.4, seed) * 0.55;
    h += ridgeNoise(x * 3.1 + 4.2, seed + 1.0) * 0.28;
    h += ridgeNoise(x * 7.0 - 2.1, seed + 2.0) * 0.12;
    return h;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 相机视差偏移（自动优雅环视，支持鼠标交互拖动感受真 3D 视差）
    vec2 cam = vec2(iTime * 0.22, sin(iTime * 0.55) * 0.06);
    if (iMouse.z > 0.0) {
        vec2 m = (iMouse.xy - 0.5 * iResolution.xy) / iResolution.y;
        cam = vec2(iTime * 0.1 + m.x * 1.3, m.y * 0.35);
    }

    // 落日暮霭渐变天空与巨月
    vec3 skyTop = vec3(0.06, 0.07, 0.20);
    vec3 fogCol = vec3(0.86, 0.46, 0.52);
    vec3 col = mix(fogCol, skyTop, smoothstep(-0.12, 0.55, uv.y));

    vec2 moonPos = vec2(0.24 - cam.x * 0.03, 0.22 - cam.y * 0.08);
    float dMoon = length(uv - moonPos);
    col += vec3(1.0, 0.84, 0.72) * exp(-dMoon * 4.2) * 0.55;
    col = mix(col, vec3(1.0, 0.96, 0.88), smoothstep(0.095, 0.088, dMoon));

    // 从远到近绘制 7 层视差山脉与浮空光点
    const int LAYERS = 7;
    for (int i = 0; i < LAYERS; i++) {
        float fi = float(i);
        float depth = (fi + 1.0) / float(LAYERS); // 0.14(最远) -> 1.0(最近)

        float speed = mix(0.18, 1.55, depth * depth);
        float xCoord = uv.x * mix(2.2, 1.15, depth) + cam.x * speed;
        float baseH = mix(0.05, -0.36, depth) - cam.y * depth * 0.45;
        float h = baseH + mountainHeight(xCoord, fi * 3.7 + 1.0) * mix(0.26, 0.22, depth);

        // 大气透视色：远景偏雾红紫，近景深靛剪影
        vec3 layerTint = mix(fogCol * 0.85, vec3(0.04, 0.04, 0.11), pow(depth, 0.72));
        // 山脊受月光照亮的轮廓边缘光
        float rim = smoothstep(0.018, 0.0, abs(uv.y - h)) * (1.0 - depth * 0.5);
        float mask = smoothstep(h + 0.004, h - 0.004, uv.y);

        // 层间薄雾渐变
        float valleyFog = exp(-max(uv.y - h, 0.0) * mix(9.0, 18.0, depth)) * 0.18;
        col += fogCol * valleyFog * (1.0 - depth * 0.45);
        col = mix(col, layerTint, mask);
        col += vec3(1.0, 0.72, 0.65) * rim * 0.28;

        // 同深度的视差悬浮光尘
        vec2 pUv = vec2(uv.x + cam.x * speed * 0.65, uv.y + cam.y * depth * 0.4) * mix(10.0, 4.0, depth);
        vec2 pid = floor(pUv + fi * 13.0);
        vec2 pf = fract(pUv + fi * 13.0) - 0.5;
        float rnd = hash11(pid.x * 19.3 + pid.y * 47.1 + fi);
        if (rnd > 0.88) {
            vec2 off = vec2(sin(iTime + rnd * 20.0), cos(iTime * 1.3 + rnd * 15.0)) * 0.22;
            float pt = smoothstep(0.11, 0.01, length(pf - off));
            col += vec3(1.0, 0.82, 0.58) * pt * (0.3 + 0.5 * depth);
        }
    }

    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 22,
    day: 'Day 22',
    slug: 'crt-cyber-glitch',
    title: 'CRT 赛博故障',
    subtitle: 'CRT Curvature, Scanlines & RGB Glitch',
    chapter: 5,
    difficulty: 4,
    estimatedMinutes: 35,
    tags: ['桶形畸变', '扫描线', 'RGB色差', '赛博故障'],
    source: { label: 'B站 Hankz__ · Shader 解析 17｜CRT赛博故障', url: BILIBILI_COLLECTION_URL },
    description:
      '赛博朋克与复古街机最爱用的后处理全家桶！学习老式显像管电视的球面桶形畸变、水平电子枪扫描线、周期性信号撕裂抖动、RGB 三通道色差分离以及荧光屏暗角反光。',
    concepts: [
      'CRT 桶形弯曲：vec2 d = uv * 2.0 - 1.0; d *= 1.0 + dot(d, d) * curvature;',
      'RGB 色差分离 (Chromatic Aberration)：分别在 uv + offset、uv、uv - offset 采样红、绿、蓝三通道',
      '块级故障撕裂：把屏幕纵向切成随机条带，在故障脉冲瞬间给局部条带施加横向 UV 位移'
    ],
    steps: [
      '先编写一个高对比度的赛博 UI 画面函数 cyberScene(vec2 uv)（含发光六边形、波形示波器、霓虹网格），便于观察故障后处理。',
      '实现 CRT 桶形畸变函数 crtWarp(vec2 uv)，把超出 [0, 1] 边界的区域渲染为深黑显像管边框。',
      '加入周期性间歇故障脉冲 glitchPower：随机选择若干水平条带做横向撕裂偏移，并同步放大 RGB 色差分离。',
      '叠加电子枪水平扫描线、细微雪花噪点、滚动刷新亮带与球面暗角。'
    ],
    hints: [
      '间歇故障触发器：float glitchBurst = smoothstep(0.82, 0.96, sin(iTime * 2.7) * sin(iTime * 7.3)); 这样平时稳定清晰，隔一两秒突然炸裂一下，节奏最酷！',
      '条带撕裂偏移：float band = floor(uv.y * 18.0); float tear = (hash11(band + floor(iTime * 15.0)) - 0.5) * 0.14 * glitchBurst;',
      '扫描线：float scan = 0.86 + 0.14 * sin(warpedUv.y * iResolution.y * 1.5);'
    ],
    bonus: '尝试加上老电视的“开机横向一条白线瞬间展开”或“关机收缩成中心亮点”动画！',
    starterCode: `// Day 22: CRT 赛博故障 (CRT Cyber Glitch)
// 目标：对程序化赛博画面施加 CRT 曲率、水平扫描线、块级撕裂与 RGB 色差分离

vec2 crtCurve(vec2 uv) {
    // TODO 1: 实现老式显像管桶形畸变
    return uv;
}

vec3 cyberScene(vec2 uv) {
    // 基础测试图案，可自由替换为更酷的赛博界面
    vec2 p = uv - 0.5;
    float ring = smoothstep(0.015, 0.005, abs(length(p) - 0.22));
    return vec3(0.05, 0.1, 0.16) + vec3(0.1, 0.9, 1.0) * ring;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;

    // TODO 2: 添加间歇性水平条带撕裂故障与 RGB 色差分离采样
    // TODO 3: 叠加扫描线、滚屏亮带、雪花噪点与显像管黑框暗角

    vec3 col = cyberScene(crtCurve(uv));
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 22: CRT 赛博故障 (CRT Cyber Glitch)
float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    return fract(p * (p + p));
}

float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

vec2 crtCurve(vec2 uv) {
    vec2 d = uv * 2.0 - 1.0;
    vec2 offset = abs(d.yx) / vec2(4.5, 3.8);
    d = d + d * offset * offset;
    return d * 0.5 + 0.5;
}

// 待后处理的赛博朋克 HUD 场景
vec3 cyberScene(vec2 uv) {
    vec2 p = (uv - 0.5) * vec2(iResolution.x / iResolution.y, 1.0);
    vec3 col = vec3(0.025, 0.04, 0.08);

    // 赛博底纹网格
    vec2 g = abs(fract(p * 12.0) - 0.5);
    float grid = smoothstep(0.46, 0.495, max(g.x, g.y));
    col += vec3(0.06, 0.18, 0.28) * grid;

    // 旋转双层核心环与雷达刻度
    float r = length(p);
    float a = atan(p.y, p.x);
    float ring1 = smoothstep(0.012, 0.004, abs(r - 0.26));
    float ring2 = smoothstep(0.016, 0.004, abs(r - 0.20)) * step(0.0, sin(a * 6.0 + iTime * 2.2));
    float core  = smoothstep(0.06, 0.052, r);
    col += vec3(0.12, 0.92, 1.0) * (ring1 * 0.9 + ring2 * 1.1);
    col += vec3(1.0, 0.18, 0.58) * core * 0.95;

    // 中部实时示波器波形
    float wave = 0.065 * sin(p.x * 16.0 - iTime * 7.0) * exp(-abs(p.x) * 2.2);
    float line = smoothstep(0.014, 0.003, abs(p.y - wave));
    col += vec3(0.25, 1.0, 0.65) * line * 1.1;

    // 角落警告条
    float bar = step(abs(p.y - 0.34), 0.025) * step(abs(p.x), 0.42);
    float stripe = step(0.5, fract((p.x + p.y) * 18.0 - iTime * 1.6));
    col += vec3(1.0, 0.72, 0.12) * bar * stripe * 0.65;

    return col;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = crtCurve(fragCoord / iResolution.xy);

    // 显像管圆角黑框外裁剪
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
        fragColor = vec4(0.01, 0.01, 0.015, 1.0);
        return;
    }

    // 周期性赛博故障爆发强度
    float tStep = floor(iTime * 14.0);
    float burst = smoothstep(0.70, 0.95, sin(iTime * 2.3) * 0.5 + 0.5)
                + 0.45 * step(0.88, hash11(tStep));

    // 随机水平块级撕裂偏移
    float band = floor(uv.y * 22.0);
    float bandRnd = hash11(band + tStep * 13.7);
    float tear = (bandRnd - 0.5) * 0.12 * step(0.72, bandRnd) * burst;
    vec2 gUv = vec2(uv.x + tear, uv.y);

    // RGB 三通道色差分离
    float ca = 0.005 + 0.018 * burst;
    vec3 col;
    col.r = cyberScene(gUv + vec2(ca, 0.0)).r;
    col.g = cyberScene(gUv).g;
    col.b = cyberScene(gUv - vec2(ca, 0.0)).b;

    // 电子枪水平扫描线 + RGB 亚像素槽栅
    float scanline = 0.82 + 0.18 * sin(uv.y * iResolution.y * 1.65);
    float rollBar = 0.94 + 0.10 * exp(-pow(fract(uv.y - iTime * 0.18) - 0.5, 2.0) * 60.0);
    col *= scanline * rollBar;

    // 模拟电视雪花噪点
    float snow = (hash21(fragCoord + iTime * 120.0) - 0.5) * (0.06 + 0.10 * burst);
    col += snow;

    // CRT 边缘暗角
    vec2 vigUv = uv * (1.0 - uv);
    float vig = pow(clamp(vigUv.x * vigUv.y * 18.0, 0.0, 1.0), 0.28);
    col *= vig;

    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 23,
    day: 'Day 23',
    slug: 'synthwave-highway',
    title: '蒸汽波公路',
    subtitle: 'Synthwave 80s Outrun Grid & Retro Sun',
    chapter: 5,
    difficulty: 4,
    estimatedMinutes: 35,
    tags: ['透视地面投影', '蒸汽波落日', '抗锯齿网格', '80s霓虹'],
    source: { label: 'B站 Hankz__ · Shader 解析 18｜蒸汽波公路', url: BILIBILI_COLLECTION_URL },
    description:
      '80 年代复古未来主义美学巅峰！无需 3D 引擎，只需两行透视除法 (p.x / abs(p.y), 1.0 / abs(p.y)) 就能把 2D 网格投影成无限延伸的高速公路，上方配以经典百叶窗切割的粉橙巨型落日、远山轮廓与地平线紫红泛光！',
    concepts: [
      '平面透视投影：地平线下方令 z = 1.0 / (-uv.y), x = uv.x * z，瞬间获得真 3D 地面坐标！',
      '网格抗锯齿：用 fwidth(grid) 或随深度 z 衰减网格透明度，消除远景地平线摩尔纹闪烁',
      '百叶窗落日：在圆形太阳下半部按高度递增的间距切割水平透明条纹'
    ],
    steps: [
      '以地平线 y = 0.0 为界，上方绘制深紫→品红复古夜空与闪烁星星。',
      '在天空中央绘制经典蒸汽波渐变太阳（金黄→亮橙→洋红），并在太阳下半部分切出逐渐加宽的水平条纹。',
      '在地平线上添加紫黑低多边形远山剪影与粉紫色边缘发光。',
      '在地平线下方应用透视除法投影出向前疾驰的霓虹公路与两侧发光网格，并用地平线泛光柔化远处接缝。'
    ],
    hints: [
      '抗锯齿透视网格的核心秘密：\nvec2 grid = abs(fract(groundUv - 0.5) - 0.5) / fwidth(groundUv);\nfloat line = 1.0 - min(min(grid.x, grid.y), 1.0); 加上 fwidth() 远处瞬间丝滑无闪烁！',
      '高速向前行驶感只需让 groundUv.y += iTime * 3.0;',
      '公路车道线：在 abs(groundUv.x) < 1.35 的中央区域降低网格亮度，画两条亮粉色路肩边线和中央虚线！'
    ],
    bonus: '在公路中央加一辆 2D 剪影跑车尾灯，或让两侧地面网格随高度隆起变成峡谷！',
    starterCode: `// Day 23: 蒸汽波公路 (Synthwave Vaporwave Highway)
// 目标：利用透视除法投影无限滚动霓虹公路网格，配合百叶窗复古落日与远山

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    vec3 col = vec3(0.05, 0.01, 0.12);

    // TODO 1: 地平线 (uv.y > 0.0) 上方绘制渐变夜空、星星、百叶窗落日与远山
    // TODO 2: 地平线下方用 z = 0.45 / (-uv.y) 做透视投影，绘制抗锯齿滚动霓虹网格公路
    // TODO 3: 在地平线叠加霓虹洋红泛光带

    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 23: 蒸汽波公路 (Synthwave Vaporwave Highway)
float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    float horizon = -0.02;
    vec3 col = vec3(0.0);

    if (uv.y >= horizon) {
        // 复古紫黑夜空
        float sy = uv.y - horizon;
        col = mix(vec3(0.28, 0.05, 0.36), vec3(0.03, 0.01, 0.11), smoothstep(0.0, 0.52, sy));

        // 夜空繁星
        vec2 sid = floor(uv * 55.0);
        vec2 sf = fract(uv * 55.0) - 0.5;
        float sn = hash21(sid);
        if (sn > 0.93) {
            col += vec3(0.9, 0.85, 1.0) * smoothstep(0.14, 0.02, length(sf)) * smoothstep(0.05, 0.35, sy);
        }

        // 蒸汽波渐变百叶窗落日
        vec2 sunP = uv - vec2(0.0, 0.18);
        float dSun = length(sunP);
        col += vec3(1.0, 0.20, 0.55) * exp(-dSun * 3.8) * 0.55;

        if (dSun < 0.20) {
            float sunGrad = clamp((sunP.y + 0.20) / 0.40, 0.0, 1.0);
            vec3 sunCol = mix(vec3(1.0, 0.14, 0.52), vec3(1.0, 0.86, 0.22), sunGrad);
            // 下半部百叶窗条纹切割
            float stripeWave = sin((sunP.y - iTime * 0.025) * 90.0);
            float cutThreshold = mix(0.65, -1.2, smoothstep(-0.18, 0.04, sunP.y));
            float stripes = smoothstep(cutThreshold - 0.15, cutThreshold + 0.15, stripeWave);
            float disk = smoothstep(0.198, 0.192, dSun);
            col = mix(col, sunCol, disk * stripes);
        }

        // 两侧远山剪影与电光紫描边
        float ridge = 0.03 + 0.08 * abs(sin(uv.x * 4.5 + 0.4)) + 0.045 * abs(cos(uv.x * 11.0 - 0.8));
        ridge *= smoothstep(0.08, 0.45, abs(uv.x));
        float mtnH = horizon + ridge;
        float mtnMask = smoothstep(mtnH + 0.004, mtnH - 0.004, uv.y);
        float mtnRim = smoothstep(0.009, 0.001, abs(uv.y - mtnH));
        col = mix(col, vec3(0.06, 0.02, 0.14), mtnMask);
        col += vec3(1.0, 0.22, 0.78) * mtnRim * 0.85;
    } else {
        // 透视除法生成无限滚动地面
        float dy = max(horizon - uv.y, 0.002);
        float z = 0.42 / dy;
        float x = uv.x * z;
        vec2 gUv = vec2(x, z + iTime * 3.6);

        // 抗锯齿霓虹网格
        vec2 fw = max(fwidth(gUv), vec2(0.002));
        vec2 grid = abs(fract(gUv - 0.5) - 0.5) / fw;
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);

        float fog = exp(-z * 0.10);
        col = vec3(0.04, 0.01, 0.10);

        // 中央高速公路车道 vs 两侧赛博霓虹格网
        float roadMask = smoothstep(1.28, 1.20, abs(x));
        vec3 sideGridCol = vec3(0.95, 0.18, 0.78) * line * (1.0 - roadMask * 0.72);
        col += sideGridCol * fog * 1.15;

        // 公路发光边线与疾驰虚线
        float curb = smoothstep(0.11, 0.02, abs(abs(x) - 1.24));
        float dash = smoothstep(0.06, 0.01, abs(x)) * step(0.42, fract(gUv.y * 0.5));
        col += vec3(0.16, 0.92, 1.0) * (curb * 1.4 + dash * 1.1) * fog;

        // 路面落日微弱反光
        col += vec3(0.95, 0.25, 0.58) * exp(-abs(uv.x) * 4.5) * exp(-dy * 4.0) * 0.28;
    }

    // 地平线强泛光带，无缝衔接天地
    float hGlow = exp(-abs(uv.y - horizon) * 26.0);
    col += vec3(1.0, 0.26, 0.72) * hGlow * 0.95;

    col = 1.0 - exp(-col * 1.2);
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 24,
    day: 'Day 24',
    slug: 'warp-wormhole',
    title: '光速虫洞',
    subtitle: 'Warp Speed Wormhole Tunnel',
    chapter: 5,
    difficulty: 4,
    estimatedMinutes: 35,
    tags: ['柱面隧道映射', '弯曲中心轴', '超光速星轨', '蓝移辉光'],
    source: { label: 'B站 Hankz__ · Shader 解析 19｜光速虫洞', url: BILIBILI_COLLECTION_URL },
    description:
      '体验星际穿越中的超光速虫洞跃迁！把屏幕极坐标映射为无限深邃的圆柱隧道 (angle, depth = 1/r)，再让隧道中心随深度正弦弯曲，叠加上高速掠过的星轨拉丝、时空扭曲网格与中心奇点蓝白辉光！',
    concepts: [
      '经典 3D 隧道投影：depth = 1.0 / (r + eps), angle = atan(p.y, p.x)，仅 2 行代码实现无限圆柱壁',
      '弯曲虫洞秘诀：用深度估算偏移 tunnelCenter = vec2(sin(z), cos(z))，使前方视野不断蜿蜒转向',
      '速度线拉丝：沿深度轴高度压缩高频噪声，配合 iTime 快速冲刺，瞬间产生光速推背感'
    ],
    steps: [
      '先做缓慢摇摆的镜头偏心，计算像素到弯曲隧道中心的极坐标 (r, a) 与透视深度 z = 0.65 / (r + 0.05)。',
      '构造隧道内壁纹理：在 (a / TAU * N, z - iTime * speed) 空间叠加 FBM 能量等离子带与纵横时空网格。',
      '叠加高速向四周放射拉伸的超光速星轨流线（高频角度切片 × 纵向拉长亮条）。',
      '在隧道最深处叠加耀眼蓝白跃迁奇点光，并用平滑深度衰减消除中心无限高频走样。'
    ],
    hints: [
      '为了避免隧道接缝，角度坐标 a 乘以整数倍后再代入周期函数 sin/cos，或把 vec2(cos(a), sin(a)) 直接传入噪声！',
      '弯曲视角技巧：float z = 0.65 / (length(uv) + 0.06); vec2 p = uv + 0.14 * vec2(sin(iTime * 0.9 + z * 0.35), cos(iTime * 0.7 + z * 0.3));',
      '中心奇点辉光：float coreGlow = exp(-length(uv) * 5.2); 既美化视觉，又完美遮盖 1/r 在 r→0 处的锯齿！'
    ],
    bonus: '按住鼠标改变飞船偏航方向，或者加入“曲速加速/减速”呼吸脉冲！',
    starterCode: `// Day 24: 光速虫洞 (Warp Speed Wormhole Tunnel)
// 目标：通过柱面极坐标隧道映射 (angle, 1/r) 与高速拉丝星轨渲染星际虫洞穿越

#define TAU 6.2831853

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 1: 计算隧道中心偏移与透视深度 z = 0.65 / (r + 0.05)
    // TODO 2: 在柱面空间 (angle, z - iTime * speed) 绘制能量等离子壁与光速星轨
    // TODO 3: 在隧道尽头叠加蓝白跃迁奇点辉光

    vec3 col = vec3(0.01, 0.02, 0.06);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 24: 光速虫洞 (Warp Speed Wormhole Tunnel)
#define TAU 6.2831853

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

    // 隧道轻微摇摆与随深度弯曲的中心轴
    float r0 = length(uv);
    float zEst = 0.55 / (r0 + 0.08);
    vec2 bend = 0.09 * vec2(sin(iTime * 1.1 + zEst * 0.45), cos(iTime * 0.85 + zEst * 0.35));
    vec2 p = uv + bend * smoothstep(0.0, 0.45, r0);

    float r = length(p);
    float a = atan(p.y, p.x);
    float z = 0.65 / (r + 0.045);

    // 旋转前进的柱面坐标（无接缝角度映射）
    float swirl = a + z * 0.28 - iTime * 0.6;
    vec2 cyl = vec2(cos(swirl), sin(swirl));
    float speedZ = z - iTime * 5.8;

    // 虫洞等离子能量壁
    float n1 = noise(cyl * 2.5 + vec2(speedZ * 0.35, iTime * 0.4));
    float n2 = noise(cyl * 5.2 - vec2(speedZ * 0.6, -iTime * 0.8));
    float rings = sin(speedZ * 2.8) * 0.5 + 0.5;
    float energy = pow(n1 * 0.65 + n2 * 0.45, 1.7);

    vec3 col = vec3(0.01, 0.015, 0.05);
    vec3 cDeep = vec3(0.16, 0.10, 0.65);
    vec3 cCyan = vec3(0.10, 0.78, 1.00);
    vec3 cPink = vec3(0.85, 0.25, 0.95);

    vec3 wallCol = mix(cDeep, cCyan, energy);
    wallCol = mix(wallCol, cPink, pow(rings, 3.0) * 0.55);

    float depthFade = smoothstep(0.03, 0.24, r);
    col += wallCol * (0.45 + 1.35 * energy) * depthFade;

    // 超光速放射星轨拉丝
    float sectorCount = 36.0;
    float sectorId = floor((a / TAU + 0.5) * sectorCount);
    float sectorF = fract((a / TAU + 0.5) * sectorCount) - 0.5;
    float rnd = hash21(vec2(sectorId, 3.17));
    float streakPhase = fract(z * 0.24 - iTime * (1.8 + rnd * 1.4) + rnd * 7.0);
    float streak = smoothstep(0.14, 0.0, abs(sectorF)) * smoothstep(0.0, 0.15, streakPhase) * smoothstep(0.85, 0.15, streakPhase);
    col += mix(cCyan, vec3(1.0), 0.7) * streak * depthFade * 1.35;

    // 尽头跃迁奇点蓝白强光
    float core = exp(-r * 6.5);
    col += mix(cCyan, vec3(0.95, 0.98, 1.0), core) * core * 1.9;

    col = 1.0 - exp(-col * 1.15);
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 25,
    day: 'Day 25',
    slug: 'neon-corridor',
    title: '霓虹走廊',
    subtitle: '3D Raymarched Neon Corridor & Reflections',
    chapter: 5,
    difficulty: 4,
    estimatedMinutes: 40,
    tags: ['3D光线步进', '空间重复mod', '霓虹灯框', '体积光晕'],
    source: { label: 'B站 Hankz__ · Shader 解析 21｜霓虹走廊', url: BILIBILI_COLLECTION_URL },
    description:
      '正式跨越 2D 与 3D 的边界！用 3D Raymarching 沿着一条无限延伸的矩形赛博走廊向前穿梭：每隔一段距离通过 mod(p.z, spacing) 重复放置发光霓虹拱门，配合步进过程中的发光累加（Volumetric Glow）与湿滑地面倒影！',
    concepts: [
      '3D 相机射线：ro = vec3(0, 0, iTime * speed), rd = normalize(vec3(uv, 1.2))',
      '走廊内部镂空 SDF：用大盒子取反 (-sdBox) 构建走廊四壁，再用 mod(p.z, 2.2) 无限排列霓虹灯门框',
      '步进辉光累加 (Glow Accumulation)：每步累加 glow += 0.01 / (0.04 + dNeon*dNeon)，天然自带体积霓虹光雾！'
    ],
    steps: [
      '构建向前高速推进的 3D 摄像机射线 (ro, rd)，并加入微弱镜头倾斜与起伏。',
      '编写走廊 SDF：包括无限矩形墙壁管道，以及沿 Z 轴周期重复的发光霓虹门框 dNeon。',
      '编写 Raymarching 主循环：前进同时记录到霓虹灯框的最小距离并持续累加体积辉光。',
      '命中墙壁后计算法线与暗金属微光，叠加距离指数雾与累加的青/品红双色霓虹光雾。'
    ],
    hints: [
      '中空管道的最简 SDF：float walls = -max(abs(p.x) - 1.35, abs(p.y) - 0.95); 内部为正，碰到墙为 0！',
      '霓虹灯框 SDF：把 p.z 做周期折叠 pz = mod(p.z, 2.4) - 1.2，再求到矩形外框的距离 length(vec2(max(abs(p.x) - 1.22, abs(p.y) - 0.84), pz)) - 0.045！',
      '每个霓虹门框可以用 floor(p.z / 2.4) 作为编号，交替切换赛博青与电光品红！'
    ],
    bonus: '试着让走廊每隔几步轻轻左右转弯（p.x += sin(p.z * 0.15) * 1.2），体验电影级穿梭镜头！',
    starterCode: `// Day 25: 霓虹走廊 (3D Neon Corridor)
// 目标：使用 3D Raymarching + Z轴空间重复 + 步进体积辉光，打造无限霓虹赛博走廊

// TODO 1: 定义走廊四壁与 Z 轴重复霓虹门框的 3D SDF
float mapWalls(vec3 p) {
    return 1.2 - max(abs(p.x), abs(p.y));
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 2: 构建向前穿梭的相机射线 (ro, rd)
    // TODO 3: Raymarching 步进求交，同时累加霓虹门框体积辉光与远雾

    vec3 col = vec3(0.02, 0.02, 0.05);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 25: 霓虹走廊 (3D Neon Corridor)
mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

vec2 bendPath(float z) {
    return vec2(sin(z * 0.14) * 0.9, cos(z * 0.11) * 0.25);
}

float sdNeonGate(vec3 p, out float gateId) {
    float spacing = 2.4;
    gateId = floor(p.z / spacing);
    vec3 q = p;
    q.z = mod(q.z, spacing) - 0.5 * spacing;

    // 沿走廊内壁贴合的矩形霓虹灯管
    float frame = abs(max(abs(q.x) - 1.24, abs(q.y) - 0.86));
    return length(vec2(frame, q.z)) - 0.032;
}

float sdCorridor(vec3 p) {
    p.xy -= bendPath(p.z);
    float wall = -max(abs(p.x) - 1.32, abs(p.y) - 0.94);
    // 墙面结构凹槽纹理
    float rib = 0.015 * sin(p.z * 8.0) * step(abs(p.y), 0.88);
    return wall + rib;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    float travelZ = iTime * 3.8;
    vec3 ro = vec3(bendPath(travelZ), travelZ);
    vec3 lookAt = vec3(bendPath(travelZ + 3.2), travelZ + 3.2);

    vec3 fwd = normalize(lookAt - ro);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
    vec3 up = cross(fwd, right);
    vec3 rd = normalize(fwd * 1.25 + right * uv.x + up * uv.y);
    rd.xy *= rot(sin(iTime * 0.6) * 0.08);

    float t = 0.0;
    vec3 glowAcc = vec3(0.0);
    bool hit = false;

    for (int i = 0; i < 72; i++) {
        vec3 p = ro + rd * t;
        vec3 lp = p;
        lp.xy -= bendPath(p.z);

        float gid;
        float dGate = sdNeonGate(lp, gid);
        float dWall = sdCorridor(p);
        float d = min(dWall, dGate);

        // 交替青蓝与电光粉霓虹色
        vec3 gateCol = (mod(gid, 2.0) < 0.5)
            ? vec3(0.08, 0.85, 1.0)
            : vec3(1.0, 0.16, 0.64);
        // 步进过程中累加霓虹体积辉光
        glowAcc += gateCol * (0.0042 / (0.018 + dGate * dGate)) * exp(-t * 0.075);

        if (d < 0.003 || t > 38.0) {
            hit = (d < 0.003);
            break;
        }
        t += min(d * 0.85, 0.65);
    }

    vec3 col = vec3(0.015, 0.012, 0.035);
    if (hit) {
        vec3 p = ro + rd * t;
        vec3 lp = p;
        lp.xy -= bendPath(p.z);
        // 走廊深色金属地板网格微反光
        float floorMask = smoothstep(-0.85, -0.92, lp.y);
        float tile = smoothstep(0.46, 0.49, max(abs(fract(lp.x * 2.0) - 0.5), abs(fract(p.z * 0.8) - 0.5)));
        vec3 surf = vec3(0.04, 0.045, 0.07) + vec3(0.08, 0.14, 0.22) * tile * floorMask;
        float fog = exp(-t * 0.085);
        col = mix(col, surf, fog);
    }

    col += glowAcc;
    col = 1.0 - exp(-col * 1.15);
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 26,
    day: 'Day 26',
    slug: 'raymarching-sdf-basics',
    title: '3D Raymarching 光影基础',
    subtitle: 'Sphere Tracing, Normals, Soft Shadows & AO',
    chapter: 6,
    difficulty: 4,
    estimatedMinutes: 45,
    tags: ['Sphere Tracing', '中心差分法线', '软阴影与AO', 'Inigo Quilez'],
    source: { label: 'Shadertoy 经典 · Inigo Quilez Raymarching', url: 'https://iquilezles.org/articles/distfunctions/' },
    description:
      'Shadertoy 3D 创作的绝对基石！亲手搭建一套完整的 3D 光线步进渲染器：轨道旋转相机、基础 3D SDF 布尔组合雕像（圆环 + 镂空盒 + 浮动球）、中心差分法线、Blinn-Phong 漫反射/高光、环境光遮蔽 (AO) 与 3D 软阴影。',
    concepts: [
      'Sphere Tracing：每次安全前进距离等于当前点到场景的最小 SDF 值 d = map(p)',
      '四面体/中心差分法线：采样 4~6 个微小偏移点求出精确 3D 表面法线',
      '完整物理感三件套：主光漫反射 + 3D 软阴影 + 5 步快速环境光遮蔽 (Ambient Occlusion)'
    ],
    steps: [
      '编写包含棋盘格地面与居中几何雕塑（圆角盒挖空球体 + 旋转圆环）的 map(vec3 p) 函数，返回 vec2(dist, matId)。',
      '实现 raymarch(ro, rd) 主循环与 calcNormal(p) 法线估算函数。',
      '实现 3D 软阴影 calcSoftShadow(ro, rd) 与环境光遮蔽 calcAO(p, n)。',
      '组合主光、天光补光、地面背光、菲涅尔边缘高光与 Gamma 校正（pow(col, vec3(0.4545))），感受照片级 3D 渲染质感！'
    ],
    hints: [
      '3D 圆环 SDF：float sdTorus(vec3 p, vec2 t) { vec2 q = vec2(length(p.xz) - t.x, p.y); return length(q) - t.y; }',
      '快速环境光遮蔽 AO：沿法线方向取 5 个点 p + n * h，累加 (h - map(p + n * h)) * weight，缝隙处自然变暗，立体感瞬间翻倍！',
      '最后别忘了线性转 sRGB Gamma 校正：col = pow(col, vec3(0.4545)); 这是 3D 光照看起来“高级不发灰”的关键！'
    ],
    bonus: '尝试在雕塑内部加上真正的二次反射射线（Bounce Reflection），让金属圆环映出棋盘格地面！',
    starterCode: `// Day 26: 3D Raymarching 光影基础 (Sphere Tracing Studio)
// 目标：搭建完整 3D 光线步进管线（SDF 雕像、法线、软阴影、AO 与 PBR 感三点光）

float sdSphere(vec3 p, float r) { return length(p) - r; }
float sdTorus(vec3 p, vec2 t) { vec2 q = vec2(length(p.xz) - t.x, p.y); return length(q) - t.y; }

// TODO 1: 编写 3D 场景距离场 map(vec3 p)（地面 + 几何雕塑）
vec2 map(vec3 p) {
    float floorD = p.y + 0.5;
    float objD = sdSphere(p - vec3(0.0, 0.1, 0.0), 0.55);
    return (floorD < objD) ? vec2(floorD, 1.0) : vec2(objD, 2.0);
}

// TODO 2: 实现 calcNormal、softShadow 与 calcAO

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 3: 构建轨道相机 -> Raymarching -> 三点光照 + Gamma 校正
    vec3 col = vec3(0.08, 0.10, 0.14);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 26: 3D Raymarching 光影基础 (Sphere Tracing Studio)
mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

float sdRoundBox(vec3 p, vec3 b, float r) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float sdTorus(vec3 p, vec2 t) {
    vec2 q = vec2(length(p.xz) - t.x, p.y);
    return length(q) - t.y;
}

vec2 opU(vec2 a, vec2 b) { return (a.x < b.x) ? a : b; }

vec2 map(vec3 p) {
    // 地面 (mat 1)
    vec2 res = vec2(p.y + 0.65, 1.0);

    // 居中旋转雕像：镂空圆角立方体 (mat 2)
    vec3 q = p - vec3(0.0, 0.05, 0.0);
    q.xz *= rot(iTime * 0.45);
    q.xy *= rot(0.35 * sin(iTime * 0.6));
    float box = sdRoundBox(q, vec3(0.42), 0.06);
    float cut = length(q) - 0.54;
    float sculpture = max(box, -cut);
    res = opU(res, vec2(sculpture, 2.0));

    // 内部悬浮金色核心球 (mat 3)
    float core = length(p - vec3(0.0, 0.05 + 0.06 * sin(iTime * 2.2), 0.0)) - 0.24;
    res = opU(res, vec2(core, 3.0));

    // 环绕倾斜青色圆环 (mat 4)
    vec3 tp = p - vec3(0.0, 0.05, 0.0);
    tp.yz *= rot(0.55 + iTime * 0.6);
    tp.xz *= rot(iTime * 0.5);
    float torus = sdTorus(tp, vec2(0.86, 0.065));
    res = opU(res, vec2(torus, 4.0));

    return res;
}

vec3 calcNormal(vec3 p) {
    vec2 e = vec2(0.001, 0.0);
    return normalize(vec3(
        map(p + e.xyy).x - map(p - e.xyy).x,
        map(p + e.yxy).x - map(p - e.yxy).x,
        map(p + e.yyx).x - map(p - e.yyx).x
    ));
}

float calcSoftShadow(vec3 ro, vec3 rd) {
    float res = 1.0;
    float t = 0.03;
    for (int i = 0; i < 36; i++) {
        float h = map(ro + rd * t).x;
        if (h < 0.001) return 0.0;
        res = min(res, 10.0 * h / t);
        t += clamp(h, 0.02, 0.25);
        if (t > 12.0) break;
    }
    return clamp(res, 0.0, 1.0);
}

float calcAO(vec3 p, vec3 n) {
    float occ = 0.0, sca = 1.0;
    for (int i = 0; i < 5; i++) {
        float h = 0.02 + 0.14 * float(i) / 4.0;
        float d = map(p + h * n).x;
        occ += (h - d) * sca;
        sca *= 0.85;
    }
    return clamp(1.0 - 2.4 * occ, 0.0, 1.0);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    float camAng = iTime * 0.25;
    if (iMouse.z > 0.0) camAng = (iMouse.x / iResolution.x - 0.5) * 6.28318;
    vec3 ro = vec3(sin(camAng) * 3.1, 1.15, cos(camAng) * 3.1);
    vec3 ta = vec3(0.0, -0.05, 0.0);

    vec3 fwd = normalize(ta - ro);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
    vec3 up = cross(fwd, right);
    vec3 rd = normalize(fwd * 1.55 + right * uv.x + up * uv.y);

    vec3 bg = mix(vec3(0.10, 0.13, 0.20), vec3(0.03, 0.04, 0.08), uv.y + 0.5);
    vec3 col = bg;

    float t = 0.0;
    float matId = -1.0;
    for (int i = 0; i < 90; i++) {
        vec2 h = map(ro + rd * t);
        if (h.x < 0.001) {
            matId = h.y;
            break;
        }
        t += h.x;
        if (t > 24.0) break;
    }

    if (matId > 0.0) {
        vec3 p = ro + rd * t;
        vec3 n = calcNormal(p);
        vec3 v = -rd;

        vec3 albedo = vec3(0.5);
        float rough = 0.4;
        if (matId < 1.5) {
            float chk = mod(floor(p.x * 1.5) + floor(p.z * 1.5), 2.0);
            albedo = mix(vec3(0.14, 0.16, 0.21), vec3(0.26, 0.29, 0.36), chk);
            rough = 0.65;
        } else if (matId < 2.5) {
            albedo = vec3(0.82, 0.85, 0.90);
            rough = 0.28;
        } else if (matId < 3.5) {
            albedo = vec3(1.0, 0.68, 0.20);
            rough = 0.15;
        } else {
            albedo = vec3(0.18, 0.78, 0.95);
            rough = 0.22;
        }

        vec3 lDir = normalize(vec3(0.65, 0.85, 0.45));
        vec3 hVec = normalize(lDir + v);
        float sh = calcSoftShadow(p + n * 0.005, lDir);
        float ao = calcAO(p, n);

        float diff = max(dot(n, lDir), 0.0);
        float spec = pow(max(dot(n, hVec), 0.0), mix(64.0, 12.0, rough));
        float skyDiff = 0.5 + 0.5 * n.y;
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 4.0);

        vec3 lin = vec3(0.0);
        lin += vec3(1.35, 1.25, 1.12) * diff * sh;
        lin += vec3(0.28, 0.40, 0.62) * skyDiff * ao;
        lin += vec3(0.22, 0.18, 0.16) * max(dot(n, -lDir), 0.0) * ao;

        col = albedo * lin;
        col += vec3(1.0, 0.96, 0.90) * spec * sh * (1.0 - rough * 0.7);
        col += vec3(0.42, 0.65, 1.0) * fresnel * ao * 0.35;

        col = mix(col, bg, 1.0 - exp(-0.0028 * t * t));
    }

    col = pow(clamp(col, 0.0, 1.0), vec3(0.4545));
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 27,
    day: 'Day 27',
    slug: 'liquid-metaballs',
    title: '液态金属融合',
    subtitle: 'Smooth Min Metaballs & Chrome Env Reflection',
    chapter: 6,
    difficulty: 4,
    estimatedMinutes: 40,
    tags: ['smin平滑融合', '液态金属', '菲涅尔反射', '环境贴图'],
    source: { label: 'Shadertoy 经典 · Smooth Minimum Metaballs', url: 'https://iquilezles.org/articles/smin/' },
    description:
      '体验 SDF 最具魔力的魔法算子：多项式平滑并集 smin(a, b, k)！让 6 颗在空中互相吸引环绕的水银球在靠近时像真液态金属一样拉丝粘连融合，并配合程序化霓虹工作室环境反射与虹彩菲涅尔边缘着色！',
    concepts: [
      '平滑并集公式：h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h);',
      '镜面反射向量 R = reflect(rd, normal) 采样程序化 HDR 灯光摄影棚环境',
      '镀铬/液态水银的视觉精髓：高对比度明暗反射条带 + 边缘轻微薄膜虹彩'
    ],
    steps: [
      '实现多项式平滑并集函数 smin(float a, float b, float k)。',
      '在 map(vec3 p) 中让 6 颗不同半径的球体沿三维利萨如轨道运动，用 smin(..., 0.42) 平滑融合为一个有机水银团。',
      '编写程序化 HDR 摄影棚环境函数 sampleEnv(vec3 dir)，包含顶灯软箱、霓虹侧灯条与深暗地平线。',
      'Raymarching 命中表面后计算反射向量 R，叠加高光软箱反射、薄膜虹彩 Fresnel 与柔和辉光背景。'
    ],
    hints: [
      '液态金属想要看起来“像水银一样高级”，环境贴图必须有极大的明暗反差：暗黑背景 + 几条锐利的超亮灯带（smoothstep(0.82, 0.96, sin(...))）！',
      '给薄膜虹彩加一点点色散：vec3 iri = 0.5 + 0.5 * cos(6.28318 * (fresnel * 1.4 + iTime * 0.1 + vec3(0.0, 0.33, 0.67)));',
      '为了避免过大的 k 导致步进略微过冲，可以在 Raymarching 循环中乘以 0.85 的安全步长系数。'
    ],
    bonus: '尝试把中心球改成透明玻璃折射（refract + 色散）而不是金属反射！',
    starterCode: `// Day 27: 液态金属融合 (Metaballs & Smooth Min)
// 目标：利用多项式 smin 平滑融合多颗动态球体，并渲染镀铬水银环境反射

float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}

// TODO 1: 在 map(vec3 p) 中用 smin 融合 6 颗三维轨道运动球体
float map(vec3 p) {
    return length(p) - 0.6;
}

// TODO 2: 编写高对比度程序化 HDR 摄影棚环境 sampleEnv(vec3 r)
// TODO 3: Raymarching -> 法线 -> 金属镜面反射与虹彩 Fresnel

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    vec3 col = vec3(0.04, 0.05, 0.09);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 27: 液态金属融合 (Metaballs & Smooth Min)
float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}

float map(vec3 p) {
    float d = 1e5;
    for (int i = 0; i < 6; i++) {
        float fi = float(i);
        float t = iTime * (0.65 + fi * 0.11) + fi * 1.35;
        vec3 c = vec3(
            sin(t * 1.1 + fi) * 0.68,
            cos(t * 0.9 + fi * 2.1) * 0.52,
            sin(t * 0.75 - fi * 1.7) * 0.58
        );
        float r = 0.28 + 0.08 * sin(fi * 2.3 + iTime);
        d = smin(d, length(p - c) - r, 0.44);
    }
    return d;
}

vec3 calcNormal(vec3 p) {
    vec2 e = vec2(0.001, 0.0);
    return normalize(vec3(
        map(p + e.xyy) - map(p - e.xyy),
        map(p + e.yxy) - map(p - e.yxy),
        map(p + e.yyx) - map(p - e.yyx)
    ));
}

// 高对比度赛博摄影棚 HDR 环境反射
vec3 sampleEnv(vec3 r) {
    vec3 col = mix(vec3(0.03, 0.04, 0.08), vec3(0.12, 0.16, 0.28), r.y * 0.5 + 0.5);
    // 顶部亮白柔光箱
    col += vec3(1.8, 1.9, 2.1) * smoothstep(0.58, 0.88, r.y);
    // 左侧青蓝霓虹灯带
    col += vec3(0.2, 1.4, 2.2) * smoothstep(0.62, 0.92, dot(r, normalize(vec3(-0.8, 0.25, 0.4))));
    // 右侧洋红暖灯带
    col += vec3(2.0, 0.35, 1.1) * smoothstep(0.65, 0.92, dot(r, normalize(vec3(0.85, -0.1, 0.35))));
    // 环绕细亮条纹增强水银流动感
    float band = smoothstep(0.86, 0.97, sin(r.y * 12.0 + r.x * 5.0));
    col += vec3(0.9, 0.95, 1.0) * band * 0.9;
    return col;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    float ang = iTime * 0.22;
    if (iMouse.z > 0.0) ang = (iMouse.x / iResolution.x - 0.5) * 6.28318;
    vec3 ro = vec3(sin(ang) * 2.85, 0.25, cos(ang) * 2.85);
    vec3 fwd = normalize(-ro);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
    vec3 up = cross(fwd, right);
    vec3 rd = normalize(fwd * 1.55 + right * uv.x + up * uv.y);

    // 暗调渐变背景与中心微光
    vec3 col = mix(vec3(0.025, 0.03, 0.065), vec3(0.07, 0.08, 0.14), 1.0 - length(uv));

    float t = 0.0;
    bool hit = false;
    for (int i = 0; i < 80; i++) {
        float d = map(ro + rd * t);
        if (d < 0.001) {
            hit = true;
            break;
        }
        t += d * 0.85;
        if (t > 12.0) break;
    }

    if (hit) {
        vec3 p = ro + rd * t;
        vec3 n = calcNormal(p);
        vec3 v = -rd;
        vec3 refl = reflect(rd, n);

        float ndv = max(dot(n, v), 0.0);
        float fresnel = pow(1.0 - ndv, 3.5);

        vec3 envCol = sampleEnv(refl);
        // 薄膜干涉虹彩边缘
        vec3 iridescence = 0.5 + 0.5 * cos(6.28318 * (fresnel * 1.3 + n.y * 0.35 + vec3(0.0, 0.33, 0.67)));

        col = envCol * mix(vec3(0.75, 0.82, 0.92), iridescence * 1.25, 0.25 + 0.55 * fresnel);
        col += vec3(1.0) * pow(max(dot(refl, normalize(vec3(0.4, 0.8, 0.5))), 0.0), 48.0) * 0.8;
    }

    col = 1.0 - exp(-col * 1.05);
    col = pow(col, vec3(0.4545));
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 28,
    day: 'Day 28',
    slug: 'infinite-cyber-city',
    title: '无限赛博城市',
    subtitle: 'Domain Repetition & Procedural Neon Skyline',
    chapter: 6,
    difficulty: 5,
    estimatedMinutes: 45,
    tags: ['无限空间重复', '程序化建筑', '发光窗户', '高度体积雾'],
    source: { label: 'Shadertoy 经典 · Domain Repetition City', url: 'https://iquilezles.org/articles/sdfrepetition/' },
    description:
      '只用 100 行 GLSL 渲染一整座望不到尽头的赛博朋克不夜城！通过 XZ 平面无限域重复 (mod / floor) 为每个街区格子随机生成不同高度的摩天大楼，再给墙面贴上程序化霓虹万家灯火窗户与迷离夜空雾！',
    concepts: [
      'XZ 平面无限域重复：id = floor(p.xz / cell), q.xz = mod(p.xz, cell) - 0.5 * cell',
      '防止相邻网格高度跳变导致光线过冲：限制最大步长，或把单栋楼限制在格子中心留出安全街道间隙',
      '无需纹理贴图：利用 fract(p.xy * freq) 和网格哈希即可为摩天大楼生成错落亮灭的写字楼霓虹灯窗！'
    ],
    steps: [
      '设置高空俯冲巡航摄像机，掠过无限延伸的赛博都市天际线。',
      '编写 map(vec3 p)：对 p.xz 划分城市街区，用 hash21(id) 决定每栋大楼的随机高度，留出宽阔中央大道不放建筑。',
      '在 Raymarching 时注意使用较小安全步长（避免跨格跳进更高的邻楼），命中后计算法线与建筑 ID。',
      '为大楼侧面生成程序化发光窗户格点、楼顶红色航空警示灯、街道霓虹光雾与远景指数雾！'
    ],
    hints: [
      '跨格安全步进经典技巧：算出当前点到格子边界的距离，或者简单地控制大楼宽度小于 cell * 0.36 且每次步进 t += min(d * 0.72, 0.55)，即可零瑕疵！',
      '程序化窗户：float win = step(0.35, fract(p.y * 5.0)) * step(0.3, fract((p.x + p.z) * 4.5)); 再乘上 hash21(floor(vec2(p.x + p.z, p.y) * 4.5)) 判断这扇窗是否亮灯！',
      '高空高度雾 exp(-p.y * 0.5) 让街道底部弥漫浓郁赛博青紫雾气，摩天楼尖探出雾海，超级震撼！'
    ],
    bonus: '在中央大道半空中加入几道迎面飞驰的红白穿梭飞车流光！',
    starterCode: `// Day 28: 无限赛博城市 (Domain Repetition Skyline)
// 目标：利用 XZ 平面无限域重复生成随机高度摩天楼群，叠加万家灯火窗户与赛博高度雾

float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

// TODO 1: 在 map(vec3 p) 中对 p.xz 做无限街区重复，每格按 hash21(id) 生成不同高度大楼
float map(vec3 p) {
    return p.y;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 2: 构建高空巡航相机并执行安全 Raymarching
    // TODO 3: 绘制建筑程序化霓虹灯窗、楼顶霓虹边与城市高度雾

    vec3 col = vec3(0.03, 0.02, 0.08);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 28: 无限赛博城市 (Domain Repetition Skyline)
float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

float sdBox(vec3 p, vec3 b) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float map(vec3 p, out vec2 cellId, out float bHeight) {
    float cell = 2.4;
    cellId = floor(p.xz / cell);
    vec3 q = p;
    q.xz = mod(p.xz, cell) - 0.5 * cell;

    // 中央留出宽阔飞行大道
    float isAvenue = step(abs(cellId.x + 0.5), 0.6);
    float rnd = hash21(cellId);
    bHeight = mix(0.9 + rnd * 4.4, 0.05, isAvenue);

    float w = 0.62 + 0.16 * fract(rnd * 13.7);
    float bldg = sdBox(q - vec3(0.0, bHeight * 0.5, 0.0), vec3(w, bHeight * 0.5, w));
    float ground = p.y;
    return min(ground, bldg);
}

float mapDist(vec3 p) {
    vec2 id; float h;
    return map(p, id, h);
}

vec3 calcNormal(vec3 p) {
    vec2 e = vec2(0.005, 0.0);
    return normalize(vec3(
        mapDist(p + e.xyy) - mapDist(p - e.xyy),
        mapDist(p + e.yxy) - mapDist(p - e.yxy),
        mapDist(p + e.yyx) - mapDist(p - e.yyx)
    ));
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // 掠过中央大道的高空巡航相机
    vec3 ro = vec3(sin(iTime * 0.35) * 0.45, 3.6 + sin(iTime * 0.5) * 0.25, iTime * 4.5);
    vec3 ta = ro + vec3(sin(iTime * 0.25) * 0.6, -0.55, 4.5);
    vec3 fwd = normalize(ta - ro);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
    vec3 up = cross(fwd, right);
    vec3 rd = normalize(fwd * 1.35 + right * uv.x + up * uv.y);

    // 赛博夜空渐变
    vec3 fogCol = mix(vec3(0.18, 0.05, 0.26), vec3(0.03, 0.05, 0.14), clamp(rd.y * 2.5 + 0.4, 0.0, 1.0));
    vec3 col = fogCol;

    float t = 0.0;
    vec2 hitId = vec2(0.0);
    float hitH = 0.0;
    bool hit = false;

    for (int i = 0; i < 96; i++) {
        vec3 p = ro + rd * t;
        float d = map(p, hitId, hitH);
        if (d < 0.005) {
            hit = true;
            break;
        }
        // 限制跨格最大步长避免高度跳变穿模
        t += min(d * 0.72, 0.62);
        if (t > 48.0) break;
    }

    if (hit) {
        vec3 p = ro + rd * t;
        vec3 n = calcNormal(p);

        vec3 base = vec3(0.03, 0.04, 0.07);
        // 顶部柔和天光
        base += vec3(0.05, 0.09, 0.16) * max(n.y, 0.0);

        // 大楼侧面程序化万家灯火窗户
        if (p.y > 0.06 && abs(n.y) < 0.5) {
            vec2 winUv = vec2((abs(n.x) > 0.5) ? p.z : p.x, p.y);
            vec2 wid = floor(winUv * vec2(4.2, 3.8));
            vec2 wf = fract(winUv * vec2(4.2, 3.8));
            float frame = step(0.22, wf.x) * step(wf.x, 0.78) * step(0.25, wf.y) * step(wf.y, 0.78);
            float lit = step(0.54, hash21(wid + hitId * 17.3));
            vec3 winTint = mix(vec3(0.12, 0.86, 1.0), vec3(1.0, 0.42, 0.78), hash21(hitId + 5.1));
            winTint = mix(winTint, vec3(1.0, 0.85, 0.48), step(0.7, hash21(wid * 1.9)));
            base += winTint * frame * lit * 1.15;
        }

        // 楼顶霓虹灯带描边
        if (p.y > 0.5 && abs(p.y - hitH) < 0.09) {
            vec3 roofCol = (hash21(hitId + 9.2) > 0.5) ? vec3(0.1, 0.9, 1.0) : vec3(1.0, 0.18, 0.62);
            base += roofCol * 1.3;
        }

        // 街道底部霓虹车流光带
        if (p.y < 0.06) {
            float lane = smoothstep(0.12, 0.02, abs(abs(p.x) - 0.55));
            float cars = smoothstep(0.75, 0.98, sin(p.z * 1.8 - iTime * 12.0));
            base += vec3(1.0, 0.25, 0.55) * lane * (0.4 + cars * 1.5);
        }

        // 距离雾 + 低空赛博高度雾
        float distFog = 1.0 - exp(-t * 0.048);
        float lowFog = exp(-p.y * 0.65) * 0.55;
        col = mix(base, fogCol, clamp(distFog + lowFog * 0.35, 0.0, 1.0));
    }

    // 远处天际线霓虹薄雾高光
    col += vec3(0.25, 0.55, 0.95) * exp(-abs(rd.y + 0.05) * 9.0) * 0.22;
    col = 1.0 - exp(-col * 1.15);
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 29,
    day: 'Day 29',
    slug: 'volumetric-nebula',
    title: '体积星云与云海',
    subtitle: 'Volumetric Raymarching Nebula & Scattering',
    chapter: 6,
    difficulty: 5,
    estimatedMinutes: 45,
    tags: ['体积光线步进', '3D FBM密度场', 'Beer-Lambert吸收', '透射积分'],
    source: { label: 'Shadertoy 经典 · Volumetric Clouds & Nebula', url: 'https://www.shadertoy.com/results?query=volumetric+nebula' },
    description:
      '告别硬邦邦的固体表面，进入梦幻的体积渲染领域！沿着射线做固定步长体积步进，在三维空间中采样 3D FBM 星云密度场，使用 Beer-Lambert 透射率逐层积分吸光与自发光，渲染如哈勃望远镜拍摄般的深空三维星云！',
    concepts: [
      '体积渲染积分方程：accumCol += transmittance * localEmission * density * stepSize; transmittance *= exp(-density * absorption * stepSize);',
      '3D Value Noise + FBM：构建连续平滑、无切片感的三维星云气体密度分布',
      '方向散射/局部导数光照：向星云核心再采样一次密度，利用密度差模拟内部恒星照亮云朵边缘的立体感！'
    ],
    steps: [
      '编写高效的 3D Value Noise 与 4 层 3D FBM 函数。',
      '定义星云密度函数 density(vec3 p)：以球形包络衰减外加 3D FBM 湍流扰动。',
      '编写固定步长体积步进循环（约 40 步，加一点微弱抖动消除层纹），持续积分累加颜色并衰减透射率 transmittance。',
      '在星云中心置入璀璨新生恒星光芒，按密度由低到高映射深紫→电蓝→琥珀金→炽白，叠加深空背景星点。'
    ],
    hints: [
      '消除体积层纹（Banding）的黄金技巧：初始步进距离 t 加上一点随机像素抖动 t = 1.2 + 0.12 * hash21(fragCoord);',
      '局部自阴影立体感：在每个步进点向中心方向偏移一点再采一次密度 diff = clamp((den - density(p * 0.85)) * 2.0, 0.0, 1.0)，就能得到极漂亮的明暗云絮！',
      '当透射率 transmittance < 0.02 时提前 break，既提速又不损画质！'
    ],
    bonus: '把暗空星云改成蓝天白日阳光穿透的积雨云海（Volumetric Clouds）！',
    starterCode: `// Day 29: 体积星云与云海 (Volumetric Raymarching Nebula)
// 目标：实现 3D FBM 体积密度场与 Beer-Lambert 透射率积分，渲染三维深空星云

float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
}

// TODO 1: 实现 3D Value Noise 与 3D FBM 密度场 density(vec3 p)
// TODO 2: 沿相机射线做体积步进，累计星云散射色彩并按 exp(-den) 衰减透射率
// TODO 3: 叠加星云中心恒星强光与背景繁星

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
    vec3 col = vec3(0.01, 0.015, 0.04);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 29: 体积星云与云海 (Volumetric Raymarching Nebula)
mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);

    return mix(
        mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), u.x),
            mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), u.x), u.y),
        mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), u.x),
            mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), u.x), u.y),
        u.z
    );
}

float fbm3(vec3 p) {
    float v = 0.0, a = 0.52;
    for (int i = 0; i < 4; i++) {
        v += a * noise3(p);
        p = p * 2.04 + vec3(3.1, 1.7, 5.3);
        a *= 0.5;
    }
    return v;
}

float nebulaDensity(vec3 p) {
    // 缓慢旋转与漩涡扭曲
    p.xz *= rot(iTime * 0.14 + length(p) * 0.35);
    float r = length(p * vec3(0.85, 1.15, 0.85));
    float base = 1.25 - r;
    float n = fbm3(p * 1.35 + vec3(0.0, 0.0, iTime * 0.12));
    return clamp(base + (n - 0.52) * 1.45, 0.0, 1.0);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    float ang = iTime * 0.16;
    if (iMouse.z > 0.0) ang = (iMouse.x / iResolution.x - 0.5) * 6.28318;
    vec3 ro = vec3(sin(ang) * 3.1, sin(iTime * 0.2) * 0.35, cos(ang) * 3.1);
    vec3 fwd = normalize(-ro);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
    vec3 up = cross(fwd, right);
    vec3 rd = normalize(fwd * 1.45 + right * uv.x + up * uv.y);

    // 深空繁星背景
    vec3 bg = vec3(0.008, 0.01, 0.028);
    vec2 sid = floor(uv * 75.0);
    vec2 sf = fract(uv * 75.0) - 0.5;
    float sn = hash21(sid);
    if (sn > 0.94) {
        bg += vec3(0.8, 0.88, 1.0) * smoothstep(0.15, 0.02, length(sf));
    }

    // 体积光线步进积分（带微弱像素抖动去层纹）
    float t = 1.15 + 0.09 * hash21(fragCoord + fract(iTime));
    float stepSize = 0.095;
    vec3 accum = vec3(0.0);
    float trans = 1.0;

    for (int i = 0; i < 42; i++) {
        vec3 p = ro + rd * t;
        float den = nebulaDensity(p);

        if (den > 0.02) {
            float rCore = length(p);
            // 朝核心的局部密度梯度，营造气体云团明暗层次
            float edgeLight = clamp((den - nebulaDensity(p * 0.86)) * 2.2 + 0.35, 0.0, 1.2);

            vec3 cEdge = vec3(0.42, 0.14, 0.78);
            vec3 cMid  = vec3(0.12, 0.62, 0.98);
            vec3 cCore = vec3(1.00, 0.64, 0.28);

            vec3 sampleCol = mix(cEdge, cMid, smoothstep(0.15, 0.65, den));
            sampleCol = mix(sampleCol, cCore, exp(-rCore * 1.45));
            sampleCol *= 0.65 + 0.9 * edgeLight;

            float alpha = den * stepSize * 1.55;
            accum += trans * sampleCol * alpha * 1.45;
            trans *= exp(-den * stepSize * 1.35);
            if (trans < 0.02) break;
        }
        t += stepSize;
        if (t > 5.4) break;
    }

    // 星云核心恒星光晕
    float starCore = exp(-length(cross(rd, -ro)) * 4.5);
    vec3 col = bg * trans + accum + vec3(1.0, 0.86, 0.68) * starCore * (0.25 + 0.65 * trans);

    col = 1.0 - exp(-col * 1.25);
    fragColor = vec4(col, 1.0);
}`
  },
  {
    id: 30,
    day: 'Day 30',
    slug: 'kifs-fractal-temple',
    title: '分形圣殿 (终极挑战)',
    subtitle: '3D KIFS Fractal, Orbit Trap & Glowing Temple',
    chapter: 6,
    difficulty: 5,
    estimatedMinutes: 50,
    tags: ['3D分形', 'KIFS空间折叠', '轨道陷阱着色', '大师毕业作'],
    source: { label: 'Shadertoy 经典 · Kaleidoscopic IFS Fractal', url: 'https://www.shadertoy.com/results?query=kifs+fractal' },
    description:
      '30 天毕业终极 Boss！用短短十行“万花筒迭代折叠函数系统 (KIFS)”在三维空间中折叠、旋转、缩放坐标，凭空雕刻出无限精密的克苏鲁/外星几何分形圣殿！结合轨道陷阱着色 (Orbit Trap Coloring)、步进次数辉光与 AO，打造令人屏息的 Shadertoy 首页级大作！',
    concepts: [
      'KIFS 折叠核心：循环 6~8 次执行 p = abs(p) 对称折叠 -> 旋转 -> 缩放 p = p * scale - offset，最后把距离除以累计缩放系数',
      '轨道陷阱着色 (Orbit Trap)：迭代过程中记录点到原点/坐标轴的最小距离 trap，将其映射为极具层次感的金青渐变材质！',
      '步进次数伪 AO：光线经过复杂分形缝隙时步数会飙升，利用 steps / maxSteps 天然获得华丽边缘辉光与暗部遮蔽'
    ],
    steps: [
      '编写 KIFS 3D 分形距离估计器 map(vec3 p, out float trap)：迭代 7 次对称折叠、双轴旋转与缩放平移，并记录最小轨道陷阱值。',
      '将分形嵌套进缓慢推进或绕飞的 3D 摄像机视野中，并支持鼠标旋转欣赏无尽细节。',
      '在 Raymarching 过程中累计步进辉光，命中后计算精细法线与漫反射/镜面高光。',
      '利用 trap 映射余弦金青调色板，结合步进 AO、远景暗蓝雾与 Filmic 色调映射，宣告 30 天 Shader 大师毕业！'
    ],
    hints: [
      'KIFS 距离估计器的灵魂细节：每次把坐标放大 scale 倍（如 1.85），必须同时乘以累计缩放 float s = 1.0; s *= scale; 循环结束返回 d / s，否则步进会完全错乱！',
      '微调折叠旋转角度（例如随 iTime * 0.12 缓慢变化 0.15 弧度）可以让整座外星分形圣殿像活体机械一样呼吸变形！',
      '轨道陷阱取 trap = min(trap, dot(p, p)); 或 min(trap, abs(p.y)); 都能产生截然不同却同样惊艳的金属纹路！'
    ],
    bonus: '恭喜通关 30 天全部挑战！尝试把你学到的所有招式融会贯通，发布你的第一篇原创 Shadertoy 作品吧！',
    starterCode: `// Day 30: 分形圣殿 (3D KIFS Fractal — 终极毕业挑战)
// 目标：通过 KIFS 三维空间折叠迭代 + 轨道陷阱着色 + Raymarching 雕刻无限精密分形

mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

// TODO 1: 编写 7 次迭代的 3D KIFS 分形距离估计器，同时输出轨道陷阱 trap
float mapFractal(vec3 p, out float trap) {
    trap = 1e5;
    return length(p) - 0.8;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    // TODO 2: 构建绕飞相机与高精度 Raymarching（同时记录步进辉光）
    // TODO 3: 利用 trap 轨道陷阱映射金青色板 + 法线光照 + 步进 AO

    vec3 col = vec3(0.02, 0.025, 0.05);
    fragColor = vec4(col, 1.0);
}`,
    solutionCode: `// Day 30: 分形圣殿 (3D KIFS Fractal — 终极毕业挑战)
mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

vec3 palette(float t) {
    return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.02, 0.18, 0.36)));
}

float mapFractal(vec3 p, out float trap) {
    trap = 1e5;
    float s = 1.0;
    float morph = 0.45 + 0.12 * sin(iTime * 0.32);
    float morph2 = 0.32 + 0.10 * cos(iTime * 0.25);

    for (int i = 0; i < 7; i++) {
        // 万花筒对称折叠
        p = abs(p);
        if (p.x < p.y) p.xy = p.yx;
        if (p.x < p.z) p.xz = p.zx;
        if (p.y < p.z) p.yz = p.zy;

        // 动态双轴旋转
        p.xy *= rot(morph);
        p.yz *= rot(morph2);

        // 缩放并平移展开分形枝干
        float scale = 1.88;
        p = p * scale - vec3(1.18, 0.82, 0.48) * (scale - 1.0);
        s *= scale;

        // 记录轨道陷阱值用于上色
        trap = min(trap, length(p.xz) * 0.7 + abs(p.y) * 0.3);
    }

    float box = length(max(abs(p) - vec3(0.55), 0.0)) - 0.06;
    return box / s;
}

float mapDist(vec3 p) {
    float tr;
    return mapFractal(p, tr);
}

vec3 calcNormal(vec3 p) {
    vec2 e = vec2(0.0012, 0.0);
    return normalize(vec3(
        mapDist(p + e.xyy) - mapDist(p - e.xyy),
        mapDist(p + e.yxy) - mapDist(p - e.yxy),
        mapDist(p + e.yyx) - mapDist(p - e.yyx)
    ));
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;

    float ang = iTime * 0.18;
    if (iMouse.z > 0.0) ang = (iMouse.x / iResolution.x - 0.5) * 6.28318;
    vec3 ro = vec3(sin(ang) * 2.95, 0.55 * sin(iTime * 0.22), cos(ang) * 2.95);
    vec3 fwd = normalize(-ro);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
    vec3 up = cross(fwd, right);
    vec3 rd = normalize(fwd * 1.6 + right * uv.x + up * uv.y);

    vec3 bg = mix(vec3(0.015, 0.025, 0.06), vec3(0.06, 0.03, 0.11), 0.5 - uv.y);
    vec3 col = bg;

    float t = 0.0;
    float trap = 0.0;
    float glow = 0.0;
    int steps = 0;
    bool hit = false;

    for (int i = 0; i < 88; i++) {
        steps = i;
        vec3 p = ro + rd * t;
        float d = mapFractal(p, trap);
        glow += exp(-d * 18.0) * 0.016;
        if (d < 0.0009) {
            hit = true;
            break;
        }
        t += d * 0.85;
        if (t > 10.0) break;
    }

    if (hit) {
        vec3 p = ro + rd * t;
        vec3 n = calcNormal(p);
        vec3 lDir = normalize(vec3(0.6, 0.8, 0.45));
        vec3 hVec = normalize(lDir - rd);

        float diff = max(dot(n, lDir), 0.0);
        float spec = pow(max(dot(n, hVec), 0.0), 32.0);
        float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.5);
        // 步进次数近似环境光遮蔽
        float ao = 1.0 - float(steps) / 88.0;

        vec3 matCol = mix(vec3(0.12, 0.65, 0.85), vec3(0.98, 0.72, 0.26), clamp(trap * 0.45, 0.0, 1.0));
        matCol = mix(matCol, palette(trap * 0.35 + 0.15), 0.45);

        col = matCol * (0.18 + 0.95 * diff) * (0.35 + 0.85 * ao);
        col += vec3(1.0, 0.92, 0.78) * spec * 0.75 * ao;
        col += vec3(0.32, 0.82, 1.0) * fres * 0.55;
        col = mix(col, bg, smoothstep(2.8, 9.0, t));
    }

    // 分形边缘辉光
    col += mix(vec3(0.18, 0.65, 1.0), vec3(1.0, 0.55, 0.25), clamp(glow * 0.7, 0.0, 1.0)) * glow * 0.55;
    col = 1.0 - exp(-col * 1.25);
    col = pow(col, vec3(0.4545));

    fragColor = vec4(col, 1.0);
}`
  }
];
