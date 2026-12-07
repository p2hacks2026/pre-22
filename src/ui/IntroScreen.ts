import { EDITABLE_SCRIPTS } from '../data/scripts';
import type { SoundManager } from '../engine/SoundManager';
import type { GameState } from '../types/game';
import { CodeEditorWidget } from './CodeEditorWidget';

/**
 * オープニング（現実世界でのリリース前最終チェック）画面。
 * 30歳のプログラマーである主人公が「世界に入る」コードを書き換えて実行すると、
 * ゲーム世界へ吸い込まれます。
 */
export class IntroScreen {
  public readonly root: HTMLElement;
  private editor: CodeEditorWidget;
  private logEl: HTMLElement;
  private warpOverlay: HTMLElement;
  private introScript = EDITABLE_SCRIPTS.find((s) => s.id === 'intro_boot')!;

  constructor(
    private state: GameState,
    private sound: SoundManager,
    private onEnterGameWorld: () => void
  ) {
    this.root = document.createElement('div');
    this.root.className = 'intro-screen hidden';

    const card = document.createElement('div');
    card.className = 'intro-card';

    const storyHeader = document.createElement('div');
    storyHeader.className = 'intro-story-header';
    storyHeader.innerHTML = `
      <div class="intro-badge">PROLOGUE // 現実世界・AM 02:40</div>
      <h2>リリース前 最終動作確認</h2>
      <p>
        30歳のプログラマー・綾人は、個人制作RPGのリリース直前チェックを行っていた。<br />
        動作確認のため、下の起動スクリプトを書き換えて実行してみよう。
      </p>
    `;

    this.editor = new CodeEditorWidget({
      onRun: () => this.runIntroCode(),
    });

    const footer = document.createElement('div');
    footer.className = 'intro-footer';

    this.logEl = document.createElement('div');
    this.logEl.className = 'intro-log';
    this.logEl.textContent = '> 待機中：コードを書き換えて「実行」を押してください。';

    const runBtn = document.createElement('button');
    runBtn.type = 'button';
    runBtn.className = 'btn btn-primary';
    runBtn.textContent = '▶ 実行する (Ctrl+Enter)';
    runBtn.addEventListener('click', () => this.runIntroCode());

    footer.append(this.logEl, runBtn);
    card.append(storyHeader, this.editor.root, footer);

    this.warpOverlay = document.createElement('div');
    this.warpOverlay.className = 'warp-overlay hidden';
    this.warpOverlay.innerHTML = `
      <div class="warp-message">
        <div class="warp-glitch">FATAL EXCEPTION: REALITY_BOUNDARY_INVERTED</div>
        <p>モニターの強烈な光が、綾人の意識をゲームの世界へと引きずり込む……！</p>
      </div>
    `;

    this.root.append(card, this.warpOverlay);
  }

  public show(): void {
    this.root.classList.remove('hidden');
    this.warpOverlay.classList.add('hidden');
    this.editor.setScript(this.introScript, this.introScript.initialCode);
    this.logEl.className = 'intro-log';
    this.logEl.textContent = '> 待機中：コードを書き換えて「実行」を押してください。';
  }

  public hide(): void {
    this.root.classList.add('hidden');
  }

  private runIntroCode(): void {
    const code = this.editor.getValue();
    const res = this.introScript.execute(code, this.state);

    if (!res.success) {
      this.sound.play('alert');
      this.logEl.className = 'intro-log error';
      this.logEl.textContent = res.errorMessage ?? 'エラーが発生しました。';
      return;
    }

    if (this.state.intro.enterWorld) {
      this.sound.play('glitch');
      this.logEl.className = 'intro-log success';
      this.logEl.textContent = res.logs[res.logs.length - 1] ?? '起動完了！';
      this.warpOverlay.classList.remove('hidden');
      window.setTimeout(() => {
        this.hide();
        this.onEnterGameWorld();
      }, 1700);
    } else {
      this.sound.play('talk');
      this.logEl.className = 'intro-log';
      this.logEl.textContent =
        'enterWorld の判定が false のままです。コードを書き換えてみよう！';
    }
  }
}
