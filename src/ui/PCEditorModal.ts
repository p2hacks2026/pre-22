import { EDITABLE_SCRIPTS } from '../data/scripts';
import type { SoundManager } from '../engine/SoundManager';
import type {
  EditableScriptDefinition,
  GameState,
  InteractionResult,
  SystemDiagnosticsReport,
} from '../types/game';
import { CodeEditorWidget } from './CodeEditorWidget';

export interface PCEditorCallbacks {
  onClose: (
    girlBecameSurprised: boolean,
    confessionBecameSurprised: boolean,
    residentsReactionsChanged: boolean,
    kindGuardBecameFixed: boolean,
    diagnosticsRan: boolean,
    executedScriptIds: string[]
  ) => void;
  onWorldChanged: (notices: string[]) => void;
  onSystemDiagnostics?: (report: SystemDiagnosticsReport) => void;
}

/**
 * [Space]キーで開閉する開発用ノートPCウィンドウ。
 * プレイヤーは解放済みのプログラムファイルを選択し、手作業でコードを書き換えて「ビルド＆適用」します。
 */
export class PCEditorModal {
  public readonly root: HTMLElement;
  private fileListEl: HTMLElement;
  private fileHeaderEl: HTMLElement;
  private fileDescEl: HTMLElement;
  private consoleEl: HTMLElement;
  private editor: CodeEditorWidget;

  private codeBuffers = new Map<string, string>();
  private activeScriptId: string | null = null;
  private isOpen = false;
  private girlSurprisedWhenOpened = false;
  private confessionSurprisedWhenOpened = false;
  private residentsReactionsWhenOpened!: GameState['overreactResidents']['reactions'];
  private kindGuardFixedWhenOpened = false;
  private diagnosticsRunCountWhenOpened = 0;
  private executedScriptIds = new Set<string>();
  private activeMonologue: InteractionResult | null = null;
  private monologueLineIndex = 0;

  constructor(
    private state: GameState,
    private sound: SoundManager,
    private callbacks: PCEditorCallbacks
  ) {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';

    const windowEl = document.createElement('div');
    windowEl.className = 'pc-window';

    // タイトルバー
    const titleBar = document.createElement('div');
    titleBar.className = 'pc-titlebar';
    titleBar.innerHTML = `
      <div class="pc-title-left">
        <span class="pc-dot red"></span>
        <span class="pc-dot yellow"></span>
        <span class="pc-dot green"></span>
        <span class="pc-app-title">DEV-PC // !WORLD RUNTIME EDITOR</span>
      </div>
      <div class="pc-title-right">
        <span class="key-badge">Ctrl+Enter: ビルド＆適用</span>
        <span class="key-badge">Esc / Space(枠外): 閉じる</span>
        <button type="button" class="pc-close-btn">閉じる ✕</button>
      </div>
    `;

    // メインレイアウト（左：ファイル一覧、右：エディタ＋コンソール）
    const workspace = document.createElement('div');
    workspace.className = 'pc-workspace';

    const sidebar = document.createElement('aside');
    sidebar.className = 'pc-sidebar';
    sidebar.innerHTML = `<div class="pc-sidebar-heading">SCRIPTS</div>`;
    this.fileListEl = document.createElement('div');
    this.fileListEl.className = 'pc-file-list';
    sidebar.appendChild(this.fileListEl);

    const mainPane = document.createElement('div');
    mainPane.className = 'pc-main-pane';

    const infoBar = document.createElement('div');
    infoBar.className = 'pc-info-bar';
    this.fileHeaderEl = document.createElement('div');
    this.fileHeaderEl.className = 'pc-file-title';
    this.fileDescEl = document.createElement('div');
    this.fileDescEl.className = 'pc-file-desc';
    infoBar.append(this.fileHeaderEl, this.fileDescEl);

    this.editor = new CodeEditorWidget({
      onRun: () => this.executeActiveScript(),
      onChange: (val) => {
        if (this.activeScriptId) {
          this.codeBuffers.set(this.activeScriptId, val);
        }
      },
    });

    const toolbar = document.createElement('div');
    toolbar.className = 'pc-toolbar';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn-secondary';
    resetBtn.textContent = '初期コードに戻す';
    resetBtn.addEventListener('click', () => this.resetActiveScript());

    const runBtn = document.createElement('button');
    runBtn.type = 'button';
    runBtn.className = 'btn btn-primary';
    runBtn.textContent = '▶ ビルド＆適用 (Ctrl+Enter)';
    runBtn.addEventListener('click', () => this.executeActiveScript());

    toolbar.append(resetBtn, runBtn);

    const consoleWrap = document.createElement('div');
    consoleWrap.className = 'pc-console-wrap';
    consoleWrap.innerHTML = `<div class="pc-console-header">TERMINAL OUTPUT</div>`;
    this.consoleEl = document.createElement('div');
    this.consoleEl.className = 'pc-console';
    this.consoleEl.addEventListener('click', () => this.advanceMonologue());
    consoleWrap.appendChild(this.consoleEl);

    mainPane.append(infoBar, this.editor.root, toolbar, consoleWrap);
    workspace.append(sidebar, mainPane);
    windowEl.append(titleBar, workspace);
    this.root.appendChild(windowEl);

    titleBar
      .querySelector('.pc-close-btn')
      ?.addEventListener('click', () => this.close());
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
  }

