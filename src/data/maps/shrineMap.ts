import type { MapDefinition } from '../../types/game';
import { DIALOGUES } from '../dialogues';

/**
 * 仮本編マップ2：世界の祠
 * 3つの仮エンディングへ分岐する「世界のコア端末」が設置されています。
 */
export const SHRINE_MAP: MapDefinition = {
  id: 'shrine',
  name: '世界の祠（仮）',
  subtitle: 'WORLD CORE // FINAL BRANCH',
  layout: [
    '##############',
    '#............#',
    '#..P......P..#',
    '#.....CC.....#',
    '#.....CC.....#',
    '#............#',
    '#..P......P..#',
    '#............#',
    '#.....pp.....#',
    '#.....pp.....#',
    '#.....pp.....#',
    '######pp######',
  ],
  legend: {
    '#': { kind: 'wall_stone', solid: true },
    '.': { kind: 'shrine_floor', solid: false },
    'p': { kind: 'path', solid: false },
    'P': { kind: 'shrine_pillar', solid: true },
    'C': { kind: 'core_pedestal', solid: true },
  },
  npcs: [],
  interactables: [
    {
      id: 'shrine_core_1',
      tx: 6,
      ty: 3,
      label: '世界のコア端末',
      onInteract: (state) => DIALOGUES.shrine_core(state),
    },
    {
      id: 'shrine_core_2',
      tx: 7,
      ty: 3,
      label: '世界のコア端末',
      onInteract: (state) => DIALOGUES.shrine_core(state),
    },
    {
      id: 'shrine_core_3',
      tx: 6,
      ty: 4,
      label: '世界のコア端末',
      onInteract: (state) => DIALOGUES.shrine_core(state),
    },
    {
      id: 'shrine_core_4',
      tx: 7,
      ty: 4,
      label: '世界のコア端末',
      onInteract: (state) => DIALOGUES.shrine_core(state),
    },
  ],
  warps: [
    {
      id: 'shrine_exit_left',
      tx: 6,
      ty: 11,
      targetMapId: 'town',
      targetTx: 8,
      targetTy: 1,
      targetDir: 'down',
      requireEnter: false,
      canWarp: () => true,
    },
    {
      id: 'shrine_exit_right',
      tx: 7,
      ty: 11,
      targetMapId: 'town',
      targetTx: 9,
      targetTy: 1,
      targetDir: 'down',
      requireEnter: false,
      canWarp: () => true,
    },
  ],
};
