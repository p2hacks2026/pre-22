/**
 * 主人公名の入力とゲーム開始操作を受け付けるタイトル画面。
 * 入力名は開始コールバックへ渡され、以降の画面表示に利用される。
 */
/**
 * タイトル画面コンポーネント。
 */
export class TitleScreen {
  public readonly root: HTMLElement;
  private nameInput: HTMLInputElement;

  constructor(onStart: (playerName: string) => void) {
    this.root = document.createElement('div');
    this.root.className = 'title-screen';

    this.root.innerHTML = `
      <div class="title-card">
        <div class="title-eyebrow">INTERACTIVE PROGRAMMING RPG</div>
        <h1 class="title-logo"><span class="bang">!</span>NVERT</h1>
        <p class="title-tagline">記号を変えれば、物語が変わる。</p>
        <label class="title-name-field">
          主人公の名前
          <input class="title-name-input" type="text" maxlength="20" autocomplete="off">
        </label>
        <div class="title-controls">
          <div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移動</div>
          <div><kbd>Enter</kbd> 調べる・会話</div>
          <div><kbd>E</kbd> インベントリ</div>
          <div><kbd>Space</kbd> 開発用PCを開く</div>
        </div>
        <button type="button" class="btn btn-primary title-start-btn">
          ゲームを始める [Enter]
        </button>
      </div>
    `;

    this.nameInput = this.root.querySelector('.title-name-input')!;
    this.nameInput.value = '綾人';
    this.root
      .querySelector('.title-start-btn')
      ?.addEventListener('click', () => onStart(this.getPlayerName()));
  }

  public getPlayerName(): string {
    return this.nameInput.value.trim() || '綾人';
  }

  public show(): void {
    this.root.classList.remove('hidden');
  }

  public hide(): void {
    this.root.classList.add('hidden');
  }
}
