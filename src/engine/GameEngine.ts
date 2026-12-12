/**
 * マップ内のプレイヤー移動・衝突判定・調査イベントを進行させるエンジン。
 * 入力、マップ遷移、オーバーレイ中の停止制御をまとめて Renderer へ状態を渡す。
 */
import { DIALOGUES } from '../data/dialogues';
import { MAPS } from '../data/maps';
import type {
  Direction,
  GameState,
  InteractionResult,
  MapDefinition,
  PlayerPosition,
} from '../types/game';
import { type HighlightTarget, Renderer, TILE_SIZE } from './Renderer';
import { SoundManager } from './SoundManager';

export interface EngineCallbacks {
  onOpenDialogue: (result: InteractionResult) => void;
  onTogglePC: () => void;
  onToggleInventory: () => void;
  onMapChanged: (map: MapDefinition) => void;
  onToast: (message: string) => void;
  isOverlayActive: () => boolean;
}

const MOVE_SPEED = 200; // px/sec
const HITBOX_MARGIN = 10; // 48pxタイルに対して28x28の足元コリジョン

/**
 * RPGフィールドの移動・当たり判定・イベント発火を統括するゲームエンジン。
 */
export class GameEngine {
  private keysDown = new Set<string>();
  private rafId: number | null = null;
  private lastTime = 0;
  private warpCooldownMs = 0;
  private warpExitTile: { mapId: string; tx: number; ty: number } | null = null;
  private stepSoundTimer = 0;

  public playerPos: PlayerPosition = {
    mapId: 'room',
    x: 3 * TILE_SIZE,
    y: 2 * TILE_SIZE,
    dir: 'down',
  };

  constructor(
    private state: GameState,
    private renderer: Renderer,
    private sound: SoundManager,
    private callbacks: EngineCallbacks
  ) {}

  public resetPositionToStart(): void {
    this.playerPos = {
      mapId: 'room',
      x: 3 * TILE_SIZE,
      y: 2 * TILE_SIZE,
      dir: 'down',
    };
    this.state.currentMapId = 'room';
    this.warpCooldownMs = 0;
    this.warpExitTile = null;
    this.callbacks.onMapChanged(this.getCurrentMap());
  }

  /** 現在のマップIDに対応するマップ定義を返す。 */
  public getCurrentMap(): MapDefinition {
    return MAPS[this.state.currentMapId] ?? MAPS.room;
  }

  /**
   * 指定マップへ移動し、プレイヤー座標・向き・ワープ連続発生防止状態を更新する。
   * 出口側から到着した直後に隣接ワープが再発動しないよう、到着タイルも記録する。
   */
  public moveToMap(
    mapId: string,
    tx: number,
    ty: number,
    dir: Direction
  ): void {
    const map = MAPS[mapId];
    if (!map) {
      throw new Error(`Unknown map: ${mapId}`);
    }

    this.clearMovementKeys();
    this.state.currentMapId = mapId;
    this.playerPos = {
      mapId,
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      dir,
    };
    this.warpCooldownMs = 350;
    this.warpExitTile = { mapId, tx, ty };
    this.sound.play('unlock');
    this.callbacks.onMapChanged(map);
  }

  public start(): void {
    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    this.callbacks.onMapChanged(this.getCurrentMap());
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this.update(dt, now);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.keysDown.clear();
  }

  public clearMovementKeys(): void {
    this.keysDown.clear();
  }

