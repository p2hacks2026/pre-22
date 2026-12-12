/**
 * ゲーム開始前にプレイヤーが起動スクリプトを編集・実行する導入画面。
 * enterGameWorld() の呼び出しを確認してからゲーム世界への遷移演出を始める。
 */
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
  private card: HTMLElement;
  private editor: CodeEditorWidget;
  private logEl: HTMLElement;
  private warpOverlay: HTMLElement;
  private storyTextEl: HTMLElement;
  private runBtn: HTMLButtonElement;
  private introScript = EDITABLE_SCRIPTS.find((s) => s.id === 'intro_boot')!;

  constructor(
    private state: GameState,
    private sound: SoundManager,
    private onEnterGameWorld: () => void
  ) {
    this.root = document.createElement('div');
    this.root.className = 'intro-screen hidden';

    this.card = document.createElement('div');
    this.card.className = 'intro-card';

    const storyHeader = document.createElement('div');
    storyHeader.className = 'intro-story-header';
    storyHeader.innerHTML = `
      <div class="intro-badge">SCENE 00：デバッグの依頼</div>
      <h2>SCENE 00：デバッグの依頼</h2>
      <p></p>
    `;
    this.storyTextEl = storyHeader.querySelector('p')!;

    this.editor = new CodeEditorWidget({
      onRun: () => this.runIntroCode(),
    });

    const footer = document.createElement('div');
    footer.className = 'intro-footer';

    this.logEl = document.createElement('div');
    this.logEl.className = 'intro-log';
    this.logEl.textContent = '> 待機中：コードを書き換えて「実行」を押してください。';

    this.runBtn = document.createElement('button');
    this.runBtn.type = 'button';
    this.runBtn.className = 'btn btn-primary';
    this.runBtn.addEventListener('click', () => this.handleIntroAction());

    footer.append(this.logEl, this.runBtn);
    this.card.append(storyHeader, this.editor.root, footer);

    this.warpOverlay = document.createElement('div');
    this.warpOverlay.className = 'warp-overlay hidden';
    this.warpOverlay.innerHTML = `
      <div class="warp-message">
        <div class="warp-glitch">DEBUG MODE: WORLD LOGIN</div>
        <p>デバッグモードを起動し、ゲーム世界へログインしています……。</p>
      </div>
    `;

    this.root.append(this.card, this.warpOverlay);
  }

  public show(): void {
    this.root.classList.add('hidden');
    this.warpOverlay.classList.add('hidden');
    this.card.classList.add('hidden');
    const personalizedCode = this.introScript.initialCode.replace(
      'name: "綾人"',
      `name: ${JSON.stringify(this.state.playerStats.name)}`
    );
    this.editor.setScript(this.introScript, personalizedCode);
  }

  public beginBootSequence(): void {
    this.root.classList.remove('hidden');
    this.card.classList.remove('hidden');
    this.storyTextEl.textContent =
      '先輩との動作確認の会話は終わった。boot_sequence.js を実行してゲームを起動しよう。';
    this.editor.root.classList.remove('hidden');
    this.runBtn.textContent = '▶ 実行する (Ctrl+Enter)';
    this.logEl.className = 'intro-log';
    this.logEl.textContent = '> boot_sequence.js を書き換えてデバッグ起動しよう。';
  }

  public hide(): void {
    this.root.classList.add('hidden');
  }

  private handleIntroAction(): void {
    this.runIntroCode();
  }

  private runIntroCode(): void {
    const code = this.editor.getValue();
    // 初期値 enterWorld=false のため、== を != に直すと条件が成立して enterGameWorld(developer) が呼ばれる。
    // 実行自体が成功しても enterWorld 条件が成立せずAPIが呼ばれなければ、世界には遷移しない。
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
