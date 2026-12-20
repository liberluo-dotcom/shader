"""
Builds self-contained Shadertoy.com integrations from data/challenges-part*.js:
  1. integrations/shadertoy-daily-companion.user.js (Tampermonkey / Violentmonkey)
  2. integrations/shadertoy-extension/ (Chrome / Edge Manifest V3 Extension)
"""
import json
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
INT_DIR = ROOT / "integrations"
EXT_DIR = INT_DIR / "shadertoy-extension"

BILIBILI_URL = "https://space.bilibili.com/16681535/lists/434820?type=season"


def extract_string_field(block: str, name: str) -> str:
    # Matches single-quoted or backtick string field
    m = re.search(rf"\b{name}\s*:\s*`([\s\S]*?)`", block)
    if m:
        return m.group(1)
    m = re.search(rf"\b{name}\s*:\s*'((?:\\'|[^'])*)'", block)
    if m:
        return m.group(1).replace("\\'", "'").replace("\\n", "\n")
    return ""


def extract_array_field(block: str, name: str) -> list:
    m = re.search(rf"\b{name}\s*:\s*\[([\s\S]*?)\]", block)
    if not m:
        return []
    inner = m.group(1)
    items = []
    for item_m in re.finditer(r"'((?:\\'|[^'])*)'|`([\s\S]*?)`", inner):
        val = item_m.group(1) if item_m.group(1) is not None else item_m.group(2)
        items.append(val.replace("\\'", "'").replace("\\n", "\n"))
    return items


def parse_challenges_from_js(path: Path) -> list:
    text = path.read_text(encoding="utf-8")
    # Split on top-level challenge objects starting with "  {\n    id:"
    parts = re.split(r"\n  \{\n(?=    id:\s*\d+)", text)
    challenges = []
    for chunk in parts[1:]:
        id_m = re.search(r"id:\s*(\d+)", chunk)
        ch_m = re.search(r"chapter:\s*(\d+)", chunk)
        diff_m = re.search(r"difficulty:\s*(\d+)", chunk)
        min_m = re.search(r"estimatedMinutes:\s*(\d+)", chunk)
        if not id_m:
            continue

        src_label = ""
        src_url = BILIBILI_URL
        src_m = re.search(r"source:\s*\{([\s\S]*?)\}", chunk)
        if src_m:
            src_label = extract_string_field(src_m.group(1), "label")
            u = extract_string_field(src_m.group(1), "url")
            if u:
                src_url = u

        challenges.append({
            "id": int(id_m.group(1)),
            "day": extract_string_field(chunk, "day"),
            "title": extract_string_field(chunk, "title"),
            "subtitle": extract_string_field(chunk, "subtitle"),
            "chapter": int(ch_m.group(1)) if ch_m else 1,
            "difficulty": int(diff_m.group(1)) if diff_m else 1,
            "estimatedMinutes": int(min_m.group(1)) if min_m else 25,
            "tags": extract_array_field(chunk, "tags"),
            "sourceLabel": src_label,
            "sourceUrl": src_url,
            "description": extract_string_field(chunk, "description"),
            "concepts": extract_array_field(chunk, "concepts"),
            "steps": extract_array_field(chunk, "steps"),
            "hints": extract_array_field(chunk, "hints"),
            "bonus": extract_string_field(chunk, "bonus"),
            "starterCode": extract_string_field(chunk, "starterCode"),
            "solutionCode": extract_string_field(chunk, "solutionCode"),
        })
    return challenges


