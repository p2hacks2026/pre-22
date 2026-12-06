/**
 * タイトル画面コンポーネント。
 */
export class TitleScreen {
  public readonly root: HTMLElement;

  constructor(onStart: () => void) {
    this.root = document.createElement('div');
    this.root.className = 'title-screen';

    this.root.innerHTML = `
      <div class="title-card">
        <div class="title-eyebrow">INTERACTIVE PROGRAMMING RPG</div>
        <h1 class="title-logo"><span class="bang">!</span>WORLD</h1>
        <p class="title-tagline">記号を変えれば、物語が変わる。</p>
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

    this.root
      .querySelector('.title-start-btn')
      ?.addEventListener('click', () => onStart());
  }

  public show(): void {
    this.root.classList.remove('hidden');
  }

  public hide(): void {
    this.root.classList.add('hidden');
  }
}