  public resetAllBuffers(): void {
    this.codeBuffers.clear();
    this.activeScriptId = null;
  }

  public get openState(): boolean {
    return this.isOpen;
  }

  public open(
    initialMonologue?: InteractionResult,
    preferredScriptId?: string
  ): void {
    this.executedScriptIds.clear();
    this.girlSurprisedWhenOpened = this.state.surpriseParty.girlSurprised;
    this.confessionSurprisedWhenOpened = this.state.confession.surprised;
    this.residentsReactionsWhenOpened = {
      ...this.state.overreactResidents.reactions,
    };
    this.kindGuardFixedWhenOpened = this.state.kindGuard.fixed;
    this.diagnosticsRunCountWhenOpened =
      this.state.controlRoom.diagnosticsRunCount;
    if (preferredScriptId) this.activeScriptId = preferredScriptId;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.refreshScripts();
    if (initialMonologue) {
      this.activeMonologue = initialMonologue;
      this.monologueLineIndex = 0;
      this.renderMonologue();
    }
  }

  /** エディタの表示中に流れる案内文を1行ずつ進め、最後に端末ログへ記録する。 */
  public advanceMonologue(): boolean {
    if (!this.activeMonologue) return false;

    if (this.monologueLineIndex < this.activeMonologue.lines.length - 1) {
      this.monologueLineIndex++;
      this.renderMonologue();
      return true;
    }

    const finished = this.activeMonologue;
    this.activeMonologue = null;
    if (finished.effect) finished.effect(this.state);
    this.logLines(
      finished.lines.map((line) =>
        line.speaker
          ? `${this.formatPlayerText(line.speaker)}「${this.formatPlayerText(line.text)}」`
          : this.formatPlayerText(line.text)
      ),
      'info'
    );
    return true;
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.editor.blur();
    this.root.classList.add('hidden');
    this.activeMonologue = null;
    // 未実行の編集内容は状態へ適用せず、閉じた時点のイベント結果だけをコールバックへ渡す。
    this.callbacks.onClose(
      !this.girlSurprisedWhenOpened && this.state.surpriseParty.girlSurprised,
      !this.confessionSurprisedWhenOpened && this.state.confession.surprised,
      this.state.overreactResidents.reactions.skyBlue !==
        this.residentsReactionsWhenOpened.skyBlue ||
        this.state.overreactResidents.reactions.waterTransparent !==
          this.residentsReactionsWhenOpened.waterTransparent ||
        this.state.overreactResidents.reactions.groundExists !==
          this.residentsReactionsWhenOpened.groundExists ||
        this.state.overreactResidents.reactions.fishRaining !==
          this.residentsReactionsWhenOpened.fishRaining,
      !this.kindGuardFixedWhenOpened && this.state.kindGuard.fixed,
      this.state.controlRoom.diagnosticsRunCount >
        this.diagnosticsRunCountWhenOpened,
      [...this.executedScriptIds]
    );
  }

  private getUnlockedScripts(): EditableScriptDefinition[] {
    return EDITABLE_SCRIPTS.filter((s) => s.unlockedWhen(this.state));
  }