COMPANION_CORE = r"""
(function () {
  'use strict';
  if (window.__SHADER_DAILY_COMPANION_LOADED__) return;
  window.__SHADER_DAILY_COMPANION_LOADED__ = true;

  const CHALLENGES = __CHALLENGES_JSON__;
  const STORAGE_KEY = 'shader_daily_state_v1';
  const DIFF_STARS = { 1: '★☆☆☆☆ 入门', 2: '★★☆☆☆ 进阶', 3: '★★★☆☆ 熟练', 4: '★★★★☆ 精通', 5: '★★★★★ 大师' };

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return { version: 1, startDate: todayStr(), completedIds: [], completedDates: {}, userCode: {}, notes: {}, bestMatch: {}, lastChallengeId: 1 };
  }

  function saveState(st) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch {}
  }

  function injectToShadertoyEditor(code) {
    // Try CodeMirror instance on shadertoy.com
    const cmEl = document.querySelector('.CodeMirror');
    if (cmEl && cmEl.CodeMirror) {
      cmEl.CodeMirror.setValue(code);
      const compileBtn = document.getElementById('compileButton');
      if (compileBtn) setTimeout(() => compileBtn.click(), 60);
      return true;
    }
    if (window.gShaderToy && window.gShaderToy.mCodeEditor && typeof window.gShaderToy.mCodeEditor.setValue === 'function') {
      window.gShaderToy.mCodeEditor.setValue(code);
      const compileBtn = document.getElementById('compileButton');
      if (compileBtn) setTimeout(() => compileBtn.click(), 60);
      return true;
    }
    return false;
  }

  // Minimal WebGL2 Target Preview Renderer
  function createMiniRenderer(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, depth: false, antialias: false });
    if (!gl) return null;
    const vsSrc = `#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}`;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    let prog = null, locs = {};
    function compile(src) {
      const fsSrc = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform float iTime;
uniform float iTimeDelta;
uniform int iFrame;
uniform vec4 iMouse;
uniform vec4 iDate;
out vec4 _fc;
${src}
void main(){ vec4 c=vec4(0.0); mainImage(c, gl_FragCoord.xy); _fc=vec4(c.rgb,1.0); }`;
      const vs = gl.createShader(gl.VERTEX_SHADER);
      gl.shaderSource(vs, vsSrc); gl.compileShader(vs);
      const fs = gl.createShader(gl.FRAGMENT_SHADER);
      gl.shaderSource(fs, fsSrc); gl.compileShader(fs);
      if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
        console.warn('[ShaderDaily] Mini preview error:', gl.getShaderInfoLog(fs));
        gl.deleteShader(vs); gl.deleteShader(fs);
        return false;
      }
      const next = gl.createProgram();
      gl.bindAttribLocation(next, 0, 'p');
      gl.attachShader(next, vs); gl.attachShader(next, fs); gl.linkProgram(next);
      gl.deleteShader(vs); gl.deleteShader(fs);
      if (!gl.getProgramParameter(next, gl.LINK_STATUS)) return false;
      if (prog) gl.deleteProgram(prog);
      prog = next;
      locs = {
        iResolution: gl.getUniformLocation(prog, 'iResolution'),
        iTime: gl.getUniformLocation(prog, 'iTime'),
        iTimeDelta: gl.getUniformLocation(prog, 'iTimeDelta'),
        iFrame: gl.getUniformLocation(prog, 'iFrame'),
        iMouse: gl.getUniformLocation(prog, 'iMouse')
      };
      return true;
    }

    function render(t, f) {
      if (!prog) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      if (locs.iResolution) gl.uniform3f(locs.iResolution, canvas.width, canvas.height, 1.0);
      if (locs.iTime) gl.uniform1f(locs.iTime, t);
      if (locs.iTimeDelta) gl.uniform1f(locs.iTimeDelta, 0.016);
      if (locs.iFrame) gl.uniform1i(locs.iFrame, f);
      if (locs.iMouse) gl.uniform4f(locs.iMouse, 0, 0, 0, 0);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    return { compile, render };
  }

  function mountUI() {
    const style = document.createElement('style');
    style.textContent = `
      #sd-dock-toggle {
        position: fixed; right: 16px; bottom: 18px; z-index: 99999;
        background: linear-gradient(135deg, #0ea5e9, #6366f1); color: #fff;
        border: none; border-radius: 999px; padding: 10px 16px; font-weight: 700;
        font-size: 13px; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        box-shadow: 0 8px 24px rgba(14,165,233,0.42); cursor: pointer;
        display: flex; align-items: center; gap: 7px;
      }
      #sd-dock-panel {
        position: fixed; top: 56px; right: 14px; bottom: 14px; width: 390px; max-width: calc(100vw - 28px);
        z-index: 99998; background: #0f1624; color: #f1f5f9;
        border: 1px solid rgba(148,163,184,0.28); border-radius: 14px;
        box-shadow: 0 24px 60px rgba(0,0,0,0.65); display: none; flex-direction: column;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif; overflow: hidden;
      }
      #sd-dock-panel.is-open { display: flex; }
      .sd-hdr { display:flex; justify-content:space-between; align-items:center; padding:12px 14px; background:#090d16; border-bottom:1px solid rgba(148,163,184,0.18); }
      .sd-hdr strong { font-size:14px; color:#7dd3fc; }
      .sd-close { background:none; border:none; color:#94a3b8; font-size:20px; cursor:pointer; }
      .sd-body { flex:1; overflow-y:auto; padding:12px 14px; font-size:13px; line-height:1.55; }
      .sd-select { width:100%; background:#090d16; color:#f1f5f9; border:1px solid rgba(148,163,184,0.28); border-radius:8px; padding:7px 10px; font-size:13px; font-weight:600; margin-bottom:10px; }
      .sd-canvas { width:100%; aspect-ratio:16/9; border-radius:9px; background:#050811; display:block; border:1px solid rgba(148,163,184,0.22); margin-bottom:10px; }
      .sd-btn-row { display:grid; grid-template-columns:1fr 1fr; gap:7px; margin-bottom:10px; }
      .sd-btn { border:1px solid rgba(148,163,184,0.25); background:#1e293b; color:#f1f5f9; padding:7px 10px; border-radius:7px; font-size:12px; font-weight:600; cursor:pointer; }
      .sd-btn:hover { background:#334155; }
      .sd-btn-pri { background:linear-gradient(135deg,#0ea5e9,#6366f1); border-color:transparent; color:#fff; }
      .sd-btn-ok { background:#059669; border-color:transparent; color:#fff; }
      .sd-card { background:rgba(15,23,42,0.75); border:1px solid rgba(148,163,184,0.16); border-radius:9px; padding:10px 11px; margin-bottom:9px; }
      .sd-card h4 { margin:0 0 6px; font-size:12.5px; color:#7dd3fc; }
      .sd-card ol, .sd-card ul { margin:0; padding-left:17px; color:#cbd5e1; font-size:12.5px; }
      .sd-card li { margin-bottom:4px; }
      .sd-hint summary { cursor:pointer; font-weight:600; color:#fde047; margin-bottom:4px; }
      .sd-hint p { margin:4px 0 8px; color:#cbd5e1; font-size:12px; white-space:pre-wrap; }
      .sd-toast { position:fixed; right:18px; bottom:66px; z-index:100000; background:#0f172a; color:#7dd3fc; border:1px solid #38bdf8; padding:8px 13px; border-radius:8px; font-size:12.5px; box-shadow:0 8px 24px rgba(0,0,0,0.5); }
    `;
    document.head.appendChild(style);

    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'sd-dock-toggle';
    toggleBtn.innerHTML = '◈ 每日 Shader 练习 <span id="sd-badge-cnt"></span>';
    document.body.appendChild(toggleBtn);

    const panel = document.createElement('aside');
    panel.id = 'sd-dock-panel';
    panel.innerHTML = `
      <div class="sd-hdr">
        <div><strong>◈ ShaderDaily · Shadertoy 伴侣</strong></div>
        <button class="sd-close" id="sd-close-btn" title="收起">&times;</button>
      </div>
      <div class="sd-body">
        <select class="sd-select" id="sd-day-select"></select>
        <canvas class="sd-canvas" id="sd-preview-canvas" width="360" height="202"></canvas>
        <div class="sd-btn-row">
          <button class="sd-btn sd-btn-pri" id="sd-inject-starter">⚡ 填入题目框架</button>
          <button class="sd-btn" id="sd-toggle-done">✓ 打卡完成</button>
        </div>
        <div class="sd-btn-row">
          <button class="sd-btn" id="sd-inject-solution">👀 填入参考答案</button>
          <button class="sd-btn" id="sd-export-btn">⬇ 导出进度 JSON</button>
        </div>
        <div id="sd-meta-box"></div>
      </div>
    `;
    document.body.appendChild(panel);

    let state = loadState();
    const selectEl = panel.querySelector('#sd-day-select');
    const canvasEl = panel.querySelector('#sd-preview-canvas');
    const metaBox = panel.querySelector('#sd-meta-box');
    const badgeCnt = toggleBtn.querySelector('#sd-badge-cnt');
    const btnDone = panel.querySelector('#sd-toggle-done');

    const renderer = createMiniRenderer(canvasEl);
    let current = CHALLENGES.find(c => !state.completedIds.includes(c.id)) || CHALLENGES[0];
    let isOpen = false;
    let t0 = performance.now(), frame = 0;

    function notify(msg) {
      const el = document.createElement('div');
      el.className = 'sd-toast';
      el.textContent = msg;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 2600);
    }

    function refreshSelect() {
      selectEl.innerHTML = CHALLENGES.map(c => {
        const mark = state.completedIds.includes(c.id) ? '✓ ' : '';
        return `<option value="${c.id}">${mark}${c.day} · ${c.title}</option>`;
      }).join('');
      selectEl.value = String(current.id);
      badgeCnt.textContent = `(${state.completedIds.length}/${CHALLENGES.length})`;
    }

    function renderChallenge() {
      refreshSelect();
      const done = state.completedIds.includes(current.id);
      btnDone.className = done ? 'sd-btn sd-btn-ok' : 'sd-btn';
      btnDone.textContent = done ? '✓ 已完成 (取消)' : '✓ 打卡完成';

      if (renderer) renderer.compile(current.solutionCode);

      metaBox.innerHTML = `
        <div class="sd-card">
          <h4>🎯 ${current.day} · ${current.title} (${DIFF_STARS[current.difficulty] || ''})</h4>
          <p style="margin:0 0 6px;color:#cbd5e1;font-size:12.5px;">${current.description}</p>
          <a href="${current.sourceUrl}" target="_blank" rel="noopener" style="color:#38bdf8;font-size:12px;">📺 ${current.sourceLabel}</a>
        </div>
        <div class="sd-card">
          <h4>🛠️ 拆解步骤</h4>
          <ol>${current.steps.map(s => `<li>${s}</li>`).join('')}</ol>
        </div>
        <div class="sd-card">
          <h4>💡 分步提示</h4>
          ${current.hints.map((h, i) => `<details class="sd-hint"><summary>展开提示 ${i + 1}</summary><p>${h}</p></details>`).join('')}
        </div>
      `;
    }

    toggleBtn.addEventListener('click', () => {
      isOpen = !isOpen;
      panel.classList.toggle('is-open', isOpen);
      if (isOpen) renderChallenge();
    });
    panel.querySelector('#sd-close-btn').addEventListener('click', () => {
      isOpen = false;
      panel.classList.remove('is-open');
    });

    selectEl.addEventListener('change', () => {
      current = CHALLENGES.find(c => c.id === Number(selectEl.value)) || CHALLENGES[0];
      renderChallenge();
    });

    panel.querySelector('#sd-inject-starter').addEventListener('click', () => {
      if (injectToShadertoyEditor(current.starterCode)) {
        notify(`已将 ${current.day} 题目框架填入 Shadertoy 编辑器并编译！`);
      } else {
        navigator.clipboard?.writeText(current.starterCode);
        notify('当前页面未检测到编辑器，已复制模板代码，请前往 shadertoy.com/new 粘贴！');
      }
    });

    panel.querySelector('#sd-inject-solution').addEventListener('click', () => {
      if (injectToShadertoyEditor(current.solutionCode)) {
        notify(`已将 ${current.day} 参考答案填入编辑器并运行！`);
      } else {
        navigator.clipboard?.writeText(current.solutionCode);
        notify('已复制参考代码到剪贴板！');
      }
    });

    btnDone.addEventListener('click', () => {
      if (state.completedIds.includes(current.id)) {
        state.completedIds = state.completedIds.filter(x => x !== current.id);
        delete state.completedDates[current.id];
      } else {
        state.completedIds = [...new Set([...state.completedIds, current.id])].sort((a,b) => a - b);
        state.completedDates[current.id] = todayStr();
        notify(`🎉 打卡完成 ${current.day} · ${current.title}！`);
      }
      saveState(state);
      renderChallenge();
    });

    panel.querySelector('#sd-export-btn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shader-daily-backup-${todayStr()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('已导出与 ShaderDaily 网站互通的进度 JSON！');
    });

    refreshSelect();
    function loop(now) {
      if (isOpen && renderer) {
        renderer.render((now - t0) / 1000, frame++);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountUI);
  } else {
    mountUI();
  }
})();
"""

