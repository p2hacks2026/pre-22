/**
 * 住宅街のイベント舞台。3人の住民に話しかけて反応を確認し、北側の門から町へ戻る。
 * タイル記号：T 木、. 草地、p 道、h/j 家の正面と玄関、R 住宅街の門。
 */
/** 住宅街の歩ける経路、住民反応イベント、町へ戻る出口を定義する。 */
import type { MapDefinition } from '../../types/game';

export const RESIDENTIAL_MAP: MapDefinition = {
  id: 'residential',
  name: '住宅街',
  subtitle: 'EVENT 03 // OVERREACTING RESIDENTS',
  layout: [
    'TTTTTTTTRRTTTTTTTT',
    'T.......pp.......T',
    'T.......pp.......T',
    'T................T',
    'T................T',
    'T.......pp.......T',
    'T.......pp.......T',
    'T...p....p...p...T',
    'T...pppppppppp...T',
    'T................T',
    'T..hhh..T..hhh...T',
    'T..hjh..T..hjh...T',
    'T...pppppppppp...T',
    'TTTTTTTTTTTTTTTTTT',
  ],
  legend: {
    T: { kind: 'tree', solid: true },
    '.': { kind: 'grass', solid: false },
    p: { kind: 'path', solid: false },
    h: { kind: 'house_front', solid: true },
    j: { kind: 'house_door', solid: true },
    R: { kind: 'residential_gate', solid: true },
  },
  npcs: [
    {
      id: 'npc_resident_1',
      name: '住民1',
      tx: 5,
      ty: 4,
      dir: 'down',
      spriteId: 'resident_1',
      dialogueId: 'overreact_residents',
    },
    {
      id: 'npc_resident_2',
      name: '住民2',
      tx: 8,
      ty: 3,
      dir: 'down',
      spriteId: 'resident_2',
      dialogueId: 'overreact_residents',
    },
    {
      id: 'npc_resident_3',
      name: '住民3',
      tx: 12,
      ty: 4,
      dir: 'down',
      spriteId: 'resident_3',
      dialogueId: 'overreact_residents',
    },
  ],
  interactables: [],
  warps: [
    {
      id: 'residential_to_town_left',
      tx: 8,
      ty: 0,
      targetMapId: 'town',
      targetTx: 8,
      targetTy: 11,
      targetDir: 'up',
      requireEnter: true,
    },
    {
      id: 'residential_to_town_right',
      tx: 9,
      ty: 0,
      targetMapId: 'town',
      targetTx: 9,
      targetTy: 11,
      targetDir: 'up',
      requireEnter: true,
    },
  ],
};
