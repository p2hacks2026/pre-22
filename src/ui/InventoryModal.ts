/**
 * 所持アイテム一覧とプレイヤーの状態値を表示するインベントリUI。
 * 選択中の品の画像・説明を詳細欄に切り替えて表示する。
 */
import { ITEMS } from '../data/items';
import type { SoundManager } from '../engine/SoundManager';
import type { GameState } from '../types/game';

/**
 * [E]キーで開閉するインベントリ & プレイヤーステータス画面。
 * IDカードのランクやマスターキー状態など、コードを読むための手がかりもここで確認できます。
 */
export class InventoryModal {
  public readonly root: HTMLElement;
  private listEl: HTMLElement;
  private detailEl: HTMLElement;
  private statusEl: HTMLElement;
  private selectedItemId: string | null = null;
  private isOpen = false;

  constructor(
    private state: GameState,
    private sound: SoundManager,
    private onClose: () => void
  ) {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';

    const panel = document.createElement('div');
    panel.className = 'inventory-window';

    const header = document.createElement('div');
    header.className = 'inventory-header';
    header.innerHTML = `
      <div>
        <span class="inv-title">INVENTORY & STATUS</span>
        <span class="inv-sub">所持品と現在のプレイヤー変数</span>
      </div>
      <button type="button" class="pc-close-btn">閉じる [E / Esc]</button>
    `;

    this.statusEl = document.createElement('div');
    this.statusEl.className = 'inventory-status-bar';

    const body = document.createElement('div');
    body.className = 'inventory-body';

    this.listEl = document.createElement('div');
    this.listEl.className = 'inventory-list';

    this.detailEl = document.createElement('div');
    this.detailEl.className = 'inventory-detail';

    body.append(this.listEl, this.detailEl);
    panel.append(header, this.statusEl, body);
    this.root.appendChild(panel);

    header
      .querySelector('.pc-close-btn')
      ?.addEventListener('click', () => this.close());
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
  }

  public get openState(): boolean {
    return this.isOpen;
  }

  public open(): void {
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.onClose();
  }

  public handleKeyDown(e: KeyboardEvent): void {
    const direction =
      e.code === 'KeyW' || e.code === 'ArrowUp'
        ? -1
        : e.code === 'KeyS' || e.code === 'ArrowDown'
          ? 1
          : 0;
    if (direction === 0) return;

    e.preventDefault();
    const itemIds = this.state.inventory.filter((id) => ITEMS[id]);
    if (itemIds.length === 0) return;

    const currentIndex = this.selectedItemId
      ? itemIds.indexOf(this.selectedItemId)
      : -1;
    const nextIndex = Math.max(
      0,
      Math.min(itemIds.length - 1, (currentIndex < 0 ? 0 : currentIndex) + direction)
    );
    if (nextIndex === currentIndex) return;

    this.selectedItemId = itemIds[nextIndex];
    this.sound.play('talk');
    this.render();
  }

  private render(): void {
    const statusValues = [
      ['player.name', this.state.playerStats.name],
      ['player.age', String(this.state.playerStats.age)],
      ['player.rank', this.state.playerStats.rank],
      ['player.hasMasterKey', String(this.state.playerStats.hasMasterKey)],
    ];
    this.statusEl.replaceChildren(
      ...statusValues.map(([label, value]) => {
        const row = document.createElement('span');
        const valueEl = document.createElement('b');
        valueEl.textContent = `"${value}"`;
        row.append(`${label}: `, valueEl);
        return row;
      })
    );

    this.listEl.innerHTML = '';
    const invIds = this.state.inventory;

    if (
      !this.selectedItemId ||
      !invIds.includes(this.selectedItemId)
    ) {
      this.selectedItemId = invIds[0] ?? null;
    }

    for (const id of invIds) {
      const item = ITEMS[id];
      if (!item) continue;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `inv-item-btn ${
        id === this.selectedItemId ? 'active' : ''
      }`;
      const icon = document.createElement('span');
      icon.className = 'inv-icon';
      if (item.image) {
        const image = document.createElement('img');
        image.src = item.image;
        image.alt = item.name;
        image.style.width = '32px';
        image.style.height = '32px';
        image.style.objectFit = 'contain';
        image.style.mixBlendMode = 'lighten';
        icon.appendChild(image);
      } else {
        icon.textContent = item.icon;
      }
      const name = document.createElement('span');
      name.textContent = item.name;
      btn.append(icon, name);
      btn.addEventListener('click', () => {
        this.selectedItemId = id;
        this.render();
      });
      this.listEl.appendChild(btn);
    }

    const activeItem = this.selectedItemId
      ? ITEMS[this.selectedItemId]
      : undefined;

    if (activeItem) {
      const image = document.createElement('img');
      image.className = 'inv-detail-icon';
      if (activeItem.image) {
        image.src = activeItem.image;
        image.alt = activeItem.name;
        image.style.width = '160px';
        image.style.height = '120px';
        image.style.maxWidth = '100%';
        image.style.objectFit = 'contain';
        image.style.mixBlendMode = 'lighten';
      }
      const icon = document.createElement('div');
      icon.className = 'inv-detail-icon';
      icon.textContent = activeItem.icon;
      const name = document.createElement('h3');
      name.className = 'inv-detail-name';
      name.textContent = activeItem.name;
      const description = document.createElement('p');
      description.className = 'inv-detail-desc';
      description.textContent = activeItem.description;
      this.detailEl.replaceChildren(
        activeItem.image ? image : icon,
        name,
        description
      );
    } else {
      this.detailEl.innerHTML = `<p class="inv-detail-desc">アイテムを所持していません。</p>`;
    }
  }
}