  private handleResize = (): void => {
    this.renderer.resize(window.innerWidth, window.innerHeight);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
    if (activeTag === 'TEXTAREA' || activeTag === 'INPUT') {
      return;
    }

    const code = e.code;

    // オーバーレイ表示中でも Space / E のトグルをUI側と連携して処理しないよう isOverlayActive で分岐
    if (this.callbacks.isOverlayActive()) {
      return;
    }

    if (code === 'Space') {
      e.preventDefault();
      if (e.repeat) return;
      if (!this.state.hasPC) {
        this.sound.play('alert');
        this.callbacks.onToast('まだノートPCを持っていない！机の上を探してみよう。');
        return;
      }
      this.clearMovementKeys();
      this.sound.play('open_pc');
      this.callbacks.onTogglePC();
      return;
    }

    if (code === 'KeyE') {
      e.preventDefault();
      if (e.repeat) return;
      this.clearMovementKeys();
      this.sound.play('talk');
      this.callbacks.onToggleInventory();
      return;
    }

    if (code === 'Enter' || code === 'NumpadEnter') {
      e.preventDefault();
      if (e.repeat) return;
      this.triggerInteraction();
      return;
    }

    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
      this.keysDown.add(code);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private update(dt: number, nowMs: number): void {
    if (this.warpCooldownMs > 0) {
      this.warpCooldownMs = Math.max(0, this.warpCooldownMs - dt * 1000);
    }

    let isMoving = false;
    if (!this.callbacks.isOverlayActive()) {
      isMoving = this.updateMovement(dt);
    }

    const map = this.getCurrentMap();
    const target = this.findFacingTarget(map);
    this.renderer.render(
      map,
      this.playerPos,
      this.state,
      nowMs,
      isMoving,
      target
    );
  }

  private updateMovement(dt: number): boolean {
    let dx = 0;
    let dy = 0;

    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) dy -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) dy += 1;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) dx -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) dx += 1;

    if (dx === 0 && dy === 0) return false;

    if (Math.abs(dx) >= Math.abs(dy)) {
      this.playerPos.dir = dx < 0 ? 'left' : 'right';
    } else {
      this.playerPos.dir = dy < 0 ? 'up' : 'down';
    }

    // 斜め移動だけ速くならないよう、移動ベクトルを単位長にそろえる。
    const len = Math.hypot(dx, dy);
    const vx = (dx / len) * MOVE_SPEED * dt;
    const vy = (dy / len) * MOVE_SPEED * dt;

    const map = this.getCurrentMap();

    // 軸ごとに衝突判定することで、壁沿いに滑る移動を可能にする。
    const nextX = this.playerPos.x + vx;
    if (!this.checkCollision(map, nextX, this.playerPos.y)) {
      this.playerPos.x = nextX;
    }

    // Y軸移動
    const nextY = this.playerPos.y + vy;
    if (!this.checkCollision(map, this.playerPos.x, nextY)) {
      this.playerPos.y = nextY;
    }

    this.stepSoundTimer -= dt;
    if (this.stepSoundTimer <= 0) {
      this.sound.play('step');
      this.stepSoundTimer = 0.24;
    }

    // ワープ踏破チェック
    this.checkStepWarp(map);
    return true;
  }

  private checkCollision(map: MapDefinition, px: number, py: number): boolean {
    // 描画上の全身ではなく足元の四隅をタイル座標へ変換し、壁・固体タイル・表示中NPCを調べる。
    const left = px + HITBOX_MARGIN;
    const right = px + TILE_SIZE - HITBOX_MARGIN;
    const top = py + HITBOX_MARGIN + 6;
    const bottom = py + TILE_SIZE - 4;

    const corners = [
      { x: left, y: top },
      { x: right, y: top },
      { x: left, y: bottom },
      { x: right, y: bottom },
    ];

    // 足元の四隅だけを調べ、タイル・壁・表示中NPCとの重なりを防ぐ。
    for (const c of corners) {
      const tx = Math.floor(c.x / TILE_SIZE);
      const ty = Math.floor(c.y / TILE_SIZE);

      if (
        ty < 0 ||
        ty >= map.layout.length ||
        tx < 0 ||
        tx >= (map.layout[ty]?.length ?? 0)
      ) {
        return true;
      }

      // 通過可能なワープ先（ロック解除済みのドアや門）はすり抜け許可
      const warp = map.warps.find((w) => w.tx === tx && w.ty === ty);
      if (warp && !warp.requireEnter && (!warp.canWarp || warp.canWarp(this.state))) {
        continue;
      }

      const ch = map.layout[ty][tx];
      const legend = map.legend[ch];
      if (!legend || legend.solid) {
        return true;
      }

      const npcHit = map.npcs.some(
        (n) =>
          n.tx === tx &&
          n.ty === ty &&
          (!n.visibleWhen || n.visibleWhen(this.state))
      );
      if (npcHit) return true;
    }

    return false;
  }

  private checkStepWarp(map: MapDefinition): void {
    if (this.isWarpTransitionBlocked(map)) return;

    const centerTx = Math.floor((this.playerPos.x + TILE_SIZE / 2) / TILE_SIZE);
    const centerTy = Math.floor((this.playerPos.y + TILE_SIZE / 2) / TILE_SIZE);

    const warp = map.warps.find(
      (w) => w.tx === centerTx && w.ty === centerTy && !w.requireEnter
    );
    if (!warp) return;

    if (!warp.canWarp || warp.canWarp(this.state)) {
      this.performWarp(warp);
    }
  }

  /** ワープ前処理を実行し、定義済みの到着座標と向きでマップを切り替える。 */
  private performWarp(warp: MapDefinition['warps'][number]): void {
    if (
      !warp.requireEnter &&
      this.isWarpTransitionBlocked(this.getCurrentMap())
    ) {
      this.callbacks.onToast('出口から少し離れてから移動してください。');
      return;
    }

    if (warp.onWarp) {
      warp.onWarp(this.state);
    }
    this.moveToMap(
      warp.targetMapId,
      warp.targetTx,
      warp.targetTy,
      warp.targetDir
    );
  }

  private isWarpTransitionBlocked(map: MapDefinition): boolean {
    if (this.warpCooldownMs > 0) return true;
    if (!this.warpExitTile) return false;

    const centerTx = Math.floor((this.playerPos.x + TILE_SIZE / 2) / TILE_SIZE);
    const centerTy = Math.floor((this.playerPos.y + TILE_SIZE / 2) / TILE_SIZE);
    const { mapId, tx, ty } = this.warpExitTile;
    if (
      mapId === map.id &&
      Math.abs(centerTx - tx) <= 1 &&
      Math.abs(centerTy - ty) <= 1
    ) {
      return true;
    }

    this.warpExitTile = null;
    return false;
  }

  private getFacingTileCoords(): { tx: number; ty: number } {
    const centerTx = Math.floor((this.playerPos.x + TILE_SIZE / 2) / TILE_SIZE);
    const centerTy = Math.floor((this.playerPos.y + TILE_SIZE / 2) / TILE_SIZE);
    const offsets: Record<Direction, { dx: number; dy: number }> = {
      up: { dx: 0, dy: -1 },
      down: { dx: 0, dy: 1 },
      left: { dx: -1, dy: 0 },
      right: { dx: 1, dy: 0 },
    };
    const off = offsets[this.playerPos.dir];
    return { tx: centerTx + off.dx, ty: centerTy + off.dy };
  }

  private findFacingTarget(map: MapDefinition): HighlightTarget | null {
    const { tx, ty } = this.getFacingTileCoords();

    const npc = map.npcs.find(
      (n) =>
        n.tx === tx &&
        n.ty === ty &&
        (!n.visibleWhen || n.visibleWhen(this.state))
    );
    if (npc) return { tx, ty, label: `${npc.name}と話す` };

    const obj = map.interactables.find((o) => o.tx === tx && o.ty === ty);
    if (obj) return { tx, ty, label: obj.label };

    const warp = map.warps.find((w) => w.tx === tx && w.ty === ty);
    if (warp) {
      const can = !warp.canWarp || warp.canWarp(this.state);
      return { tx, ty, label: can ? '移動する' : '調べる' };
    }

    return null;
  }

  /** 向いている1マスをNPC、調べられる物、ワープの順に調べてイベントを開始する。 */
  private triggerInteraction(): void {
    const map = this.getCurrentMap();
    const { tx, ty } = this.getFacingTileCoords();

    // 1. NPC
    const npc = map.npcs.find(
      (n) =>
        n.tx === tx &&
        n.ty === ty &&
        (!n.visibleWhen || n.visibleWhen(this.state))
    );
    if (npc) {
      const fn = DIALOGUES[npc.dialogueId];
      if (fn) {
        const result = fn(this.state);
        if (result.sfx) this.sound.play(result.sfx);
        this.callbacks.onOpenDialogue(result);
      }
      return;
    }

    // 2. 調べられるオブジェクト
    const obj = map.interactables.find((o) => o.tx === tx && o.ty === ty);
    if (obj) {
      const result = obj.onInteract(this.state);
      if (result.sfx) this.sound.play(result.sfx);
      this.callbacks.onOpenDialogue(result);
      return;
    }

    // Enter専用ワープもここで判定するため、扉タイルは衝突ありでも通行イベントを起動できる。
    const warp = map.warps.find((w) => w.tx === tx && w.ty === ty);
    if (warp) {
      if (!warp.canWarp || warp.canWarp(this.state)) {
        this.performWarp(warp);
      } else {
        this.sound.play('alert');
        this.callbacks.onOpenDialogue({
          lines: [
            {
              speaker: 'システム',
              text: warp.blockedMessage ?? '今は先へ進めないようだ。',
            },
          ],
        });
      }
    }
  }
}