USERSCRIPT_HEADER = """// ==UserScript==
// @name         ShaderDaily · 每日着色器练习伴侣 (Shadertoy 官网集成)
// @namespace    https://github.com/shader-daily
// @version      1.0.0
// @description  在 Shadertoy.com 官网右侧注入 30 天由浅入深每日 Shader 练习题库、实时目标 WebGL2 预览、一键填入框架代码、分步提示与打卡进度导出。
// @author       ShaderDaily
// @match        https://www.shadertoy.com/*
// @match        https://shadertoy.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
"""


def main():
    all_challenges = []
    for fname in ["challenges-part1.js", "challenges-part2.js", "challenges-part3.js"]:
        all_challenges.extend(parse_challenges_from_js(DATA_DIR / fname))

    all_challenges.sort(key=lambda x: x["id"])
    print(f"Parsed {len(all_challenges)} challenges.")
    assert len(all_challenges) == 30, f"Expected 30 challenges, got {len(all_challenges)}"

    INT_DIR.mkdir(parents=True, exist_ok=True)
    EXT_DIR.mkdir(parents=True, exist_ok=True)

    payload_json = json.dumps(all_challenges, ensure_ascii=False)
    script_body = COMPANION_CORE.replace("__CHALLENGES_JSON__", payload_json)

    # 1. Tampermonkey Userscript
    userscript_path = INT_DIR / "shadertoy-daily-companion.user.js"
    userscript_path.write_text(USERSCRIPT_HEADER + script_body, encoding="utf-8")
    print(f"Wrote {userscript_path} ({userscript_path.stat().st_size} bytes)")

    # 2. Chrome / Edge Manifest V3 Extension (world: MAIN for direct CodeMirror access)
    manifest = {
        "manifest_version": 3,
        "name": "ShaderDaily · Shadertoy 每日练习伴侣",
        "version": "1.0.0",
        "description": "在 Shadertoy.com 官网直接嵌入 30 天由浅入深每日 Shader 题库、目标实时预览与一键填入代码框架。",
        "content_scripts": [
            {
                "matches": ["https://www.shadertoy.com/*", "https://shadertoy.com/*"],
                "js": ["companion.js"],
                "world": "MAIN",
                "run_at": "document_idle"
            }
        ]
    }
    (EXT_DIR / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    (EXT_DIR / "companion.js").write_text(script_body, encoding="utf-8")
    print(f"Wrote Chrome/Edge Manifest V3 extension to {EXT_DIR}")


if __name__ == "__main__":
    main()
