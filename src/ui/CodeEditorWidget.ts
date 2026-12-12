/**
 * PC画面と起動画面で共有する、手入力用コードエディタ。
 * 行番号・簡易ハイライト・チュートリアル目印を入力内容と同期して描画する。
 */
import type { EditableScriptDefinition } from '../types/game';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * 簡易JavaScriptシンタックスハイライター（トークン単一パス走査）。
 * 文字列・コメント・キーワード・演算子(!, !=, ==)を見やすく色分けします。
 */
function highlightJsLine(line: string): string {
  const tokenRegex =
    /(\/\/.*$|"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|\b(?:const|let|var|function|if|else|return|true|false|null|undefined)\b|!==|!=|===|==|!|\b\d+\b)/g;

  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      result += escapeHtml(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    const escaped = escapeHtml(token);

    if (token.startsWith('//')) {
      result += `<span class="tok-comment">${escaped}</span>`;
    } else if (token.startsWith('"') || token.startsWith("'")) {
      result += `<span class="tok-string">${escaped}</span>`;
    } else if (
      token === 'true' ||
      token === 'false' ||
      token === 'null' ||
      token === 'undefined'
    ) {
      result += `<span class="tok-bool">${escaped}</span>`;
    } else if (
      /^(const|let|var|function|if|else|return)$/.test(token)
    ) {
      result += `<span class="tok-kw">${escaped}</span>`;
    } else if (
      token === '!' ||
      token === '!=' ||
      token === '!==' ||
      token === '==' ||
      token === '==='
    ) {
      result += `<span class="tok-op">${escaped}</span>`;
    } else if (/^\d+$/.test(token)) {
      result += `<span class="tok-num">${escaped}</span>`;
    } else {
      result += escaped;
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    result += escapeHtml(line.slice(lastIndex));
  }

  return result || ' ';
}

export interface CodeEditorWidgetOptions {
  onRun: () => void;
  onChange?: (value: string) => void;
}

/**
 * 行番号ガター・シンタックスハイライト・チュートリアル目印表示を備えた
 * 手動コーディング用エディタコンポーネント。
 */
export class CodeEditorWidget {
  public readonly root: HTMLElement;
  private bannerEl: HTMLElement;
  private gutterEl: HTMLElement;
  private highlightEl: HTMLElement;
  private textareaEl: HTMLTextAreaElement;
  private currentScript: EditableScriptDefinition | null = null;
  private showHints = false;

  constructor(private options: CodeEditorWidgetOptions) {
    this.root = document.createElement('div');
    this.root.className = 'code-editor-shell';

    this.bannerEl = document.createElement('div');
    this.bannerEl.className = 'tutorial-banner hidden';

    const body = document.createElement('div');
    body.className = 'code-editor-body';

    this.gutterEl = document.createElement('div');
    this.gutterEl.className = 'code-gutter';

    const stage = document.createElement('div');
    stage.className = 'code-stage';

    this.highlightEl = document.createElement('pre');
    this.highlightEl.className = 'code-highlight';
    this.highlightEl.setAttribute('aria-hidden', 'true');

    this.textareaEl = document.createElement('textarea');
    this.textareaEl.className = 'code-textarea';
    this.textareaEl.spellcheck = false;
    this.textareaEl.autocapitalize = 'off';
    this.textareaEl.autocomplete = 'off';

    stage.append(this.highlightEl, this.textareaEl);
    body.append(this.gutterEl, stage);
    this.root.append(this.bannerEl, body);

    this.textareaEl.addEventListener('input', () => {
      this.syncRender();
      this.options.onChange?.(this.textareaEl.value);
    });

    this.textareaEl.addEventListener('scroll', () => {
      this.highlightEl.scrollTop = this.textareaEl.scrollTop;
      this.highlightEl.scrollLeft = this.textareaEl.scrollLeft;
      this.gutterEl.scrollTop = this.textareaEl.scrollTop;
    });

    this.textareaEl.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        this.options.onRun();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = this.textareaEl.selectionStart;
        const end = this.textareaEl.selectionEnd;
        const val = this.textareaEl.value;
        this.textareaEl.value =
          val.substring(0, start) + '  ' + val.substring(end);
        this.textareaEl.selectionStart = this.textareaEl.selectionEnd =
          start + 2;
        this.syncRender();
        this.options.onChange?.(this.textareaEl.value);
      }
    });
  }

  public setScript(
    script: EditableScriptDefinition,
    code: string,
    showHints = false
  ): void {
    this.currentScript = script;
    this.showHints = showHints;
    this.textareaEl.value = code;

    if (showHints && script.tutorialHint) {
      this.bannerEl.textContent = `★ ${script.tutorialHint}`;
      this.bannerEl.classList.remove('hidden');
    } else {
      this.bannerEl.textContent = '';
      this.bannerEl.classList.add('hidden');
    }

    this.syncRender();
  }

  public getValue(): string {
    return this.textareaEl.value;
  }

  public focus(): void {
    this.textareaEl.focus();
  }

  public blur(): void {
    this.textareaEl.blur();
  }

  private syncRender(): void {
    const lines = this.textareaEl.value.split('\n');
    const highlightSet = new Set(
      this.showHints &&
      this.currentScript?.isTutorial &&
      this.currentScript.tutorialHint
        ? (this.currentScript.tutorialHighlightLines ?? [])
        : []
    );

    const gutterHtml = lines
      .map((_, idx) => {
        const lineNum = idx + 1;
        const marked = highlightSet.has(lineNum);
        return `<div class="gutter-line ${marked ? 'marked' : ''}">${
          marked ? '★' : ''
        }<span>${lineNum}</span></div>`;
      })
      .join('');
    this.gutterEl.innerHTML = gutterHtml;

    const codeHtml = lines
      .map((line, idx) => {
        const lineNum = idx + 1;
        const marked = highlightSet.has(lineNum);
        return `<div class="code-line ${marked ? 'marked' : ''}">${highlightJsLine(
          line
        )}</div>`;
      })
      .join('');
    this.highlightEl.innerHTML = codeHtml;
  }
}
