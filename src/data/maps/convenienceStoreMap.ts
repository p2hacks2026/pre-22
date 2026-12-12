/**
 * コンビニイベントの舞台。店員と客、商品棚、レジ台を配置し、南側のドアから町へ戻る。
 * タイル記号：# 壁、. 木床、S 商品棚、K レジカウンター、D 出口ドア。
 */
import type { MapDefinition } from '../../types/game';

/** コンビニ店内の床、商品棚、レジカウンターと町への出口を定義する。 */
export const CONVENIENCE_STORE_MAP: MapDefinition = {
  id: 'convenience_store',
  name: 'コンビニ',
  subtitle: 'TOWN // CONVENIENCE STORE',
  layout: [
    '##################',
    '#................#',
    '#................#',
    '#..SS....SS......#',
    '#..SS....SS......#',
    '#................#',
    '#..SS....SS......#',
    '#......K.........#',
    '#................#',
    '#................#',
    '#................#',
    '########D#########',
  ],
  legend: {
    '#': { kind: 'wall_room', solid: true },
    '.': { kind: 'floor_wood', solid: false },
    S: { kind: 'bookshelf', solid: true },
    K: { kind: 'desk', solid: true },
    D: { kind: 'house_door', solid: true },
  },
  npcs: [
    {
      id: 'convenience_store_clerk',
      name: '店員',
      tx: 7,
      ty: 8,
      dir: 'up',
      spriteId: 'konbini',
      dialogueId: 'convenience_store_clerk',
    },
    {
      id: 'convenience_store_customer',
      name: '客',
      tx: 9,
      ty: 8,
      dir: 'left',
      spriteId: 'konbini_customer',
      dialogueId: 'convenience_store_customer',
    },
  ],
  interactables: [],
  warps: [
    {
      id: 'convenience_store_to_town',
      tx: 8,
      ty: 11,
      targetMapId: 'town',
      targetTx: 4,
      targetTy: 11,
      targetDir: 'down',
      requireEnter: true,
    },
  ],
};