  private refreshScripts(): void {
    const scripts = this.getUnlockedScripts();
    this.fileListEl.innerHTML = '';

    if (scripts.length === 0) {
      this.fileHeaderEl.textContent = '利用可能なスクリプトなし';
      this.fileDescEl.textContent = '';
      return;
    }

    if (
      !this.activeScriptId ||
      !scripts.some((s) => s.id === this.activeScriptId)
    ) {
      // まだ未クリアのファイルがあれば優先選択
      const defaultScript =
        scripts.find((s) => s.id === 'room_door' && this.state.door.roomLocked) ??
        scripts[scripts.length - 1];
      this.activeScriptId = defaultScript.id;
    }

    for (const script of scripts) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pc-file-btn ${
        script.id === this.activeScriptId ? 'active' : ''
      }`;
      btn.innerHTML = `
        <span class="file-icon">JS</span>
        <span class="file-name">${script.fileName}</span>
        ${
          script.isTutorial && this.state.controlRoom.hasHint
            ? '<span class="tutorial-tag">TUTORIAL</span>'
            : ''
        }
      `;
      btn.addEventListener('click', () => {
        this.activeScriptId = script.id;
        this.refreshScripts();
      });
      this.fileListEl.appendChild(btn);
    }

    const active = scripts.find((s) => s.id === this.activeScriptId)!;
    const buffered = this.codeBuffers.get(active.id) ?? active.initialCode;
    this.codeBuffers.set(active.id, buffered);

    this.fileHeaderEl.textContent = `${active.fileName} — ${active.title}`;
    this.fileDescEl.textContent = active.description;
    this.editor.setScript(active, buffered, this.state.controlRoom.hasHint);
    this.logLines([`> ${active.fileName} を開きました。`], 'info');
  }

  private resetActiveScript(): void {
    const script = EDITABLE_SCRIPTS.find((s) => s.id === this.activeScriptId);
    if (!script) return;
    this.codeBuffers.set(script.id, script.initialCode);
    this.editor.setScript(
      script,
      script.initialCode,
      this.state.controlRoom.hasHint
    );
    this.logLines([`> ${script.fileName} を初期コードにリセットしました。`], 'info');
  }

  private renderMonologue(): void {
    const monologue = this.activeMonologue;
    if (!monologue) return;

    const visibleLines = monologue.lines
      .slice(0, this.monologueLineIndex + 1)
      .map((line) =>
        line.speaker
          ? `${this.formatPlayerText(line.speaker)}「${this.formatPlayerText(line.text)}」`
          : this.formatPlayerText(line.text)
      );
    this.logLines(
      [
        ...visibleLines,
        '> Enter またはコンソールをクリックして続きを読む',
      ],
      'info'
    );
  }

  /** 選択中コードを実行し、成功した場合のみ診断表示と状態変化を通知する。 */
  private executeActiveScript(): void {
    const script = EDITABLE_SCRIPTS.find((s) => s.id === this.activeScriptId);
    if (!script) return;

    const code = this.editor.getValue();
    this.codeBuffers.set(script.id, code);

    const result = script.execute(code, this.state);

    if (!result.success) {
      this.sound.play('alert');
      this.logLines(
        [
          ...result.logs,
          result.errorMessage ?? 'ビルドに失敗しました。',
        ],
        'error'
      );
      return;
    }

    this.executedScriptIds.add(script.id);

    if (result.systemDiagnostics) {
      this.callbacks.onSystemDiagnostics?.(result.systemDiagnostics);
    }

    if (result.worldChangeNotices.length > 0) {
      this.sound.play('unlock');
      this.callbacks.onWorldChanged(result.worldChangeNotices);
    } else {
      this.sound.play('talk');
    }

    this.logLines(
      [
        '✔ BUILD SUCCEEDED',
        ...result.logs,
        ...result.worldChangeNotices.map((n) => `★ ${n}`),
      ],
      result.worldChangeNotices.length > 0 ? 'success' : 'info'
    );
  }

  private logLines(
    lines: string[],
    tone: 'info' | 'success' | 'error'
  ): void {
    this.consoleEl.innerHTML = '';
    for (const line of lines) {
      const row = document.createElement('div');
      row.className = `console-line ${tone}`;
      row.textContent = line;
      this.consoleEl.appendChild(row);
    }
    this.consoleEl.scrollTop = this.consoleEl.scrollHeight;
  }

  private formatPlayerText(text: string): string {
    const name = this.state.playerStats.name || '綾人';
    return text.replace(/綾人|主人公/g, () => name);
  }
}
