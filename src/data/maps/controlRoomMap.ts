import type { MapDefinition } from '../../types/game';
import { DIALOGUES } from '../dialogues';

export const CONTROL_ROOM_MAP: MapDefinition = {
  id: 'control_room',
  name: '世界管制室',
  subtitle: 'FINAL AREA // SYSTEM AUDIT',
  layout: [
    '##############',
    '#............#',
    '#..B......B..#',
    '#............#',
    '#...CCCC.....#',
    '#...CCCC.....#',
    '#............#',
    '#..P......P..#',
    '#............#',
    '######pp######',
  ],
  legend: {
    '#': { kind: 'wall_stone', solid: true },
    '.': { kind: 'shrine_floor', solid: false },
    p: { kind: 'path', solid: false },
    B: { kind: 'bookshelf', solid: true },
    C: { kind: 'core_pedestal', solid: true },
    P: { kind: 'potted_plant', solid: true },
  },
  npcs: [],
  interactables: [
    {
      id: 'control_room_terminal',
      tx: 6,
      ty: 5,
      label: '最終監査端末',
      onInteract: (state) => DIALOGUES.control_room_terminal(state),
    },
  ],
  warps: [
    {
      id: 'control_room_exit_left',
      tx: 6,
      ty: 9,
      targetMapId: 'shrine',
      targetTx: 11,
      targetTy: 6,
      targetDir: 'left',
      requireEnter: false,
    },
    {
      id: 'control_room_exit_right',
      tx: 7,
      ty: 9,
      targetMapId: 'shrine',
      targetTx: 11,
      targetTy: 7,
      targetDir: 'left',
      requireEnter: false,
    },
  ],
};
