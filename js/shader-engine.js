// WebGL2 Shadertoy-compatible rendering engine, Thumbnail Baker, and Visual Similarity Meter

const VERTEX_SHADER_300 = `#version 300 es
in vec2 a_pos;
void main() {
    gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_HEADER_300 = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform float iTime;
uniform float iTimeDelta;
uniform int iFrame;
uniform vec4 iMouse;
uniform vec4 iDate;
out vec4 _sd_fragColor;
`;

const FRAG_FOOTER_300 = `
void main() {
    vec4 c = vec4(0.0, 0.0, 0.0, 1.0);
    mainImage(c, gl_FragCoord.xy);
    _sd_fragColor = vec4(c.rgb, 1.0);
}
`;

const HEADER_LINE_COUNT = FRAG_HEADER_300.split('\n').length - 1;

export class ShaderRenderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.preserveDrawingBuffer = options.preserveDrawingBuffer ?? true;
    this.gl = canvas.getContext('webgl2', {
      antialias: false,
      depth: false,
      stencil: false,
      alpha: false,
      preserveDrawingBuffer: this.preserveDrawingBuffer,
      powerPreference: 'high-performance'
    });

    if (!this.gl) {
      throw new Error('当前浏览器不支持 WebGL2，请升级到最新版 Chrome / Edge / Firefox。');
    }

    this.program = null;
    this.uniforms = {};
    this.lastError = null;
    this._initQuad();
  }

  _initQuad() {
    const gl = this.gl;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);

    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  compile(userSource) {
    const gl = this.gl;
    const vs = this._compileShader(gl.VERTEX_SHADER, VERTEX_SHADER_300);
    if (!vs.ok) {
      this.lastError = { message: vs.log, errors: [] };
      return { ok: false, ...this.lastError };
    }

    const fullFrag = `${FRAG_HEADER_300}\n${userSource}\n${FRAG_FOOTER_300}`;
    const fs = this._compileShader(gl.FRAGMENT_SHADER, fullFrag);
    if (!fs.ok) {
      gl.deleteShader(vs.shader);
      const parsed = this._parseErrors(fs.log);
      this.lastError = parsed;
      return { ok: false, ...parsed };
    }

    const prog = gl.createProgram();
    gl.bindAttribLocation(prog, 0, 'a_pos');
    gl.attachShader(prog, vs.shader);
    gl.attachShader(prog, fs.shader);
    gl.linkProgram(prog);

    gl.deleteShader(vs.shader);
    gl.deleteShader(fs.shader);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog) || 'Shader program link error';
      gl.deleteProgram(prog);
      this.lastError = { message: log, errors: [] };
      return { ok: false, ...this.lastError };
    }

    if (this.program) gl.deleteProgram(this.program);
    this.program = prog;
    this.uniforms = {
      iResolution: gl.getUniformLocation(prog, 'iResolution'),
      iTime: gl.getUniformLocation(prog, 'iTime'),
      iTimeDelta: gl.getUniformLocation(prog, 'iTimeDelta'),
      iFrame: gl.getUniformLocation(prog, 'iFrame'),
      iMouse: gl.getUniformLocation(prog, 'iMouse'),
      iDate: gl.getUniformLocation(prog, 'iDate')
    };
    this.lastError = null;
    return { ok: true, message: '', errors: [] };
  }

  _compileShader(type, src) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader) || 'Unknown GLSL compile error';
      gl.deleteShader(shader);
      return { ok: false, log };
    }
    return { ok: true, shader };
  }

  _parseErrors(rawLog) {
    const lines = rawLog
      .replace(/\0/g, '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const errors = [];
    for (const line of lines) {
      const match = line.match(/ERROR:\s*\d+:(\d+):\s*(.*)/i);
      if (match) {
        const userLine = Math.max(1, parseInt(match[1], 10) - HEADER_LINE_COUNT - 1);
        errors.push({ line: userLine, text: match[2] });
      } else {
        errors.push({ line: null, text: line });
      }
    }

    const message = errors
      .map((e) => (e.line ? `第 ${e.line} 行: ${e.text}` : e.text))
      .join('\n');
    return { message: message || rawLog, errors };
  }

  resize(width, height, dpr = Math.min(window.devicePixelRatio || 1, 2)) {
    const w = Math.max(2, Math.floor(width * dpr));
    const h = Math.max(2, Math.floor(height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  render(time, delta = 0.016, frame = 0, mouse = [0, 0, 0, 0]) {
    if (!this.program) return;
    const gl = this.gl;
    const w = this.canvas.width;
    const h = this.canvas.height;
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.program);

    const now = new Date();
    const secs =
      now.getHours() * 3600 +
      now.getMinutes() * 60 +
      now.getSeconds() +
      now.getMilliseconds() / 1000;

    if (this.uniforms.iResolution) gl.uniform3f(this.uniforms.iResolution, w, h, 1.0);
    if (this.uniforms.iTime) gl.uniform1f(this.uniforms.iTime, time);
    if (this.uniforms.iTimeDelta) gl.uniform1f(this.uniforms.iTimeDelta, delta);
    if (this.uniforms.iFrame) gl.uniform1i(this.uniforms.iFrame, frame);
    if (this.uniforms.iMouse) gl.uniform4f(this.uniforms.iMouse, mouse[0], mouse[1], mouse[2], mouse[3]);
    if (this.uniforms.iDate) {
      gl.uniform4f(this.uniforms.iDate, now.getFullYear(), now.getMonth(), now.getDate(), secs);
    }

    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
  }

  destroy() {
    const gl = this.gl;
    if (this.program) gl.deleteProgram(this.program);
    if (this.vbo) gl.deleteBuffer(this.vbo);
    if (this.vao) gl.deleteVertexArray(this.vao);
  }
}

// Single shared offscreen WebGL2 renderer for generating crisp card thumbnails without exhausting WebGL contexts
export class ThumbnailBaker {
  constructor(width = 360, height = 202) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.renderer = new ShaderRenderer(this.canvas, { preserveDrawingBuffer: true });
    this.cache = new Map();
  }

  bake(challengeId, glslCode, sampleTime = 2.4) {
    if (this.cache.has(challengeId)) return this.cache.get(challengeId);
    const res = this.renderer.compile(glslCode);
    if (!res.ok) {
      console.error(`[ThumbnailBaker] Failed compiling challenge #${challengeId}:`, res.message);
      return null;
    }
    this.renderer.render(sampleTime, 0.016, 120, [0, 0, 0, 0]);
    const url = this.canvas.toDataURL('image/jpeg', 0.86);
    this.cache.set(challengeId, url);
    return url;
  }
}

// Fast visual similarity & diff heatmap generator using tiny downscaled 2D scratch canvases
export class VisualComparator {
  constructor() {
    this.sampleW = 48;
    this.sampleH = 27;
    this.cA = document.createElement('canvas');
    this.cA.width = this.sampleW;
    this.cA.height = this.sampleH;
    this.ctxA = this.cA.getContext('2d', { willReadFrequently: true });

    this.cB = document.createElement('canvas');
    this.cB.width = this.sampleW;
    this.cB.height = this.sampleH;
    this.ctxB = this.cB.getContext('2d', { willReadFrequently: true });
  }

  compare(targetCanvas, userCanvas) {
    if (!targetCanvas || !userCanvas || targetCanvas.width === 0 || userCanvas.width === 0) {
      return 0;
    }
    this.ctxA.drawImage(targetCanvas, 0, 0, this.sampleW, this.sampleH);
    this.ctxB.drawImage(userCanvas, 0, 0, this.sampleW, this.sampleH);

    const a = this.ctxA.getImageData(0, 0, this.sampleW, this.sampleH).data;
    const b = this.ctxB.getImageData(0, 0, this.sampleW, this.sampleH).data;

    let totalDiff = 0;
    const count = this.sampleW * this.sampleH;
    for (let i = 0; i < a.length; i += 4) {
      const dr = Math.abs(a[i] - b[i]);
      const dg = Math.abs(a[i + 1] - b[i + 1]);
      const db = Math.abs(a[i + 2] - b[i + 2]);
      totalDiff += (dr + dg + db) / (3 * 255);
    }

    const mse = totalDiff / count;
    // Non-linear gentle score curve so close shaders feel rewarding
    const score = Math.max(0, Math.min(100, Math.round((1 - Math.pow(mse, 0.85)) * 100)));
    return score;
  }

  renderDiffHeatmap(targetCanvas, userCanvas, outCanvas) {
    if (!targetCanvas || !userCanvas || !outCanvas) return;
    const w = 240;
    const h = 135;
    if (outCanvas.width !== w || outCanvas.height !== h) {
      outCanvas.width = w;
      outCanvas.height = h;
    }

    const ctx = outCanvas.getContext('2d', { willReadFrequently: true });
    // Temporary buffers
    if (!this._tmpA) {
      this._tmpA = document.createElement('canvas');
      this._tmpA.width = w;
      this._tmpA.height = h;
      this._ctxTmpA = this._tmpA.getContext('2d', { willReadFrequently: true });
      this._tmpB = document.createElement('canvas');
      this._tmpB.width = w;
      this._tmpB.height = h;
      this._ctxTmpB = this._tmpB.getContext('2d', { willReadFrequently: true });
    }

    this._ctxTmpA.drawImage(targetCanvas, 0, 0, w, h);
    this._ctxTmpB.drawImage(userCanvas, 0, 0, w, h);

    const dA = this._ctxTmpA.getImageData(0, 0, w, h).data;
    const dB = this._ctxTmpB.getImageData(0, 0, w, h).data;
    const out = ctx.createImageData(w, h);
    const dst = out.data;

    for (let i = 0; i < dA.length; i += 4) {
      const diff = (Math.abs(dA[i] - dB[i]) + Math.abs(dA[i + 1] - dB[i + 1]) + Math.abs(dA[i + 2] - dB[i + 2])) / 3;
      const amp = Math.min(255, diff * 3.0);
      // Dark blue for matched, cyan->yellow->hot pink for differences
      dst[i] = Math.min(255, Math.round(amp * 1.15));
      dst[i + 1] = Math.min(255, Math.round(amp < 128 ? amp * 1.1 : (255 - amp) * 1.4));
      dst[i + 2] = Math.min(255, Math.round(35 + (255 - amp) * 0.45));
      dst[i + 3] = 255;
    }
    ctx.putImageData(out, 0, 0);
  }
}
