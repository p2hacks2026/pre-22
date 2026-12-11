import type { MapDefinition } from '../../types/game';
import { DIALOGUES } from '../dialogues';

export const CONTROL_ROOM_MAP: MapDefinition = {
  id: 'control_room',
  name: '世界管制室',
  subtitle: 'SYSTEM DIAGNOSTICS // MANAGEMENT LOG',
  layout: [
    '##############',
    '#............#',
    '#..B......B..#',
    '#............#',
    '#............#',
    '#....C.......#',
    '#............#',
    '#..P......P..#',
    '#............#',
    '######pp######',
  ],
  legend: {
    '#': { kind: 'wall_stone', solid: true },
    '.': { kind: 'control_floor', solid: false },
    p: { kind: 'path', solid: false },
    B: { kind: 'bookshelf', solid: true },
    P: { kind: 'potted_plant', solid: true },
    C: { kind: 'management_terminal', solid: true },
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
      id: 'control_room_management_log',
      tx: 5,
      ty: 5,
      label: '管理ログ端末',
      onInteract: (state) => DIALOGUES.control_room_log(state),
    },
  ],
  warps: [
    {
      id: 'control_room_exit_left',
      tx: 6,
      ty: 9,
      targetMapId: 'town',
      targetTx: 8,
      targetTy: 1,
      targetDir: 'down',
      requireEnter: true,
    },
    {
      id: 'control_room_exit_right',
      tx: 7,
      ty: 9,
      targetMapId: 'town',
      targetTx: 9,
      targetTy: 1,
      targetDir: 'down',
      requireEnter: true,
    },
  ],
};
