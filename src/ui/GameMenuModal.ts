/**
 * プレイ中の操作方法と一時停止メニューを表示するUI。
 * タイトルへ戻る操作は確認画面を経由し、誤操作で進行を失わないようにする。
 */
/**
 * プレイ中に開くメニュー。タイトルへ戻る操作は確認を挟んでから実行する。
 */
export class GameMenuModal {
  public readonly root: HTMLElement;
  private isOpen = false;
  private menuPanel: HTMLElement;
  private confirmPanel: HTMLElement;

  constructor(private onReturnToTitle: () => void) {
    this.root = document.createElement('div');
    this.root.className = 'game-menu-backdrop hidden';
    this.root.innerHTML = `
      <section class="game-menu-window" role="dialog" aria-modal="true" aria-labelledby="game-menu-title">
        <div class="game-menu-panel">
          <h2 id="game-menu-title">メニュー</h2>
          <div class="game-menu-controls" aria-label="操作方法">
            <p><kbd>WASD</kbd> 移動</p>
            <p><kbd>Enter</kbd> 調べる・話しかける</p>
            <p><kbd>E</kbd> 所持品を開く</p>
            <p><kbd>Space</kbd> PCを開く</p>
            <p><kbd>Esc</kbd> メニューを開く・閉じる</p>
          </div>
          <button type="button" class="btn btn-primary menu-continue-btn">ゲームに戻る</button>
          <button type="button" class="btn btn-secondary menu-return-btn">タイトルに戻る</button>
        </div>
        <div class="game-menu-panel hidden">
          <h2>タイトルに戻りますか？</h2>
          <p>現在の進行状況は失われます。</p>
          <button type="button" class="btn btn-primary menu-confirm-btn">タイトルに戻る</button>
          <button type="button" class="btn btn-secondary menu-cancel-btn">キャンセル</button>
        </div>
      </section>
    `;

    [this.menuPanel, this.confirmPanel] = Array.from(
      this.root.querySelectorAll<HTMLElement>('.game-menu-panel')
    );
    this.root
      .querySelector('.menu-continue-btn')
      ?.addEventListener('click', () => this.close());
    this.root
      .querySelector('.menu-return-btn')
      ?.addEventListener('click', () => this.showConfirmation());
    this.root
      .querySelector('.menu-cancel-btn')
      ?.addEventListener('click', () => this.showMenu());
    this.root
      .querySelector('.menu-confirm-btn')
      ?.addEventListener('click', () => {
        this.close();
        this.onReturnToTitle();
      });
    this.root.addEventListener('click', (event) => {
      if (event.target === this.root) this.close();
    });
  }

  public get openState(): boolean {
    return this.isOpen;
  }

  public open(): void {
    this.isOpen = true;
    this.showMenu();
    this.root.classList.remove('hidden');
  }

  public close(): void {
    this.isOpen = false;
    this.root.classList.add('hidden');
  }

  public handleKeyDown(event: KeyboardEvent): void {
    if (event.code !== 'Escape' || event.repeat) return;
    event.preventDefault();
    if (this.confirmPanel.classList.contains('hidden')) {
      this.close();
    } else {
      this.showMenu();
    }
  }

  private showMenu(): void {
    this.menuPanel.classList.remove('hidden');
    this.confirmPanel.classList.add('hidden');
  }

  private showConfirmation(): void {
    this.menuPanel.classList.add('hidden');
    this.confirmPanel.classList.remove('hidden');
  }
}
