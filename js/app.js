import {
  CHALLENGES,
  CHAPTERS,
  DIFFICULTY_META,
  GLSL_CHEATSHEET,
  getChallengeById,
  getChapterById
} from '../data/index.js';
import { ShaderRenderer, ThumbnailBaker, VisualComparator } from './shader-engine.js';
import { GlslEditor } from './editor.js';
import { ProgressStore } from './storage-sync.js';

const SNIPPETS = {
  rot: `mat2 rot(float a) {\n    float c = cos(a), s = sin(a);\n    return mat2(c, -s, s, c);\n}\n`,
  hash: `float hash21(vec2 p) {\n    p = fract(p * vec2(127.1, 311.7));\n    p += dot(p, p + 34.5);\n    return fract(p.x * p.y);\n}\n`,
  sdBox: `float sdBox(vec2 p, vec2 b) {\n    vec2 d = abs(p) - b;\n    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);\n}\n`,
  smin: `float smin(float a, float b, float k) {\n    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);\n    return mix(b, a, h) - k * h * (1.0 - h);\n}\n`,
  palette: `vec3 palette(float t) {\n    return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));\n}\n`
};

class ShaderDailyApp {
  constructor() {
    this.store = new ProgressStore();
    this.comparator = new VisualComparator();
    this.thumbBaker = null;

    this.activeView = 'roadmap';
    this.currentChallenge = getChallengeById(this.store.getTodayChallengeId(CHALLENGES.length));
    this.filterChapter = 'all';
    this.filterStatus = 'all';
    this.filterQuery = '';

    // Playback state
    this.isPlaying = true;
    this.simTime = 0;
    this.frameCount = 0;
    this.lastFrameTs = performance.now();
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.lastMatchTs = 0;
    this.compareMode = 'side';
    this.mouseState = [0, 0, 0, 0];
    this.isPointerDown = false;
    this.autoCompileTimer = null;
    this.userShaderValid = true;

    this._cacheDom();
    this._initEngines();
    this._initEditor();
    this._renderStaticControls();
    this._bindEvents();

    // Handle initial hash route
    this._handleRouteFromHash();
    this._updateGlobalStats();
    this._renderHero();
    this._renderRoadmap();
    this._bakeThumbnailsAsync();

    this._startLoop();
  }

