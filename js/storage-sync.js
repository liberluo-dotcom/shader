// Cross-computer progress persistence: LocalStorage + Portable JSON Export/Import + GitHub Gist Cloud Sync

const STORAGE_KEY = 'shader_daily_state_v1';

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function defaultState() {
  return {
    version: 1,
    startDate: todayStr(),
    completedIds: [],
    completedDates: {}, // { [id]: 'YYYY-MM-DD' }
    userCode: {},       // { [id]: glsl string }
    notes: {},          // { [id]: personal note }
    bestMatch: {},      // { [id]: 0..100 }
    lastChallengeId: 1,
    gistConfig: {
      token: '',
      gistId: '',
      lastSyncAt: ''
    }
  };
}

export class ProgressStore {
  constructor() {
    this.state = this._load();
    this.listeners = new Set();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        ...defaultState(),
        ...parsed,
        gistConfig: {
          ...defaultState().gistConfig,
          ...(parsed.gistConfig || {})
        }
      };
    } catch {
      return defaultState();
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (err) {
      console.warn('LocalStorage save failed:', err);
    }
    this.listeners.forEach((fn) => fn(this.state));
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  isCompleted(id) {
    return this.state.completedIds.includes(Number(id));
  }

  toggleCompleted(id) {
    const num = Number(id);
    if (this.isCompleted(num)) {
      this.state.completedIds = this.state.completedIds.filter((x) => x !== num);
      delete this.state.completedDates[num];
    } else {
      this.state.completedIds = [...new Set([...this.state.completedIds, num])].sort((a, b) => a - b);
      this.state.completedDates[num] = todayStr();
    }
    this._save();
    return this.isCompleted(num);
  }

  markCompleted(id) {
    const num = Number(id);
    if (!this.isCompleted(num)) {
      this.state.completedIds = [...new Set([...this.state.completedIds, num])].sort((a, b) => a - b);
      this.state.completedDates[num] = todayStr();
      this._save();
    }
  }

  getCode(id, fallback) {
    return this.state.userCode[id] ?? fallback;
  }

  saveCode(id, code) {
    this.state.userCode[id] = code;
    this._save();
  }

  resetCode(id) {
    delete this.state.userCode[id];
    this._save();
  }

  getNote(id) {
    return this.state.notes[id] || '';
  }

  saveNote(id, text) {
    this.state.notes[id] = text;
    this._save();
  }

  recordMatch(id, score) {
    const prev = this.state.bestMatch[id] || 0;
    if (score > prev) {
      this.state.bestMatch[id] = score;
      this._save();
    }
  }

  setLastChallenge(id) {
    this.state.lastChallengeId = Number(id);
    this._save();
  }

  // Recommend today's challenge: first uncompleted challenge, or based on plan day
  getTodayChallengeId(totalChallenges = 30) {
    for (let i = 1; i <= totalChallenges; i++) {
      if (!this.isCompleted(i)) return i;
    }
    return totalChallenges;
  }

  getStreak() {
    const dates = new Set(Object.values(this.state.completedDates || {}));
    if (dates.size === 0) return 0;

    let streak = 0;
    const d = new Date();
    // Allow streak to count either starting from today or yesterday
    const checkDate = (dt) => {
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const day = String(dt.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    if (!dates.has(checkDate(d))) {
      d.setDate(d.getDate() - 1);
    }

    while (dates.has(checkDate(d))) {
      streak++;
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }

  exportPayload() {
    const { gistConfig, ...portable } = this.state;
    return JSON.stringify(
      {
        ...portable,
        exportedAt: new Date().toISOString()
      },
      null,
      2
    );
  }

  importPayload(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || !Array.isArray(parsed.completedIds)) {
      throw new Error('无效的进度备份 JSON 格式');
    }
    this.state = {
      ...this.state,
      startDate: parsed.startDate || this.state.startDate,
      completedIds: [...new Set(parsed.completedIds.map(Number))].sort((a, b) => a - b),
      completedDates: { ...(parsed.completedDates || {}) },
      userCode: { ...(parsed.userCode || {}) },
      notes: { ...(parsed.notes || {}) },
      bestMatch: { ...(parsed.bestMatch || {}) },
      lastChallengeId: Number(parsed.lastChallengeId) || 1
    };
    this._save();
  }

  updateGistConfig(token, gistId) {
    this.state.gistConfig.token = (token || '').trim();
    this.state.gistConfig.gistId = (gistId || '').trim();
    this._save();
  }

  async pushToGist() {
    const { token, gistId } = this.state.gistConfig;
    if (!token) throw new Error('请先填写 GitHub Personal Access Token (需勾选 gist 权限)');

    const filename = 'shader-daily-progress.json';
    const body = {
      description: 'ShaderDaily · 每日着色器练习进度与代码云同步',
      public: false,
      files: {
        [filename]: { content: this.exportPayload() }
      }
    };

    const url = gistId
      ? `https://api.github.com/gists/${encodeURIComponent(gistId)}`
      : 'https://api.github.com/gists';
    const method = gistId ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`GitHub Gist 上传失败 (${res.status}): ${errText.slice(0, 140)}`);
    }

    const data = await res.json();
    this.state.gistConfig.gistId = data.id;
    this.state.gistConfig.lastSyncAt = new Date().toLocaleString();
    this._save();
    return data.id;
  }

  async pullFromGist() {
    const { token, gistId } = this.state.gistConfig;
    if (!gistId) throw new Error('请先填写已有的 Gist ID，或先在一台电脑上点击「上传云端」生成 Gist ID');

    const headers = { Accept: 'application/vnd.github+json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, { headers });
    if (!res.ok) {
      throw new Error(`拉取 Gist 失败 (${res.status})，请检查 Gist ID 和 Token 权限`);
    }

    const data = await res.json();
    const file = data.files && (data.files['shader-daily-progress.json'] || Object.values(data.files)[0]);
    if (!file || !file.content) {
      throw new Error('Gist 中未找到 shader-daily-progress.json 备份文件');
    }

    this.importPayload(file.content);
    this.state.gistConfig.lastSyncAt = new Date().toLocaleString();
    this._save();
    return true;
  }
}
