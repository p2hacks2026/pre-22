/**
 * エンディングの識別情報・タイトル・エピローグをカード形式で表示するUI。
 * エピローグをプレイヤー状態に応じて生成し、タイトルへ戻る導線を提供する。
 */
import { ENDINGS } from '../data/endings';
import type { GameState } from '../types/game';

/**
 * エンディング画面コンポーネント。
 * 到達したエンディングのタイトルとエピローグを表示し、リスタートできます。
 */
export class EndingScreen {
  public readonly root: HTMLElement;
  private codeEl: HTMLElement;
  private titleEl: HTMLElement;
  private subEl: HTMLElement;
  private bodyEl: HTMLElement;

  /** エンディング結果カードと、タイトルへ戻る操作を生成する。 */
  constructor(onRestart: () => void) {
    this.root = document.createElement('div');
    this.root.className = 'ending-screen hidden';

    const card = document.createElement('div');
    card.className = 'ending-card';

    this.codeEl = document.createElement('div');
    this.codeEl.className = 'ending-code';

    this.subEl = document.createElement('div');
    this.subEl.className = 'ending-subtitle';

    this.titleEl = document.createElement('h2');
    this.titleEl.className = 'ending-title';

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'ending-body';

    const restartBtn = document.createElement('button');
    restartBtn.type = 'button';
    restartBtn.className = 'btn btn-primary';
    restartBtn.textContent = 'タイトルへ戻る（別の分岐を試す）';
    restartBtn.addEventListener('click', () => onRestart());

    card.append(
      this.codeEl,
      this.subEl,
      this.titleEl,
      this.bodyEl,
      restartBtn
    );
    this.root.appendChild(card);
  }

  /** IDに対応するタイトル・エピローグを差し込み、カードを表示する。 */
  public show(endingId: string, state: GameState): void {
    const ending = ENDINGS.find((e) => e.id === endingId) ?? ENDINGS[0];
    this.root.dataset.ending = ending.id;
    this.root.style.setProperty('--ending-accent', ending.themeColor);
    this.codeEl.textContent = ending.code;
    this.codeEl.style.color = ending.themeColor;
    this.subEl.textContent = ending.subtitle;
    this.titleEl.textContent = ending.title;

    // エピローグは文字列として挿入し、HTMLとして解釈させない。
    this.bodyEl.innerHTML = '';
    for (const paragraph of ending.getEpilogue(state)) {
      const p = document.createElement('p');
      p.textContent = paragraph;
      this.bodyEl.appendChild(p);
    }

    this.root.classList.remove('hidden', 'ending-enter');
    void this.root.offsetWidth;
    this.root.classList.add('ending-enter');
  }

  /** 画面を隠し、次のプレイ用にエンディング識別子を消去する。 */
  public hide(): void {
    this.root.classList.add('hidden');
    this.root.classList.remove('ending-enter');
    delete this.root.dataset.ending;
  }
}