  _cacheDom() {
    this.el = {
      viewRoadmap: document.getElementById('view-roadmap'),
      viewStudio: document.getElementById('view-studio'),
      navRoadmap: document.getElementById('nav-roadmap'),
      navStudio: document.getElementById('nav-studio'),
      btnBrand: document.getElementById('btn-brand'),

      statProgressText: document.getElementById('stat-progress-text'),
      statStreakText: document.getElementById('stat-streak-text'),

      // Hero
      heroChapterBadge: document.getElementById('hero-chapter-badge'),
      heroDiffBadge: document.getElementById('hero-diff-badge'),
      heroTitle: document.getElementById('hero-title'),
      heroDesc: document.getElementById('hero-desc'),
      heroProgressPct: document.getElementById('hero-progress-pct'),
      heroProgressFill: document.getElementById('hero-progress-fill'),
      heroCanvas: document.getElementById('hero-canvas'),
      heroPreviewLabel: document.getElementById('hero-preview-label'),
      btnStartToday: document.getElementById('btn-start-today'),
      btnTodayShadertoy: document.getElementById('btn-today-shadertoy'),

      // Filters & Roadmap
      chapterChips: document.getElementById('chapter-filter-chips'),
      filterStatus: document.getElementById('filter-status'),
      filterSearch: document.getElementById('filter-search'),
      curriculumContainer: document.getElementById('curriculum-container'),

      // Studio header
      btnBackRoadmap: document.getElementById('btn-back-roadmap'),
      btnPrevDay: document.getElementById('btn-prev-day'),
      btnNextDay: document.getElementById('btn-next-day'),
      studioDaySelect: document.getElementById('studio-day-select'),
      studioDiffBadge: document.getElementById('studio-diff-badge'),
      btnOpenInShadertoy: document.getElementById('btn-open-in-shadertoy'),
      btnToggleComplete: document.getElementById('btn-toggle-complete'),

      // Studio sidebar
      guideDay: document.getElementById('guide-day'),
      guideTitle: document.getElementById('guide-title'),
      guideSubtitle: document.getElementById('guide-subtitle'),
      guideTags: document.getElementById('guide-tags'),
      guideSource: document.getElementById('guide-source'),
      guideDesc: document.getElementById('guide-desc'),
      guideConcepts: document.getElementById('guide-concepts'),
      guideSteps: document.getElementById('guide-steps'),
      guideBonus: document.getElementById('guide-bonus'),
      hintsList: document.getElementById('hints-list'),
      solutionCodeView: document.getElementById('solution-code-view'),
      btnCopySolution: document.getElementById('btn-copy-solution'),
      btnLoadSolution: document.getElementById('btn-load-solution'),
      notesTextarea: document.getElementById('notes-textarea'),
      notesStatus: document.getElementById('notes-status'),

      // Studio preview
      viewportStage: document.getElementById('viewport-stage'),
      canvasTarget: document.getElementById('canvas-target'),
      canvasUser: document.getElementById('canvas-user'),
      canvasDiff: document.getElementById('canvas-diff'),
      splitDivider: document.getElementById('split-divider'),
      btnPlayPause: document.getElementById('btn-play-pause'),
      btnResetTime: document.getElementById('btn-reset-time'),
      timeReadout: document.getElementById('time-readout'),
      fpsReadout: document.getElementById('fps-readout'),
      matchPill: document.getElementById('match-pill'),

      // Editor
      editorHost: document.getElementById('glsl-editor-host'),
      btnCompile: document.getElementById('btn-compile'),
      chkAutoCompile: document.getElementById('chk-auto-compile'),
      btnCopyUserCode: document.getElementById('btn-copy-user-code'),
      btnResetStarter: document.getElementById('btn-reset-starter'),
      compileStatus: document.getElementById('compile-status'),
      compileStatusMsg: document.getElementById('compile-status-msg'),

      // Modals
      modalCheatsheet: document.getElementById('modal-cheatsheet'),
      cheatsheetContent: document.getElementById('cheatsheet-content'),
      modalShadertoy: document.getElementById('modal-shadertoy'),
      btnCopyUserscript: document.getElementById('btn-copy-userscript'),
      modalSync: document.getElementById('modal-sync'),
      btnExportJson: document.getElementById('btn-export-json'),
      inputImportJson: document.getElementById('input-import-json'),
      gistToken: document.getElementById('gist-token'),
      gistId: document.getElementById('gist-id'),
      btnGistPush: document.getElementById('btn-gist-push'),
      btnGistPull: document.getElementById('btn-gist-pull'),
      gistSyncStatus: document.getElementById('gist-sync-status'),

      toastContainer: document.getElementById('toast-container')
    };
  }

  _initEngines() {
    try {
      this.heroRenderer = new ShaderRenderer(this.el.heroCanvas, { preserveDrawingBuffer: false });
      this.targetRenderer = new ShaderRenderer(this.el.canvasTarget, { preserveDrawingBuffer: true });
      this.userRenderer = new ShaderRenderer(this.el.canvasUser, { preserveDrawingBuffer: true });
      this.thumbBaker = new ThumbnailBaker(360, 202);
    } catch (err) {
      this.toast(err.message, 'error');
    }
  }

  _initEditor() {
    this.editor = new GlslEditor(this.el.editorHost, {
      onChange: (code) => {
        this.store.saveCode(this.currentChallenge.id, code);
        if (this.el.chkAutoCompile.checked) {
          clearTimeout(this.autoCompileTimer);
          this.autoCompileTimer = setTimeout(() => this._compileUserShader(code), 350);
        }
      },
      onCompile: (code) => {
        this._compileUserShader(code);
        this.toast('已编译运行', 'success');
      }
    });
  }

  _renderStaticControls() {
    // Chapter filter chips
    for (const ch of CHAPTERS) {
      const btn = document.createElement('button');
      btn.className = 'chip';
      btn.dataset.chapter = String(ch.id);
      btn.textContent = `${ch.name.split('·')[0].trim()} · ${ch.level}`;
      this.el.chapterChips.appendChild(btn);
    }

    // Studio day select dropdown
    this.el.studioDaySelect.innerHTML = CHALLENGES.map(
      (c) => `<option value="${c.id}">${c.day} · ${c.title}</option>`
    ).join('');

    // Cheat sheet content
    this.el.cheatsheetContent.innerHTML = GLSL_CHEATSHEET.map(
      (group) => `
      <div class="cheat-group">
        <h3>${group.category}</h3>
        ${group.items
          .map(
            (item) => `
          <div class="cheat-row">
            <div>
              <div class="cheat-code">${this._escapeHtml(item.code)}</div>
              <div class="cheat-desc">${this._escapeHtml(item.desc)}</div>
            </div>
            <button class="btn btn-ghost btn-xs cheat-copy-btn" data-code="${this._escapeAttr(item.code)}">复制</button>
          </div>
        `
          )
          .join('')}
      </div>
    `
    ).join('');
  }

