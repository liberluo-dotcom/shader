// Lightweight zero-dependency GLSL syntax-highlighted code editor with line numbers & error highlights

const GLSL_KEYWORDS = new Set([
  'void', 'return', 'if', 'else', 'for', 'while', 'do', 'break', 'continue', 'discard',
  'in', 'out', 'inout', 'uniform', 'const', 'struct', 'precision', 'highp', 'mediump', 'lowp',
  'true', 'false'
]);

const GLSL_TYPES = new Set([
  'float', 'int', 'uint', 'bool',
  'vec2', 'vec3', 'vec4',
  'ivec2', 'ivec3', 'ivec4',
  'uvec2', 'uvec3', 'uvec4',
  'bvec2', 'bvec3', 'bvec4',
  'mat2', 'mat3', 'mat4', 'sampler2D', 'samplerCube'
]);

const GLSL_UNIFORMS = new Set([
  'iResolution', 'iTime', 'iTimeDelta', 'iFrame', 'iMouse', 'iDate',
  'fragColor', 'fragCoord', 'mainImage'
]);

const GLSL_BUILTINS = new Set([
  'radians', 'degrees', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
  'pow', 'exp', 'log', 'exp2', 'log2', 'sqrt', 'inversesqrt',
  'abs', 'sign', 'floor', 'ceil', 'fract', 'mod', 'min', 'max', 'clamp',
  'mix', 'step', 'smoothstep', 'length', 'distance', 'dot', 'cross',
  'normalize', 'reflect', 'refract', 'faceforward', 'dFdx', 'dFdy', 'fwidth',
  'texture', 'texelFetch', 'round', 'trunc'
]);

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function highlightGlslLine(rawLine) {
  // Handle single-line comments cleanly first
  const commentIdx = rawLine.indexOf('//');
  const codePart = commentIdx >= 0 ? rawLine.slice(0, commentIdx) : rawLine;
  const commentPart = commentIdx >= 0 ? rawLine.slice(commentIdx) : '';

  let html = '';
  if (codePart.trimStart().startsWith('#')) {
    html = `<span class="tok-pre">${escapeHtml(codePart)}</span>`;
  } else {
    // Tokenize numbers and identifiers
    const regex = /(\b\d+\.\d*|\b\.\d+|\b\d+\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
    let last = 0;
    let m;
    while ((m = regex.exec(codePart)) !== null) {
      if (m.index > last) {
        html += escapeHtml(codePart.slice(last, m.index));
      }
      const tok = m[0];
      if (/^(\d|\.)/.test(tok)) {
        html += `<span class="tok-num">${tok}</span>`;
      } else if (GLSL_KEYWORDS.has(tok)) {
        html += `<span class="tok-kw">${tok}</span>`;
      } else if (GLSL_TYPES.has(tok)) {
        html += `<span class="tok-type">${tok}</span>`;
      } else if (GLSL_UNIFORMS.has(tok)) {
        html += `<span class="tok-uni">${tok}</span>`;
      } else if (GLSL_BUILTINS.has(tok)) {
        html += `<span class="tok-fn">${tok}</span>`;
      } else {
        html += escapeHtml(tok);
      }
      last = regex.lastIndex;
    }
    if (last < codePart.length) {
      html += escapeHtml(codePart.slice(last));
    }
  }

  if (commentPart) {
    html += `<span class="tok-com">${escapeHtml(commentPart)}</span>`;
  }

  return html || ' ';
}

export class GlslEditor {
  constructor(container, { onChange, onCompile } = {}) {
    this.container = container;
    this.onChange = onChange;
    this.onCompile = onCompile;
    this.errorLines = new Set();

    this.container.innerHTML = `
      <div class="glsl-editor-shell">
        <div class="glsl-gutter" aria-hidden="true"></div>
        <div class="glsl-code-stage">
          <pre class="glsl-highlight" aria-hidden="true"></pre>
          <textarea
            class="glsl-textarea"
            spellcheck="false"
            autocomplete="off"
            autocorrect="off"
            autocapitalize="off"
            aria-label="GLSL Fragment Shader Editor"
          ></textarea>
        </div>
      </div>
    `;

    this.gutterEl = this.container.querySelector('.glsl-gutter');
    this.highlightEl = this.container.querySelector('.glsl-highlight');
    this.textarea = this.container.querySelector('.glsl-textarea');

    this._bindEvents();
  }

  _bindEvents() {
    this.textarea.addEventListener('input', () => {
      this._render();
      if (this.onChange) this.onChange(this.textarea.value);
    });

    this.textarea.addEventListener('scroll', () => {
      this.highlightEl.scrollTop = this.textarea.scrollTop;
      this.highlightEl.scrollLeft = this.textarea.scrollLeft;
      this.gutterEl.scrollTop = this.textarea.scrollTop;
    });

    this.textarea.addEventListener('keydown', (e) => {
      // Ctrl+Enter / Cmd+Enter triggers immediate compile
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (this.onCompile) this.onCompile(this.textarea.value);
        return;
      }

      // Tab inserts 4 spaces
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = this.textarea.selectionStart;
        const end = this.textarea.selectionEnd;
        const val = this.textarea.value;

        if (e.shiftKey) {
          // Simple unindent on current line
          const lineStart = val.lastIndexOf('\n', start - 1) + 1;
          const lineText = val.slice(lineStart);
          const spaces = lineText.match(/^ {1,4}/);
          if (spaces) {
            const len = spaces[0].length;
            this.textarea.value = val.slice(0, lineStart) + val.slice(lineStart + len);
            this.textarea.selectionStart = Math.max(lineStart, start - len);
            this.textarea.selectionEnd = Math.max(lineStart, end - len);
          }
        } else {
          this.textarea.value = val.slice(0, start) + '    ' + val.slice(end);
          this.textarea.selectionStart = this.textarea.selectionEnd = start + 4;
        }
        this._render();
        if (this.onChange) this.onChange(this.textarea.value);
        return;
      }

      // Enter preserves current line indentation
      if (e.key === 'Enter') {
        const start = this.textarea.selectionStart;
        const end = this.textarea.selectionEnd;
        const val = this.textarea.value;
        const lineStart = val.lastIndexOf('\n', start - 1) + 1;
        const currentLine = val.slice(lineStart, start);
        const indentMatch = currentLine.match(/^\s*/);
        let indent = indentMatch ? indentMatch[0] : '';
        if (currentLine.trimEnd().endsWith('{')) indent += '    ';

        e.preventDefault();
        this.textarea.value = val.slice(0, start) + '\n' + indent + val.slice(end);
        this.textarea.selectionStart = this.textarea.selectionEnd = start + 1 + indent.length;
        this._render();
        if (this.onChange) this.onChange(this.textarea.value);
      }
    });
  }

  getValue() {
    return this.textarea.value;
  }

  setValue(code) {
    this.textarea.value = code || '';
    this.errorLines.clear();
    this._render();
  }

  setErrorLines(lines = []) {
    this.errorLines = new Set(lines.filter((n) => Number.isFinite(n)));
    this._render();
  }

  insertSnippet(snippet) {
    const start = this.textarea.selectionStart;
    const end = this.textarea.selectionEnd;
    const val = this.textarea.value;
    this.textarea.value = val.slice(0, start) + snippet + val.slice(end);
    this.textarea.selectionStart = this.textarea.selectionEnd = start + snippet.length;
    this.textarea.focus();
    this._render();
    if (this.onChange) this.onChange(this.textarea.value);
  }

  _render() {
    const lines = this.textarea.value.split('\n');
    const codeHtml = lines
      .map((line, idx) => {
        const lineNum = idx + 1;
        const cls = this.errorLines.has(lineNum) ? 'code-line is-error' : 'code-line';
        return `<div class="${cls}">${highlightGlslLine(line)}</div>`;
      })
      .join('');

    const gutterHtml = lines
      .map((_, idx) => {
        const lineNum = idx + 1;
        const cls = this.errorLines.has(lineNum) ? 'gutter-num is-error' : 'gutter-num';
        return `<div class="${cls}">${lineNum}</div>`;
      })
      .join('');

    this.highlightEl.innerHTML = codeHtml;
    this.gutterEl.innerHTML = gutterHtml;
    this.highlightEl.scrollTop = this.textarea.scrollTop;
    this.gutterEl.scrollTop = this.textarea.scrollTop;
  }
}
