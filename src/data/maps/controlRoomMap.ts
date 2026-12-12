/**
 * 世界管制室の舞台。サーバーラック、管理ログ端末、本棚、条件付きで現れる先輩NPCを配置する。
 * タイル記号：# 石壁、. 管制室の床、p 通路、B 本棚、R サーバーラック、C 管理端末、D 町への扉。
 */
import type { MapDefinition } from '../../types/game';
import { DIALOGUES } from '../dialogues';

/**
 * 世界管制室のタイル配置、登場人物、端末操作、出入口を定義する。
 * 画面下端の2マスが正面扉で、Enter操作によって町へ戻る。
 */
export const CONTROL_ROOM_MAP: MapDefinition = {
  id: 'control_room',
  name: '世界管制室',
  subtitle: 'SYSTEM DIAGNOSTICS // MANAGEMENT LOG',
  layout: [
    '##############',
    '#............#',
    '#..B.RRRR.B..#',
    '#....RRRR....#',
    '#............#',
    '#....C.......#',
    '#............#',
    '#............#',
    '#............#',
    '######DD######',
  ],
  legend: {
    '#': { kind: 'wall_stone', solid: true },
    '.': { kind: 'control_floor', solid: false },
    p: { kind: 'path', solid: false },
    B: { kind: 'bookshelf', solid: true },
    R: { kind: 'server_rack', solid: true },
    C: { kind: 'management_terminal', solid: true },
    D: { kind: 'control_door', solid: true },
  },
  npcs: [
    {
      id: 'control_room_senior',
      name: '先輩プログラマー',
      tx: 7,
      ty: 4,
      dir: 'down',
      spriteId: 'senior',
      dialogueId: 'control_room_senior',
      visibleWhen: (state) => state.controlRoom.seniorAvailable,
    },
  ],
  interactables: [
    {
      id: 'control_room_bookshelf',
      tx: 3,
      ty: 2,
      label: '本棚',
      onInteract: (state) => DIALOGUES.control_room_bookshelf(state),
    },
    {
      id: 'control_room_management_log',
      tx: 5,
      ty: 5,
      label: '管理ログ端末',
      // 端末の診断または、診断完了後の管理ログ閲覧を開始する。
      onInteract: (state) => DIALOGUES.control_room_log(state),
    },
  ],
  // 扉の前からEnterで調べる。町側は入口の1マス内側へ向けて出現させる。
  warps: [
    {
      id: 'control_room_exit_left',
      tx: 6,
      ty: 9,
      targetMapId: 'town',
      targetTx: 8,
      targetTy: 2,
      targetDir: 'down',
      requireEnter: true,
    },
    {
      id: 'control_room_exit_right',
      tx: 7,
      ty: 9,
      targetMapId: 'town',
      targetTx: 9,
      targetTy: 2,
      targetDir: 'down',
      requireEnter: true,
    },
  ],
};