  _bindEvents() {
    // Top navigation
    this.el.btnBrand.addEventListener('click', () => this.switchView('roadmap'));
    this.el.navRoadmap.addEventListener('click', () => this.switchView('roadmap'));
    this.el.navStudio.addEventListener('click', () => {
      this.openChallenge(this.currentChallenge.id);
    });

    // Hero buttons
    this.el.btnStartToday.addEventListener('click', () => {
      this.openChallenge(this.store.getTodayChallengeId(CHALLENGES.length));
    });
    this.el.heroCanvas.parentElement.addEventListener('click', () => {
      this.openChallenge(this.store.getTodayChallengeId(CHALLENGES.length));
    });
    this.el.btnTodayShadertoy.addEventListener('click', () => {
      const ch = getChallengeById(this.store.getTodayChallengeId(CHALLENGES.length));
      this._openInShadertoy(ch, this.store.getCode(ch.id, ch.starterCode));
    });

    // Filters
    this.el.chapterChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      this.filterChapter = chip.dataset.chapter;
      this.el.chapterChips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === chip));
      this._renderRoadmap();
    });
    this.el.filterStatus.addEventListener('change', () => {
      this.filterStatus = this.el.filterStatus.value;
      this._renderRoadmap();
    });
    this.el.filterSearch.addEventListener('input', () => {
      this.filterQuery = this.el.filterSearch.value.trim().toLowerCase();
      this._renderRoadmap();
    });

    // Studio nav
    this.el.btnBackRoadmap.addEventListener('click', () => this.switchView('roadmap'));
    this.el.btnPrevDay.addEventListener('click', () => {
      const prev = Math.max(1, this.currentChallenge.id - 1);
      this.openChallenge(prev);
    });
    this.el.btnNextDay.addEventListener('click', () => {
      const next = Math.min(CHALLENGES.length, this.currentChallenge.id + 1);
      this.openChallenge(next);
    });
    this.el.studioDaySelect.addEventListener('change', () => {
      this.openChallenge(Number(this.el.studioDaySelect.value));
    });

    this.el.btnOpenInShadertoy.addEventListener('click', () => {
      this._openInShadertoy(this.currentChallenge, this.editor.getValue());
    });

    this.el.btnToggleComplete.addEventListener('click', () => {
      const nowDone = this.store.toggleCompleted(this.currentChallenge.id);
      this._updateCompleteButton();
      this._updateGlobalStats();
      this._renderHero();
      this._renderRoadmap();
      this.toast(
        nowDone ? `🎉 恭喜完成 ${this.currentChallenge.day} · ${this.currentChallenge.title}！` : '已取消完成标记',
        nowDone ? 'success' : 'info'
      );
    });

    // Sidebar tabs
    document.querySelectorAll('.panel-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const key = tab.dataset.tab;
        document.querySelectorAll('.panel-tab').forEach((t) => t.classList.toggle('is-active', t === tab));
        document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('is-active', p.id === `tab-${key}`));
      });
    });

    // Solution buttons
    this.el.btnCopySolution.addEventListener('click', () => {
      this._copyText(this.currentChallenge.solutionCode, '已复制参考代码（可直接粘贴到 Shadertoy）');
    });
    this.el.btnLoadSolution.addEventListener('click', () => {
      this.editor.setValue(this.currentChallenge.solutionCode);
      this.store.saveCode(this.currentChallenge.id, this.currentChallenge.solutionCode);
      this._compileUserShader(this.currentChallenge.solutionCode);
      this.toast('已载入参考答案到编辑器，可自由修改参数实验！', 'success');
    });

    // Notes auto-save
    let noteTimer = null;
    this.el.notesTextarea.addEventListener('input', () => {
      this.el.notesStatus.textContent = '保存中...';
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        this.store.saveNote(this.currentChallenge.id, this.el.notesTextarea.value);
        this.el.notesStatus.textContent = `已自动保存 (${new Date().toLocaleTimeString()})`;
      }, 300);
    });

    // Comparison mode buttons
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.compareMode = btn.dataset.mode;
        document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
        this.el.viewportStage.className = `viewport-stage mode-${this.compareMode}`;
        this._resizeCanvases();
      });
    });

    // Split divider drag
    let draggingSplit = false;
    this.el.splitDivider.addEventListener('pointerdown', (e) => {
      draggingSplit = true;
      e.preventDefault();
    });
    window.addEventListener('pointermove', (e) => {
      if (!draggingSplit) return;
      const rect = this.el.viewportStage.getBoundingClientRect();
      const pct = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
      this.el.viewportStage.style.setProperty('--split-pos', `${pct}%`);
    });
    window.addEventListener('pointerup', () => {
      draggingSplit = false;
      if (this.isPointerDown) {
        this.isPointerDown = false;
        this.mouseState[2] = -Math.abs(this.mouseState[2]);
      }
    });

    // Shader iMouse interaction on both canvases
    const bindCanvasMouse = (canvas) => {
      const updateMouse = (e, isDown) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / Math.max(rect.width, 1);
        const scaleY = canvas.height / Math.max(rect.height, 1);
        const mx = (e.clientX - rect.left) * scaleX;
        const my = (rect.height - (e.clientY - rect.top)) * scaleY;
        this.mouseState[0] = mx;
        this.mouseState[1] = my;
        if (isDown) {
          this.mouseState[2] = mx;
          this.mouseState[3] = my;
        }
      };
      canvas.addEventListener('pointerdown', (e) => {
        this.isPointerDown = true;
        updateMouse(e, true);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!this.isPointerDown) return;
        updateMouse(e, false);
      });
    };
    bindCanvasMouse(this.el.canvasTarget);
    bindCanvasMouse(this.el.canvasUser);

    // Transport controls
    this.el.btnPlayPause.addEventListener('click', () => {
      this.isPlaying = !this.isPlaying;
      this.el.btnPlayPause.textContent = this.isPlaying ? '⏸ 暂停' : '▶ 继续';
    });
    this.el.btnResetTime.addEventListener('click', () => {
      this.simTime = 0;
      this.frameCount = 0;
      this.el.timeReadout.textContent = '0.00s';
    });

    // Editor toolbar
    this.el.btnCompile.addEventListener('click', () => {
      this._compileUserShader(this.editor.getValue());
    });
    this.el.btnCopyUserCode.addEventListener('click', () => {
      this._copyText(this.editor.getValue(), '已复制你的 Shader 代码');
    });
    this.el.btnResetStarter.addEventListener('click', () => {
      if (!confirm('确定重置当前题目的编辑器代码为初始练习模板吗？')) return;
      this.store.resetCode(this.currentChallenge.id);
      this.editor.setValue(this.currentChallenge.starterCode);
      this._compileUserShader(this.currentChallenge.starterCode);
      this.toast('已重置为题目初始模板');
    });

    document.querySelectorAll('.snippet-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = SNIPPETS[btn.dataset.snippet];
        if (code) {
          this.editor.insertSnippet(code);
          this.toast(`已插入 ${btn.textContent} 代码片段`);
        }
      });
    });

    // Modals
    document.getElementById('btn-open-cheatsheet').addEventListener('click', () => this._openModal(this.el.modalCheatsheet));
    document.getElementById('btn-open-shadertoy').addEventListener('click', () => this._openModal(this.el.modalShadertoy));
    document.getElementById('btn-open-sync').addEventListener('click', () => {
      this.el.gistToken.value = this.store.state.gistConfig.token || '';
      this.el.gistId.value = this.store.state.gistConfig.gistId || '';
      this.el.gistSyncStatus.textContent = this.store.state.gistConfig.lastSyncAt
        ? `上次同步：${this.store.state.gistConfig.lastSyncAt}`
        : '尚未云同步';
      this._openModal(this.el.modalSync);
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.closest('.modal-backdrop').hidden = true;
      });
    });
    document.querySelectorAll('.modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', (e) => {
        if (e.target === bg) bg.hidden = true;
      });
    });

    // Cheat sheet copy buttons
    this.el.cheatsheetContent.addEventListener('click', (e) => {
      const btn = e.target.closest('.cheat-copy-btn');
      if (!btn) return;
      this._copyText(btn.dataset.code, '已复制 GLSL 片段');
    });

    // Copy userscript source
    this.el.btnCopyUserscript.addEventListener('click', async () => {
      try {
        const res = await fetch('./integrations/shadertoy-daily-companion.user.js');
        if (!res.ok) throw new Error('无法读取脚本文件');
        const text = await res.text();
        await this._copyText(text, '已复制油猴脚本全部源码！请到 Tampermonkey 新建脚本粘贴保存');
      } catch (err) {
        this.toast(`复制失败：${err.message}`, 'error');
      }
    });

    // Export / Import JSON
    this.el.btnExportJson.addEventListener('click', () => {
      const blob = new Blob([this.store.exportPayload()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shader-daily-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.toast('进度与代码已导出为 JSON 备份文件', 'success');
    });

    this.el.inputImportJson.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        this.store.importPayload(text);
        this._updateGlobalStats();
        this._renderHero();
        this._renderRoadmap();
        if (this.activeView === 'studio') this.openChallenge(this.currentChallenge.id);
        this.toast('进度与代码导入成功！', 'success');
      } catch (err) {
        this.toast(err.message, 'error');
      }
      e.target.value = '';
    });

    // Gist Sync
    this.el.btnGistPush.addEventListener('click', async () => {
      this.store.updateGistConfig(this.el.gistToken.value, this.el.gistId.value);
      this.el.gistSyncStatus.textContent = '正在上传到 GitHub Gist...';
      try {
        const id = await this.store.pushToGist();
        this.el.gistId.value = id;
        this.el.gistSyncStatus.textContent = `✅ 上传成功 (${this.store.state.gistConfig.lastSyncAt})`;
        this.toast('进度与全部代码已同步到云端 Gist！', 'success');
      } catch (err) {
        this.el.gistSyncStatus.textContent = `❌ ${err.message}`;
        this.toast(err.message, 'error');
      }
    });

    this.el.btnGistPull.addEventListener('click', async () => {
      this.store.updateGistConfig(this.el.gistToken.value, this.el.gistId.value);
      this.el.gistSyncStatus.textContent = '正在从 GitHub Gist 拉取...';
      try {
        await this.store.pullFromGist();
        this._updateGlobalStats();
        this._renderHero();
        this._renderRoadmap();
        if (this.activeView === 'studio') this.openChallenge(this.currentChallenge.id);
        this.el.gistSyncStatus.textContent = `✅ 拉取成功 (${this.store.state.gistConfig.lastSyncAt})`;
        this.toast('已从云端恢复最新进度与代码！', 'success');
      } catch (err) {
        this.el.gistSyncStatus.textContent = `❌ ${err.message}`;
        this.toast(err.message, 'error');
      }
    });

    window.addEventListener('resize', () => this._resizeCanvases());
    window.addEventListener('hashchange', () => this._handleRouteFromHash());
  }

  _handleRouteFromHash() {
    const hash = location.hash || '';
    const m = hash.match(/^#day\/(\d+)$/);
    if (m) {
      this.openChallenge(Number(m[1]), false);
    } else {
      this.switchView('roadmap', false);
    }
  }

  switchView(viewName, updateHash = true) {
    this.activeView = viewName;
    this.el.viewRoadmap.classList.toggle('is-active', viewName === 'roadmap');
    this.el.viewStudio.classList.toggle('is-active', viewName === 'studio');
    this.el.navRoadmap.classList.toggle('is-active', viewName === 'roadmap');
    this.el.navStudio.classList.toggle('is-active', viewName === 'studio');

    if (updateHash) {
      history.replaceState(null, '', viewName === 'roadmap' ? '#roadmap' : `#day/${this.currentChallenge.id}`);
    }
    this._resizeCanvases();
  }

  openChallenge(id, updateHash = true) {
    const ch = getChallengeById(id);
    this.currentChallenge = ch;
    this.store.setLastChallenge(ch.id);

    this.switchView('studio', false);
    if (updateHash) {
      history.replaceState(null, '', `#day/${ch.id}`);
    }

    // Update header
    this.el.studioDaySelect.value = String(ch.id);
    this.el.btnPrevDay.disabled = ch.id <= 1;
    this.el.btnNextDay.disabled = ch.id >= CHALLENGES.length;
    const diff = DIFFICULTY_META[ch.difficulty];
    this.el.studioDiffBadge.textContent = `${diff.stars} ${diff.label}`;
    this.el.studioDiffBadge.style.color = diff.color;
    this._updateCompleteButton();

    // Update sidebar guide
    this.el.guideDay.textContent = `${ch.day} · 预计 ${ch.estimatedMinutes} 分钟`;
    this.el.guideTitle.textContent = ch.title;
    this.el.guideSubtitle.textContent = ch.subtitle;
    this.el.guideTags.innerHTML = ch.tags.map((t) => `<span class="tag-pill">${t}</span>`).join('');
    this.el.guideSource.textContent = `📺 ${ch.source.label}`;
    this.el.guideSource.href = ch.source.url;
    this.el.guideDesc.textContent = ch.description;
    this.el.guideConcepts.innerHTML = ch.concepts.map((c) => `<li>${this._escapeHtml(c)}</li>`).join('');
    this.el.guideSteps.innerHTML = ch.steps.map((s) => `<li>${this._escapeHtml(s)}</li>`).join('');
    this.el.guideBonus.textContent = ch.bonus;

    // Progressive hints
    this.el.hintsList.innerHTML = ch.hints
      .map(
        (h, i) => `
      <div class="hint-card">
        <button class="hint-trigger" type="button">
          <span>💡 提示 ${i + 1} / ${ch.hints.length}</span>
          <span>点击展开 ▾</span>
        </button>
        <div class="hint-body">${this._escapeHtml(h)}</div>
      </div>
    `
      )
      .join('');
    this.el.hintsList.querySelectorAll('.hint-trigger').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.parentElement;
        card.classList.toggle('is-open');
        btn.lastElementChild.textContent = card.classList.contains('is-open') ? '收起 ▴' : '点击展开 ▾';
      });
    });

    // Reference code & Notes
    this.el.solutionCodeView.textContent = ch.solutionCode;
    this.el.notesTextarea.value = this.store.getNote(ch.id);
    this.el.notesStatus.textContent = '已同步本地笔记';

    // Compile Target & User Shader
    const userCode = this.store.getCode(ch.id, ch.starterCode);
    this.editor.setValue(userCode);
    this.simTime = 0;
    this.frameCount = 0;

    if (this.targetRenderer) {
      const tRes = this.targetRenderer.compile(ch.solutionCode);
      if (!tRes.ok) {
        console.error('Target shader compile failed:', ch.id, tRes.message);
      }
    }
    this._compileUserShader(userCode);
    this._resizeCanvases();
  }

  _compileUserShader(code) {
    if (!this.userRenderer) return;
    const res = this.userRenderer.compile(code);
    this.userShaderValid = res.ok;
    if (res.ok) {
      this.editor.setErrorLines([]);
      this.el.compileStatus.className = 'compile-status is-ok';
      this.el.compileStatusMsg.textContent = `编译通过 · ${this.currentChallenge.day} 实时渲染中`;
    } else {
      const errLines = res.errors.map((e) => e.line).filter(Boolean);
      this.editor.setErrorLines(errLines);
      this.el.compileStatus.className = 'compile-status is-error';
      this.el.compileStatusMsg.textContent = `GLSL 编译错误:\n${res.message}`;
    }
  }

  _updateCompleteButton() {
    const done = this.store.isCompleted(this.currentChallenge.id);
    this.el.btnToggleComplete.classList.toggle('is-done', done);
    this.el.btnToggleComplete.textContent = done ? '✓ 已完成 (点击取消)' : '✓ 标记今日完成';
  }

  _updateGlobalStats() {
    const doneCount = this.store.state.completedIds.length;
    const total = CHALLENGES.length;
    const pct = Math.round((doneCount / total) * 100);
    const streak = this.store.getStreak();

    this.el.statProgressText.textContent = `${doneCount} / ${total} 已完成`;
    this.el.statStreakText.textContent = `${streak} 天连击`;
    this.el.heroProgressPct.textContent = `${pct}% (${doneCount}/${total})`;
    this.el.heroProgressFill.style.width = `${pct}%`;
  }

  _renderHero() {
    const todayId = this.store.getTodayChallengeId(CHALLENGES.length);
    const ch = getChallengeById(todayId);
    const chapter = getChapterById(ch.chapter);
    const diff = DIFFICULTY_META[ch.difficulty];

    this.el.heroChapterBadge.textContent = chapter.name;
    this.el.heroDiffBadge.textContent = `${diff.stars} ${diff.label}`;
    this.el.heroDiffBadge.style.color = diff.color;
    this.el.heroTitle.textContent = `${ch.day} · ${ch.title}`;
    this.el.heroDesc.textContent = ch.description;
    this.el.heroPreviewLabel.textContent = `${ch.day} · ${ch.title} 目标效果实时预览`;
    this.el.btnStartToday.textContent = this.store.isCompleted(ch.id)
      ? `复习 ${ch.day} · ${ch.title} →`
      : `开始今日练习 (${ch.day}) →`;

    if (this.heroRenderer) {
      this.heroRenderer.compile(ch.solutionCode);
    }
  }

  _renderRoadmap() {
    const todayId = this.store.getTodayChallengeId(CHALLENGES.length);
    const q = this.filterQuery;

    let html = '';
    for (const chapter of CHAPTERS) {
      if (this.filterChapter !== 'all' && Number(this.filterChapter) !== chapter.id) continue;

      const items = CHALLENGES.filter((c) => {
        if (c.chapter !== chapter.id) return false;
        const done = this.store.isCompleted(c.id);
        if (this.filterStatus === 'done' && !done) return false;
        if (this.filterStatus === 'todo' && done) return false;
        if (q) {
          const hay = `${c.day} ${c.title} ${c.subtitle} ${c.tags.join(' ')} ${c.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (items.length === 0) continue;
      const doneInChapter = items.filter((c) => this.store.isCompleted(c.id)).length;

      html += `
        <div class="chapter-section">
          <div class="chapter-header">
            <div>
              <div class="chapter-title-row">
                <span class="chapter-accent-bar" style="background:${chapter.color}"></span>
                <h2>${chapter.name}</h2>
                <span class="chapter-en">${chapter.en}</span>
              </div>
              <p class="chapter-desc">${chapter.description}</p>
            </div>
            <div class="chapter-count">${doneInChapter} / ${items.length} 完成</div>
          </div>

          <div class="challenge-grid">
            ${items
              .map((c) => {
                const done = this.store.isCompleted(c.id);
                const isToday = c.id === todayId && !done;
                const diff = DIFFICULTY_META[c.difficulty];
                const cachedThumb = this.thumbBaker?.cache.get(c.id) || '';
                const best = this.store.state.bestMatch[c.id];

                return `
                <article class="challenge-card ${done ? 'is-done' : ''} ${isToday ? 'is-today' : ''}" data-challenge-id="${c.id}">
                  <div class="card-thumb">
                    <img data-thumb-id="${c.id}" src="${cachedThumb}" alt="${c.title} 效果预览" loading="lazy" />
                    <span class="card-day-pill">${c.day}</span>
                    ${done ? '<span class="card-status-pill done">✓ 已完成</span>' : isToday ? '<span class="card-status-pill today">今日推荐</span>' : ''}
                  </div>
                  <div class="card-body">
                    <div class="card-top-row">
                      <h3 class="card-title">${c.title}</h3>
                      <span class="card-diff" style="color:${diff.color}">${diff.stars}</span>
                    </div>
                    <div class="card-subtitle">${c.subtitle}</div>
                    <div class="card-tags">
                      ${c.tags.map((t) => `<span class="tag-pill">${t}</span>`).join('')}
                    </div>
                    <div class="card-footer">
                      <span>⏱ 约 ${c.estimatedMinutes} 分钟</span>
                      <span>${best ? `最高匹配 ${best}%` : diff.label}</span>
                    </div>
                  </div>
                </article>
              `;
              })
              .join('')}
          </div>
        </div>
      `;
    }

    if (!html) {
      html = `<div style="text-align:center; padding:48px; color:var(--text-secondary);">没有匹配当前筛选条件的 Shader 题目，试试清空搜索词。</div>`;
    }

    this.el.curriculumContainer.innerHTML = html;
    this.el.curriculumContainer.querySelectorAll('.challenge-card').forEach((card) => {
      card.addEventListener('click', () => {
        this.openChallenge(Number(card.dataset.challengeId));
      });
    });
  }

  // Bake crisp thumbnails sequentially via a single WebGL2 context so the main thread stays buttery smooth
  _bakeThumbnailsAsync() {
    if (!this.thumbBaker) return;
    let idx = 0;
    const step = () => {
      if (idx >= CHALLENGES.length) return;
      const ch = CHALLENGES[idx++];
      const sampleTime = ch.id === 10 ? 2.1 : ch.id === 17 ? 0.55 : 2.6;
      const url = this.thumbBaker.bake(ch.id, ch.solutionCode, sampleTime);
      if (url) {
        const img = this.el.curriculumContainer.querySelector(`img[data-thumb-id="${ch.id}"]`);
        if (img) img.src = url;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  _resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    if (this.activeView === 'roadmap' && this.heroRenderer) {
      const r = this.el.heroCanvas.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) this.heroRenderer.resize(r.width, r.height, dpr);
    }
    if (this.activeView === 'studio') {
      if (this.targetRenderer) {
        const rt = this.el.canvasTarget.getBoundingClientRect();
        if (rt.width > 0 && rt.height > 0) this.targetRenderer.resize(rt.width, rt.height, dpr);
      }
      if (this.userRenderer) {
        const ru = this.el.canvasUser.getBoundingClientRect();
        if (ru.width > 0 && ru.height > 0) this.userRenderer.resize(ru.width, ru.height, dpr);
      }
    }
  }

  _startLoop() {
    const tick = (now) => {
      const dt = Math.min((now - this.lastFrameTs) / 1000, 0.1);
      this.lastFrameTs = now;

      if (this.isPlaying) {
        this.simTime += dt;
        this.frameCount++;
      }

      if (this.activeView === 'roadmap' && this.heroRenderer) {
        const r = this.el.heroCanvas.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          this.heroRenderer.resize(r.width, r.height, 1.5);
          this.heroRenderer.render(this.simTime, dt, this.frameCount, [0, 0, 0, 0]);
        }
      } else if (this.activeView === 'studio') {
        this._resizeCanvases();
        if (this.targetRenderer) {
          this.targetRenderer.render(this.simTime, dt, this.frameCount, this.mouseState);
        }
        if (this.userRenderer && this.userShaderValid) {
          this.userRenderer.render(this.simTime, dt, this.frameCount, this.mouseState);
        }

        if (this.compareMode === 'diff' && this.userShaderValid) {
          this.comparator.renderDiffHeatmap(this.el.canvasTarget, this.el.canvasUser, this.el.canvasDiff);
        }

        // Update time, FPS & similarity score periodically
        this.el.timeReadout.textContent = `${this.simTime.toFixed(2)}s`;
        this.fpsAccum += dt;
        this.fpsFrames++;
        if (this.fpsAccum >= 0.5) {
          const fps = Math.round(this.fpsFrames / this.fpsAccum);
          this.el.fpsReadout.textContent = `${fps} FPS`;
          this.fpsAccum = 0;
          this.fpsFrames = 0;
        }

        if (now - this.lastMatchTs > 450 && this.userShaderValid) {
          this.lastMatchTs = now;
          const score = this.comparator.compare(this.el.canvasTarget, this.el.canvasUser);
          this.el.matchPill.textContent = `相似度: ${score}%`;
          this.el.matchPill.classList.toggle('is-high', score >= 90);
          this.store.recordMatch(this.currentChallenge.id, score);
        }
      }

      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  _openInShadertoy(challenge, code) {
    const header = `// ==================================================\n// ShaderDaily ${challenge.day}: ${challenge.title} (${challenge.subtitle})\n// ==================================================\n\n`;
    const payload = code.trimStart().startsWith('// Day') ? code : header + code;
    this._copyText(payload, `已复制 ${challenge.day} 代码，正在打开 shadertoy.com/new —— 粘贴即可开始编写！`);
    window.open('https://www.shadertoy.com/new', '_blank', 'noopener');
  }

  _openModal(modalEl) {
    modalEl.hidden = false;
  }

  async _copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      this.toast(successMsg, 'success');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      this.toast(successMsg, 'success');
    }
  }

  toast(message, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast is-${type}`;
    el.textContent = message;
    this.el.toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  _escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  _escapeAttr(s) {
    return this._escapeHtml(s).replace(/"/g, '&quot;');
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__shaderDailyApp = new ShaderDailyApp();
});
