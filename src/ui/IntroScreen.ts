import { EDITABLE_SCRIPTS } from '../data/scripts';
import type { SoundManager } from '../engine/SoundManager';
import type { GameState } from '../types/game';
import { CodeEditorWidget } from './CodeEditorWidget';

/**
 * オープニング（開発中ゲームのデバッグ依頼）画面。
 * 主人公が起動スクリプトを実行して、デバッグモードでゲーム世界へ入ります。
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
      <div class="intro-badge">SCENE 00：デバッグの依頼</div>
      <h2>SCENE 00：デバッグの依頼</h2>
      <p>
        先輩プログラマー「ちょっとゲーム内の動作確認をお願いしてもいい？」<br />
        先輩「昨日コードを整理したんだけど、念のため確認しておいてほしいんだ。」ゲームを起動し、下のスクリプトを実行しよう。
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
        <div class="warp-glitch">DEBUG MODE: WORLD LOGIN</div>
        <p>デバッグモードを起動し、ゲーム世界へログインしています……。</p>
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
