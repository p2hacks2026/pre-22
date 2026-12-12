/**
 * タイルマップとキャラクター、操作対象の目印をCanvasへ描画するエンジン。
 * プレイヤー追従カメラと画面前面の落下・着地エフェクトもここで合成する。
 */
import { CHARACTER_PALETTES, TILE_COLORS } from '../data/sprites';
import type {
  Direction,
  GameState,
  MapDefinition,
  PlayerPosition,
  TileKind,
} from '../types/game';

export const TILE_SIZE = 48;

export interface HighlightTarget {
  tx: number;
  ty: number;
  label: string;
}

/**
 * HTML5 Canvas を用いたフルスクリーンRPGレンダラー。
 * タイル・オブジェクト・キャラクター・[Enter]プロンプトを描画します。
 */
export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private fishFall: { startedAt: number; onComplete: () => void } | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('2D Canvas context could not be initialized.');
    }
    this.ctx = context;
  }

  public resize(width: number, height: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  public startFishFall(onComplete: () => void): void {
    this.fishFall = { startedAt: performance.now(), onComplete };
  }

  public render(
    map: MapDefinition,
    playerPos: PlayerPosition,
    state: GameState,
    timeMs: number,
    isMoving: boolean,
    target: HighlightTarget | null
  ): void {
    const ctx = this.ctx;
    const viewW = this.canvas.clientWidth;
    const viewH = this.canvas.clientHeight;

    ctx.fillStyle = TILE_COLORS.void;
    ctx.fillRect(0, 0, viewW, viewH);

    // プレイヤー中心のカメラオフセット
    // マップが画面より小さい場合は中央寄せし、大きい場合はマップ端で表示範囲を制限する。
    const mapPixelW = (map.layout[0]?.length ?? 1) * TILE_SIZE;
    const mapPixelH = map.layout.length * TILE_SIZE;

    let camX = playerPos.x + TILE_SIZE / 2 - viewW / 2;
    let camY = playerPos.y + TILE_SIZE / 2 - viewH / 2;

    if (mapPixelW <= viewW) {
      camX = -(viewW - mapPixelW) / 2;
    } else {
      camX = Math.max(-48, Math.min(camX, mapPixelW - viewW + 48));
    }

    if (mapPixelH <= viewH) {
      camY = -(viewH - mapPixelH) / 2;
    } else {
      camY = Math.max(-48, Math.min(camY, mapPixelH - viewH + 48));
    }

    const fishFallElapsed = this.fishFall
      ? timeMs - this.fishFall.startedAt
      : null;
    const shake =
      fishFallElapsed !== null
        ? this.getFishFallShake(fishFallElapsed)
        : { x: 0, y: 0 };

    ctx.save();
    ctx.translate(
      -Math.round(camX) + shake.x,
      -Math.round(camY) + shake.y
    );

    // 1. タイルマップ描画
    // 続けてNPC→プレイヤー→調査対象を重ね、奥行きと操作対象を見分けやすくする。
    for (let ty = 0; ty < map.layout.length; ty++) {
      const row = map.layout[ty];
      for (let tx = 0; tx < row.length; tx++) {
        const ch = row[tx];
        const entry = map.legend[ch];
        if (!entry) continue;
        this.drawTile(entry.kind, tx, ty, state, timeMs);
      }
    }

    // 2. NPC描画
    for (const npc of map.npcs) {
      if (npc.visibleWhen && !npc.visibleWhen(state)) continue;
      const px = npc.tx * TILE_SIZE;
      const py = npc.ty * TILE_SIZE;
      this.drawCharacter(px, py, npc.dir, npc.spriteId, false, timeMs);
    }

    // 3. プレイヤー描画
    this.drawCharacter(
      playerPos.x,
      playerPos.y,
      playerPos.dir,
      'player',
      isMoving,
      timeMs
    );

    // 4. 調べられるオブジェクトのハイライト & [Enter] インジケーター
    if (target) {
      const tx = target.tx * TILE_SIZE;
      const ty = target.ty * TILE_SIZE;
      const pulse = 0.55 + 0.35 * Math.sin(timeMs / 180);
      ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(tx + 2, ty + 2, TILE_SIZE - 4, TILE_SIZE - 4);

      const badgeText = `[Enter] ${target.label}`;
      ctx.font = '600 12px "x12y16pxMaruMonica", "Noto Sans JP", sans-serif';
      const textWidth = ctx.measureText(badgeText).width;
      const boxW = textWidth + 16;
      const boxH = 22;
      const bx = tx + TILE_SIZE / 2 - boxW / 2;
      const by = ty - 26 + Math.sin(timeMs / 250) * 2;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 6);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, tx + TILE_SIZE / 2, by + boxH / 2);
    }

    ctx.restore();

    this.renderFishFall(viewW, viewH, timeMs);
  }

  private getFishFallShake(elapsed: number): { x: number; y: number } {
    const impactElapsed = elapsed - 1200;
    if (impactElapsed < 0 || impactElapsed > 240) return { x: 0, y: 0 };

    const strength = (1 - impactElapsed / 240) * 5;
    return {
      x: Math.sin(impactElapsed / 13) * strength,
      y: Math.cos(impactElapsed / 11) * strength * 0.55,
    };
  }

  private renderFishFall(viewW: number, viewH: number, timeMs: number): void {
    // マップ描画後の画面座標で巨大な魚・着地影・衝撃波を重ね、終了時に完了通知を返す。
    const animation = this.fishFall;
    if (!animation) return;

    const elapsed = timeMs - animation.startedAt;
    const fallDuration = 1200;
    const impactDuration = 650;
    if (elapsed >= fallDuration + impactDuration) {
      this.fishFall = null;
      animation.onComplete();
      return;
    }

    const ctx = this.ctx;
    const impactElapsed = elapsed - fallDuration;
    const landingY = viewH * 0.76;
    const fishWidth = 192;
    const fishHeight = 96;
    const centerX = viewW / 2;
    const progress = Math.max(0, Math.min(1, elapsed / fallDuration));
    const fallEase = progress * progress;
    const centerY = -fishHeight + (landingY + fishHeight / 2) * fallEase;

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(15, 23, 42, ${0.08 + progress * 0.22})`;
    ctx.beginPath();
    ctx.ellipse(
      centerX,
      landingY + 10,
      18 + progress * 80,
      6 + progress * 15,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    if (elapsed <= fallDuration + 360) {
      const fade = Math.max(0, 1 - Math.max(0, impactElapsed - 140) / 220);
      const wobble = Math.sin(elapsed / 105) * (1 - progress) * 0.045;
      this.drawGiantFish(
        centerX,
        Math.min(centerY, landingY - fishHeight / 2),
        fishWidth,
        fishHeight,
        wobble,
        fade
      );
    }

    if (impactElapsed >= 0) {
      this.drawFishImpact(ctx, centerX, landingY, impactElapsed);
    }
    ctx.restore();
  }

  private drawGiantFish(
    centerX: number,
    centerY: number,
    width: number,
    height: number,
    rotation: number,
    alpha: number
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(centerX), Math.round(centerY));
    ctx.rotate(rotation);
    ctx.scale(width / 192, height / 96);

    ctx.fillStyle = '#245b78';
    ctx.beginPath();
    ctx.moveTo(-60, 0);
    ctx.lineTo(-94, -31);
    ctx.lineTo(-79, 0);
    ctx.lineTo(-94, 31);
    ctx.lineTo(-58, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#76c5dc';
    ctx.beginPath();
    ctx.moveTo(-67, 0);
    ctx.lineTo(-89, -23);
    ctx.lineTo(-80, -1);
    ctx.lineTo(-88, 23);
    ctx.lineTo(-62, 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#397f9f';
    ctx.beginPath();
    ctx.moveTo(-77, 0);
    ctx.bezierCurveTo(-59, -35, 18, -44, 66, -22);
    ctx.lineTo(91, -7);
    ctx.lineTo(96, 0);
    ctx.lineTo(91, 7);
    ctx.lineTo(66, 22);
    ctx.bezierCurveTo(18, 44, -59, 35, -77, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#b7e6ed';
    ctx.beginPath();
    ctx.moveTo(-67, -4);
    ctx.bezierCurveTo(-47, -31, 20, -35, 65, -17);
    ctx.lineTo(84, -6);
    ctx.bezierCurveTo(42, -13, -24, -12, -67, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2c6785';
    ctx.beginPath();
    ctx.moveTo(-54, 17);
    ctx.bezierCurveTo(-12, 31, 36, 27, 68, 13);
    ctx.lineTo(83, 6);
    ctx.bezierCurveTo(52, 33, -16, 40, -54, 17);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#245b78';
    ctx.beginPath();
    ctx.moveTo(-16, -30);
    ctx.lineTo(4, -48);
    ctx.lineTo(15, -28);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, 21);
    ctx.lineTo(34, 43);
    ctx.lineTo(47, 19);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#74c5d8';
    ctx.beginPath();
    ctx.moveTo(13, 20);
    ctx.lineTo(31, 36);
    ctx.lineTo(39, 19);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#245b78';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(54, -20);
    ctx.quadraticCurveTo(44, 0, 54, 20);
    ctx.stroke();
    ctx.fillStyle = '#eafcff';
    ctx.fillRect(68, -16, 17, 5);
    ctx.fillRect(77, -9, 10, 4);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(72, -3, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#102a43';
    ctx.fillRect(73, -5, 3, 5);
    ctx.strokeStyle = '#173f57';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(82, 9);
    ctx.lineTo(94, 5);
    ctx.stroke();

    ctx.restore();
  }

  private drawFishImpact(
    ctx: CanvasRenderingContext2D,
    centerX: number,
    groundY: number,
    elapsed: number
  ): void {
    const progress = Math.min(1, elapsed / 560);
    const ringWidth = 24 + progress * 112;
    ctx.strokeStyle = `rgba(191, 235, 244, ${1 - progress})`;
    ctx.lineWidth = 4 - progress * 2;
    ctx.beginPath();
    ctx.ellipse(centerX, groundY + 4, ringWidth, 8 + progress * 13, 0, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const step = Math.floor(i / 2);
      const travel = 12 + progress * (34 + step * 6);
      const x = centerX + side * travel;
      const y = groundY - Math.max(0, 1 - progress * 1.5) * (10 + step * 4);
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.fillStyle = i % 3 === 0 ? '#8dd8e8' : '#c9b18a';
      ctx.fillRect(Math.round(x), Math.round(y), 5 + (i % 3), 4 + (i % 2) * 2);
    }
    ctx.globalAlpha = 1;
  }

  private drawTile(
    kind: TileKind,
    tx: number,
    ty: number,
    state: GameState,
    timeMs: number
  ): void {
    const ctx = this.ctx;
    const x = tx * TILE_SIZE;
    const y = ty * TILE_SIZE;
    const checker = (tx + ty) % 2 === 0;

    // マップ固有の家具は共通タイル種別から描き分ける（町の自販機、店内の商品棚・レジ）。
    if (state.currentMapId === 'town' && kind === 'table') {
      this.drawVendingMachine(x, y);
      return;
    }

    if (state.currentMapId === 'convenience_store') {
      if (kind === 'bookshelf') {
        this.drawProductGondola(x, y);
        return;
      }
      if (kind === 'desk') {
        this.drawCashRegister(x, y);
        return;
      }
    }

    switch (kind) {
      case 'floor_wood': {
        if (state.currentMapId === 'office') {
          ctx.fillStyle = checker ? '#F1F5F9' : '#CBD5E1';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
          ctx.fillRect(x, y + TILE_SIZE - 1, TILE_SIZE, 1);
          break;
        }
        ctx.fillStyle = checker
          ? TILE_COLORS.floor_wood_a
          : TILE_COLORS.floor_wood_b;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(x, y + TILE_SIZE - 2, TILE_SIZE, 2);
        break;
      }
      case 'floor_rug': {
        ctx.fillStyle = TILE_COLORS.floor_rug;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = TILE_COLORS.floor_rug_border;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6);
        break;
      }
      case 'wall_room': {
        if (state.currentMapId === 'office') {
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE * 0.65);
          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(x, y + TILE_SIZE * 0.65, TILE_SIZE, TILE_SIZE * 0.35);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(x, y + TILE_SIZE * 0.65, TILE_SIZE, 2);
          break;
        }
        ctx.fillStyle = TILE_COLORS.wall_room_top;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE * 0.65);
        ctx.fillStyle = TILE_COLORS.wall_room_front;
        ctx.fillRect(x, y + TILE_SIZE * 0.65, TILE_SIZE, TILE_SIZE * 0.35);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x, y + TILE_SIZE * 0.65, TILE_SIZE, 2);
        break;
      }
      case 'door_room': {
        const unlocked =
          state.currentMapId === 'room' ? !state.door.roomLocked : true;
        ctx.fillStyle = unlocked ? '#14532d' : '#451a03';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = unlocked ? '#22c55e' : '#92400e';
        ctx.fillRect(x + 6, y + 4, TILE_SIZE - 12, TILE_SIZE - 4);
        // ロック状態LED
        ctx.fillStyle = unlocked ? '#4ade80' : '#ef4444';
        ctx.fillRect(x + TILE_SIZE - 14, y + 20, 6, 6);
        break;
      }
      case 'bed': {
        ctx.fillStyle = TILE_COLORS.floor_wood_a;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        ctx.fillStyle = ty === 1 ? '#e2e8f0' : '#3b82f6';
        ctx.fillRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
        break;
      }
      case 'bookshelf': {
        ctx.fillStyle =
          state.currentMapId === 'office' ? '#CBD5E1' : TILE_COLORS.floor_wood_a;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle =
          state.currentMapId === 'office' ? '#E2E8F0' : '#5c3a21';
        ctx.fillRect(x + 3, y + 2, TILE_SIZE - 6, TILE_SIZE - 4);
        const bookColors = ['#ef4444', '#38bdf8', '#facc15', '#4ade80'];
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = bookColors[(i + tx) % bookColors.length];
          ctx.fillRect(x + 7 + i * 9, y + 8, 7, 13);
          ctx.fillStyle = bookColors[(i + tx + 2) % bookColors.length];
          ctx.fillRect(x + 7 + i * 9, y + 26, 7, 13);
        }
        break;
      }
      case 'desk': {
        if (state.currentMapId === 'office') {
          this.drawOfficeDesk(x, y, timeMs);
          break;
        }
        ctx.fillStyle = TILE_COLORS.floor_wood_b;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#785233';
        ctx.fillRect(x + 2, y + 6, TILE_SIZE - 4, TILE_SIZE - 10);
        // 未取得時は机(tx === 9 or 10)の上にノートPCを光らせて表示
        if (!state.hasPC && tx === 9) {
          const glow = 0.7 + 0.3 * Math.sin(timeMs / 200);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(x + 12, y + 12, 24, 18);
          ctx.fillStyle = `rgba(56, 189, 248, ${glow})`;
          ctx.fillRect(x + 14, y + 14, 20, 12);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(x + 10, y + 30, 28, 5);
        }
        break;
      }
      case 'grass': {
        ctx.fillStyle = checker ? TILE_COLORS.grass_a : TILE_COLORS.grass_b;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        break;
      }
      case 'path': {
        ctx.fillStyle = checker ? TILE_COLORS.path_a : TILE_COLORS.path_b;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        break;
      }
      case 'flower': {
        ctx.fillStyle = TILE_COLORS.grass_a;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x + 10, y + 12, 6, 6);
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(x + 28, y + 26, 6, 6);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x + 16, y + 32, 5, 5);
        break;
      }
      case 'water': {
        const wave = Math.sin(timeMs / 350 + tx + ty) > 0;
        ctx.fillStyle = wave ? TILE_COLORS.water_a : TILE_COLORS.water_b;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x + 8, y + 14, 16, 3);
        ctx.fillRect(x + 20, y + 30, 14, 3);
        break;
      }
      case 'sand': {
        ctx.fillStyle = checker ? TILE_COLORS.sand_a : TILE_COLORS.sand_b;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(x + 9, y + 12, 3, 3);
        ctx.fillRect(x + 33, y + 31, 2, 2);
        break;
      }
      case 'residential_gate': {
        ctx.fillStyle = TILE_COLORS.residential_gate;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(x + 5, y + 5, TILE_SIZE - 10, TILE_SIZE - 10);
        ctx.fillStyle = '#4a2c18';
        ctx.fillRect(x + 10, y + 10, TILE_SIZE - 20, TILE_SIZE - 20);
        break;
      }
      case 'beach_gate': {
        ctx.fillStyle = TILE_COLORS.beach_gate;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(x + 5, y + 5, TILE_SIZE - 10, 5);
        ctx.fillRect(x + 5, y + TILE_SIZE - 10, TILE_SIZE - 10, 5);
        ctx.fillStyle = '#134e4a';
        ctx.fillRect(x + 14, y + 10, TILE_SIZE - 28, TILE_SIZE - 20);
        break;
      }
      case 'jewelry_gate': {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        ctx.fillStyle = '#451a03';
        ctx.fillRect(x + 9, y + 9, TILE_SIZE - 18, TILE_SIZE - 18);
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(x + TILE_SIZE - 16, y + 22, 4, 4);
        break;
      }
      case 'jewelry_wall': {
        ctx.fillStyle = TILE_COLORS.jewelry_wall;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = TILE_COLORS.jewelry_wall_front;
        ctx.fillRect(x, y + 29, TILE_SIZE, 19);
        ctx.fillStyle = TILE_COLORS.jewelry_wall_trim;
        ctx.fillRect(x + 2, y + 5, TILE_SIZE - 4, 2);
        ctx.fillRect(x + 2, y + 29, TILE_SIZE - 4, 2);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        break;
      }
      case 'jewelry_showcase': {
        ctx.fillStyle = TILE_COLORS.floor_wood_b;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#292524';
        ctx.fillRect(x + 4, y + 7, TILE_SIZE - 8, TILE_SIZE - 12);
        ctx.fillStyle = '#47322B';
        ctx.fillRect(x + 6, y + 25, TILE_SIZE - 12, 15);
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(x + 7, y + 8, TILE_SIZE - 14, 17);

        const gemColors = ['#E11D48', '#2563EB', '#10B981', '#FBBF24'];
        for (let index = 0; index < gemColors.length; index++) {
          const gemX = x + 12 + index * 8;
          const gemY = y + 15 + (index % 2);
          ctx.fillStyle = gemColors[index];
          ctx.beginPath();
          ctx.moveTo(gemX, gemY - 4);
          ctx.lineTo(gemX + 4, gemY);
          ctx.lineTo(gemX, gemY + 4);
          ctx.lineTo(gemX - 4, gemY);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(gemX - 2, gemY - 2, 2, 2);
        }

        ctx.fillStyle = 'rgba(147, 197, 253, 0.24)';
        ctx.fillRect(x + 6, y + 6, TILE_SIZE - 12, 19);
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 9);
        ctx.lineTo(x + 18, y + 9);
        ctx.moveTo(x + 34, y + 8);
        ctx.lineTo(x + 39, y + 8);
        ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 8, y + 41, TILE_SIZE - 16, 3);
        break;
      }
      case 'shoreline': {
        ctx.fillStyle = TILE_COLORS.sand_a;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = TILE_COLORS.shoreline;
        ctx.fillRect(x, y + 4, TILE_SIZE, 5);
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillRect(x + 7, y + 2, 13, 2);
        ctx.fillRect(x + 29, y + 8, 11, 2);
        break;
      }
      case 'tree': {
        ctx.fillStyle = TILE_COLORS.grass_b;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(x + 18, y + 28, 12, 16);
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.arc(x + 24, y + 20, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.arc(x + 22, y + 16, 13, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'wall_stone': {
        ctx.fillStyle = TILE_COLORS.wall_stone_top;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE * 0.65);
        ctx.fillStyle = TILE_COLORS.wall_stone_front;
        ctx.fillRect(x, y + TILE_SIZE * 0.65, TILE_SIZE, TILE_SIZE * 0.35);
        ctx.strokeStyle = 'rgba(15,23,42,0.35)';
        ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
        break;
      }
      case 'gate_north': {
        ctx.fillStyle = '#064e3b';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
        ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        break;
      }
      case 'control_door': {
        ctx.fillStyle = checker
          ? TILE_COLORS.control_floor_a
          : TILE_COLORS.control_floor_b;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x + 4, y + 2, TILE_SIZE - 8, TILE_SIZE - 2);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 7, y + 5, TILE_SIZE - 14, TILE_SIZE - 5);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(x + 12, y + 10, TILE_SIZE - 24, TILE_SIZE - 10);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x + TILE_SIZE / 2 - 2, y + 27, 4, 4);
        break;
      }
      case 'management_terminal': {
        ctx.fillStyle = checker
          ? TILE_COLORS.control_floor_a
          : TILE_COLORS.control_floor_b;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 7, y + 5, 34, 25);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 10, y + 8, 28, 19);
        ctx.fillStyle = '#082f49';
        ctx.fillRect(x + 13, y + 11, 18, 2);
        ctx.fillRect(x + 13, y + 16, 22, 2);
        ctx.fillRect(x + 13, y + 21, 14, 2);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 21, y + 30, 6, 8);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x + 14, y + 38, 20, 4);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(x + 35, y + 9, 2, 2);
        break;
      }
      case 'server_rack': {
        // サーバーラックは筐体・棚・状態ランプを重ね、ランプだけを時間で点滅させる。
        ctx.fillStyle = checker
          ? TILE_COLORS.control_floor_a
          : TILE_COLORS.control_floor_b;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x + 3, y + 2, TILE_SIZE - 6, TILE_SIZE - 4);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 4, y + 3, TILE_SIZE - 8, TILE_SIZE - 6);
        ctx.fillStyle = '#334155';
        ctx.fillRect(x + 8, y + 5, TILE_SIZE - 16, TILE_SIZE - 10);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 11, y + 9, TILE_SIZE - 22, TILE_SIZE - 18);
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + 12, y + 10, TILE_SIZE - 24, 2);
        ctx.fillRect(x + 12, y + 21, TILE_SIZE - 24, 2);
        ctx.fillRect(x + 12, y + 32, TILE_SIZE - 24, 2);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 15, y + 14, 11, 2);
        ctx.fillRect(x + 15, y + 25, 11, 2);
        ctx.fillRect(x + 15, y + 36, 11, 2);
        ctx.fillStyle =
          Math.sin(timeMs / 260 + tx * 1.7 + ty) > 0
            ? '#4ade80'
            : '#22d3ee';
        ctx.fillRect(x + 30, y + 14, 3, 3);
        ctx.fillRect(x + 30, y + 25, 3, 3);
        ctx.fillRect(x + 30, y + 36, 3, 3);
        break;
      }
      case 'control_floor': {
        ctx.fillStyle = checker
          ? TILE_COLORS.control_floor_a
          : TILE_COLORS.control_floor_b;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        break;
      }
      case 'table': {
        if (state.currentMapId === 'office') {
          this.drawOfficeDesk(x, y, timeMs);
          break;
        }
        ctx.fillStyle = TILE_COLORS.floor_wood_a;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#4b2e1b';
        ctx.fillRect(x + 8, y + 9, 32, 32);
        ctx.fillStyle = '#b77945';
        ctx.fillRect(x + 5, y + 5, 38, 28);
        ctx.fillStyle = '#d6a36d';
        ctx.fillRect(x + 8, y + 8, 32, 3);
        break;
      }
      case 'potted_plant': {
        ctx.fillStyle =
          state.currentMapId === 'office' ? '#F1F5F9' : TILE_COLORS.floor_wood_a;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(x + 13, y + 29, 22, 12);
        ctx.fillStyle = '#c2410c';
        ctx.fillRect(x + 11, y + 27, 26, 4);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(x + 24, y + 18, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(x + 13, y + 15, 8, 8);
        ctx.fillRect(x + 27, y + 9, 8, 8);
        break;
      }
      case 'birthday_cake': {
        // テーブル面の上に台・ケーキ・クリーム・3本のろうそくを順に重ねて描く。
        ctx.fillStyle = TILE_COLORS.floor_wood_a;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#4b2e1b';
        ctx.fillRect(x + 8, y + 9, 32, 32);
        ctx.fillStyle = '#b77945';
        ctx.fillRect(x + 5, y + 5, 38, 28);
        ctx.fillStyle = '#d6a36d';
        ctx.fillRect(x + 8, y + 8, 32, 3);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(x + 12, y + 27, 24, 5);
        ctx.fillStyle = '#f9a8d4';
        ctx.fillRect(x + 13, y + 16, 22, 12);
        ctx.fillStyle = '#fff1f2';
        ctx.fillRect(x + 11, y + 13, 26, 5);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x + 16, y + 6, 3, 8);
        ctx.fillRect(x + 23, y + 4, 3, 10);
        ctx.fillRect(x + 30, y + 6, 3, 8);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(x + 16, y + 4, 3, 3);
        ctx.fillRect(x + 23, y + 2, 3, 3);
        ctx.fillRect(x + 30, y + 4, 3, 3);
        break;
      }
      case 'house_front': {
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(x, y + 4, TILE_SIZE, 9);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x + 3, y + 13, TILE_SIZE - 6, 5);
        ctx.fillStyle = '#d6b98c';
        ctx.fillRect(x + 3, y + 20, TILE_SIZE - 6, 26);
        ctx.strokeStyle = '#92400e';
        ctx.strokeRect(x + 3, y + 20, TILE_SIZE - 6, 26);
        break;
      }
      case 'house_door': {
        ctx.fillStyle = TILE_COLORS.path_a;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(x + 3, y, TILE_SIZE - 6, TILE_SIZE);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x + 9, y + 6, TILE_SIZE - 18, TILE_SIZE - 6);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(x + 13, y + 10, TILE_SIZE - 26, TILE_SIZE - 10);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x + 31, y + 27, 4, 4);
        break;
      }
      default: {
        ctx.fillStyle = '#111827';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      }
    }
  }

  private drawVendingMachine(x: number, y: number): void {
    // 自販機本体・商品窓・飲料・取出口をタイル内に重ねて描く。
    const ctx = this.ctx;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x + 5, y + 4, 38, 42);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 8, y + 6, 32, 34);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 11, y + 9, 26, 19);

    const drinks = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8'];
    for (let index = 0; index < drinks.length; index++) {
      const drinkX = x + 13 + (index % 2) * 11;
      const drinkY = y + 11 + Math.floor(index / 2) * 8;
      ctx.fillStyle = drinks[index];
      ctx.fillRect(drinkX, drinkY, 7, 6);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(drinkX + 2, drinkY + 1, 3, 2);
    }

    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 30, y + 10, 5, 15);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 12, y + 31, 13, 6);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 15, y + 33, 7, 2);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 8, y + 41, 32, 3);
  }

  private drawProductGondola(x: number, y: number): void {
    // ゴンドラの棚板ごとに色の異なる商品を並べ、店内の商品棚として描く。
    const ctx = this.ctx;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 5, y + 5, 38, 37);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 7, y + 7, 34, 3);
    ctx.fillRect(x + 7, y + 18, 34, 3);
    ctx.fillRect(x + 7, y + 29, 34, 3);
    ctx.fillRect(x + 7, y + 39, 34, 3);

    const productColors = [
      '#f97316',
      '#22c55e',
      '#3b82f6',
      '#e11d48',
      '#facc15',
      '#a855f7',
    ];
    for (let row = 0; row < 3; row++) {
      for (let column = 0; column < 5; column++) {
        const productX = x + 9 + column * 6;
        const productY = y + 11 + row * 11;
        ctx.fillStyle = productColors[(row * 2 + column) % productColors.length];
        ctx.fillRect(productX, productY, 5, 6);
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(productX + 1, productY + 1, 2, 1);
      }
    }

    ctx.fillStyle = '#64748b';
    ctx.fillRect(x + 8, y + 42, 4, 4);
    ctx.fillRect(x + 36, y + 42, 4, 4);
  }

  private drawCashRegister(x: number, y: number): void {
    // レジ台・表示画面・キー部分を描き、店内の会計場所を表す。
    const ctx = this.ctx;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + 4, y + 23, 40, 20);
    ctx.fillStyle = '#d6a36d';
    ctx.fillRect(x + 4, y + 20, 40, 5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 22, y + 7, 17, 13);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x + 24, y + 9, 13, 8);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 8, y + 28, 22, 8);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 10, y + 30, 18, 4);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 33, y + 25, 8, 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(x + 35, y + 27, 4, 2);
  }

  private drawOfficeDesk(x: number, y: number, timeMs: number): void {
    // オフィスの机上にPCを描き、画面の明滅で起動中の状態を表現する。
    const ctx = this.ctx;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(x + 3, y + 5, TILE_SIZE - 6, 28);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(x + 3, y + 30, TILE_SIZE - 6, 4);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(x + 7, y + 34, 4, 10);
    ctx.fillRect(x + 37, y + 34, 4, 10);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 12, y + 8, 24, 15);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(x + 14, y + 10, 20, 11);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(x + 16, y + 12, 16, 2);
    ctx.fillStyle = `rgba(125, 211, 252, ${0.72 + 0.12 * Math.sin(timeMs / 300)})`;
    ctx.fillRect(x + 16, y + 16, 12, 2);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(x + 22, y + 23, 4, 3);
    ctx.fillRect(x + 17, y + 26, 14, 2);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 13, y + 28, 22, 3);
  }

  private drawCharacter(
    x: number,
    y: number,
    dir: Direction,
    paletteId: string,
    isMoving: boolean,
    timeMs: number
  ): void {
    const ctx = this.ctx;
    const p = CHARACTER_PALETTES[paletteId] ?? CHARACTER_PALETTES.player;
    const bob = isMoving ? Math.round(Math.sin(timeMs / 75) * 2.5) : 0;

    // 足元の影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x + TILE_SIZE / 2, y + TILE_SIZE - 6, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const cx = x + 12;
    const cy = y + 6 + bob;

    const partyGirl = paletteId === 'party_girl';

    // 脚
    ctx.fillStyle = p.pants;
    const stepOffset = isMoving ? Math.sin(timeMs / 80) * 3 : 0;
    ctx.fillRect(cx + 4, cy + 28 + stepOffset * 0.4, 7, 10);
    ctx.fillRect(cx + 13, cy + 28 - stepOffset * 0.4, 7, 10);

    // 胴体（パーカー/服）
    ctx.fillStyle = p.shirt;
    ctx.fillRect(cx + 2, cy + 16, 20, 14);
    if (paletteId === 'confession_woman') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(cx + 3, cy + 17, 6, 12);
      ctx.fillRect(cx + 15, cy + 17, 6, 12);
      ctx.fillRect(cx + 9, cy + 17, 6, 4);
      ctx.fillStyle = '#b59a43';
      ctx.fillRect(cx + 7, cy + 25, 10, 1);
      ctx.fillRect(cx + 10, cy + 22, 1, 7);
      ctx.fillRect(cx + 13, cy + 22, 1, 7);
    } else if (paletteId === 'confession_man') {
      ctx.fillStyle = '#B8B0AE';
      ctx.fillRect(cx + 2, cy + 22, 5, 6);
      ctx.fillRect(cx + 17, cy + 22, 5, 6);
      ctx.fillStyle = '#DDD7D5';
      ctx.fillRect(cx + 2, cy + 21, 4, 5);
      ctx.fillRect(cx + 18, cy + 21, 4, 5);
      ctx.fillStyle = '#EDE8E6';
      ctx.beginPath();
      ctx.moveTo(cx + 9, cy + 16);
      ctx.lineTo(cx + 12, cy + 19);
      ctx.lineTo(cx + 10, cy + 22);
      ctx.lineTo(cx + 7, cy + 18);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 15, cy + 16);
      ctx.lineTo(cx + 12, cy + 19);
      ctx.lineTo(cx + 14, cy + 22);
      ctx.lineTo(cx + 17, cy + 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#28452D';
      ctx.fillRect(cx + 3, cy + 17, 7, 11);
      ctx.fillRect(cx + 14, cy + 17, 7, 11);
      ctx.fillStyle = '#3B6342';
      ctx.fillRect(cx + 4, cy + 16, 5, 11);
      ctx.fillRect(cx + 15, cy + 16, 5, 11);
      ctx.strokeStyle = '#9A9B3B';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + 10, cy + 19);
      ctx.lineTo(cx + 14, cy + 21);
      ctx.lineTo(cx + 10, cy + 23);
      ctx.lineTo(cx + 14, cy + 25);
      ctx.stroke();
      ctx.fillStyle = '#47322B';
      ctx.fillRect(cx + 3, cy + 28, 18, 3);
      ctx.fillStyle = '#A3A3A8';
      ctx.fillRect(cx + 10, cy + 27, 4, 5);
      ctx.strokeStyle = '#d4d4d8';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 10, cy + 27, 4, 5);
    } else {
      if (paletteId === 'player') {
        ctx.fillStyle = '#cbd0df';
        ctx.fillRect(cx + 7, cy + 16, 10, 12);
      }
      if (paletteId === 'jewelry_guard') {
        ctx.fillStyle = p.accent;
        ctx.fillRect(cx + 10, cy + 17, 4, 11);
        if (p.accessory) {
          ctx.strokeStyle = p.accessory;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx + 4, cy + 17);
          ctx.lineTo(cx + 17, cy + 29);
          ctx.stroke();
        }
      } else if (paletteId !== 'jewelry_thief' && paletteId !== 'jewelry_customer') {
        ctx.fillStyle = p.accent;
        ctx.fillRect(cx + 10, cy + 17, 4, 11);
      }
    }

    if (partyGirl) {
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(cx + 2, cy + 24);
      ctx.lineTo(cx + 22, cy + 24);
      ctx.lineTo(cx + 25, cy + 33);
      ctx.lineTo(cx - 1, cy + 33);
      ctx.closePath();
      ctx.fill();
    } else if (paletteId === 'confession_woman') {
      ctx.fillStyle = p.pants;
      ctx.beginPath();
      ctx.moveTo(cx + 2, cy + 27);
      ctx.lineTo(cx + 22, cy + 27);
      ctx.lineTo(cx + 25, cy + 39);
      ctx.lineTo(cx - 1, cy + 39);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b59a43';
      ctx.fillRect(cx + 1, cy + 28, 22, 1);
    } else if (paletteId === 'party_friend') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(cx + 5, cy + 16, 14, 4);
      ctx.fillRect(cx + 16, cy + 18, 4, 8);
    } else if (paletteId === 'party_guest') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(cx + 3, cy + 17, 5, 11);
      ctx.fillRect(cx + 16, cy + 17, 5, 11);
      ctx.fillRect(cx + 10, cy + 17, 4, 4);
    } else if (paletteId === 'resident_1') {
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(cx + 10, cy + 17);
      ctx.lineTo(cx + 14, cy + 17);
      ctx.lineTo(cx + 15, cy + 27);
      ctx.lineTo(cx + 12, cy + 25);
      ctx.lineTo(cx + 9, cy + 27);
      ctx.closePath();
      ctx.fill();
    } else if (paletteId === 'resident_2') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(cx + 3, cy + 25, 18, 4);
    } else if (paletteId === 'resident_3') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(cx + 8, cy + 17, 8, 3);
    } else if (paletteId === 'jewelry_guard') {
      ctx.fillStyle = p.detail ?? p.accent;
      ctx.fillRect(cx + 3, cy + 17, 5, 5);
    } else if (paletteId === 'jewelry_thief') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(cx + 3, cy + 16, 5, 12);
      ctx.fillRect(cx + 16, cy + 16, 5, 12);
    }

    // 頭部
    ctx.fillStyle = p.skin;
    ctx.fillRect(cx + 4, cy + 2, 16, 14);
    if (paletteId === 'confession_man') {
      ctx.fillStyle = '#C99A7E';
      ctx.fillRect(cx + 4, cy + 13, 16, 3);
    }

    // 髪
    ctx.fillStyle = p.hair;
    ctx.fillRect(cx + 3, cy, 18, 6);
    if (dir === 'up') {
      ctx.fillRect(cx + 3, cy + 4, 18, 11);
    } else if (dir === 'left') {
      ctx.fillRect(cx + 14, cy + 4, 7, 9);
    } else if (dir === 'right') {
      ctx.fillRect(cx + 3, cy + 4, 7, 9);
    }

    if (partyGirl) {
      ctx.fillRect(cx + 1, cy + 5, 4, 18);
      ctx.fillRect(cx + 19, cy + 5, 4, 18);
      ctx.fillRect(cx + 1, cy + 18, 6, 5);
      ctx.fillRect(cx + 17, cy + 18, 6, 5);
      ctx.fillStyle = p.accent;
      ctx.fillRect(cx + 18, cy - 1, 5, 3);
      ctx.fillRect(cx + 20, cy - 3, 3, 7);
    } else if (paletteId === 'party_friend') {
      ctx.fillRect(cx + 3, cy - 2, 8, 3);
      ctx.fillRect(cx + 3, cy + 4, 4, 8);
    } else if (paletteId === 'party_guest') {
      ctx.fillRect(cx + 7, cy - 3, 10, 4);
      ctx.fillRect(cx + 4, cy + 4, 4, 7);
    } else if (paletteId === 'senior') {
      ctx.fillRect(cx + 3, cy + 3, 4, 7);
      ctx.fillRect(cx + 17, cy + 3, 4, 7);
      ctx.fillRect(cx + 3, cy - 2, 18, 3);
    } else if (paletteId === 'confession_woman') {
      ctx.fillRect(cx + 1, cy + 4, 5, 21);
      ctx.fillRect(cx + 18, cy + 4, 5, 21);
      ctx.fillRect(cx + 1, cy + 21, 6, 5);
      ctx.fillRect(cx + 17, cy + 21, 6, 5);
      ctx.fillStyle = '#315f91';
      ctx.fillRect(cx + 2, cy + 22, 3, 2);
      ctx.fillRect(cx + 19, cy + 22, 3, 2);
    } else if (paletteId === 'confession_man') {
      ctx.fillRect(cx + 2, cy - 1, 5, 4);
      ctx.fillRect(cx + 8, cy - 2, 6, 4);
      ctx.fillRect(cx + 15, cy - 1, 6, 4);
      ctx.fillRect(cx + 18, cy + 4, 4, 5);
      ctx.fillStyle = '#362822';
      ctx.fillRect(cx + 6, cy, 5, 2);
      ctx.fillRect(cx + 14, cy + 1, 4, 2);
    } else if (paletteId === 'jewelry_guard') {
      ctx.fillStyle = p.headwear ?? p.hair;
      ctx.fillRect(cx + 2, cy - 3, 20, 4);
      ctx.fillRect(cx + 6, cy - 6, 12, 4);
      ctx.fillStyle = p.detail ?? p.accent;
      ctx.fillRect(cx + 11, cy - 5, 3, 3);
    } else if (paletteId === 'jewelry_thief') {
      ctx.fillStyle = p.headwear ?? p.hair;
      ctx.fillRect(cx + 2, cy - 2, 20, 7);
      ctx.fillRect(cx + 2, cy + 4, 4, 11);
      ctx.fillRect(cx + 18, cy + 4, 4, 11);
      ctx.fillStyle = p.faceCover ?? p.headwear ?? p.hair;
      ctx.fillRect(cx + 5, cy + 7, 14, 7);
    } else if (paletteId === 'jewelry_customer') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(cx + 18, cy + 22, 5, 9);
      ctx.fillRect(cx + 17, cy + 21, 7, 2);
    }

    // 目・眼鏡（上向き以外）
    if (dir !== 'up') {
      ctx.fillStyle =
        paletteId === 'confession_man'
          ? '#2B7DE9'
          : p.eyes ?? '#0f172a';
      if (dir === 'down') {
        ctx.fillRect(cx + 7, cy + 8, 3, 3);
        ctx.fillRect(cx + 14, cy + 8, 3, 3);
        if (paletteId === 'player' || paletteId === 'senior') {
          ctx.strokeStyle = paletteId === 'senior' ? p.accent : '#94a3b8';
          ctx.lineWidth = 1;
          ctx.strokeRect(cx + 6, cy + 7, 5, 5);
          ctx.strokeRect(cx + 13, cy + 7, 5, 5);
          if (paletteId === 'senior') {
            ctx.beginPath();
            ctx.moveTo(cx + 11, cy + 9);
            ctx.lineTo(cx + 13, cy + 9);
            ctx.stroke();
          }
        }
      } else if (dir === 'left') {
        ctx.fillRect(cx + 6, cy + 8, 3, 3);
      } else {
        ctx.fillRect(cx + 15, cy + 8, 3, 3);
      }

      if (paletteId === 'party_guest') {
        ctx.strokeStyle = p.accent;
        ctx.lineWidth = 1;
        if (dir === 'down') {
          ctx.strokeRect(cx + 6, cy + 7, 6, 5);
          ctx.strokeRect(cx + 13, cy + 7, 6, 5);
          ctx.beginPath();
          ctx.moveTo(cx + 12, cy + 9);
          ctx.lineTo(cx + 13, cy + 9);
          ctx.stroke();
        } else {
          const eyeX = dir === 'left' ? cx + 5 : cx + 14;
          ctx.strokeRect(eyeX, cy + 7, 6, 5);
        }
      }
    }
  }
}
