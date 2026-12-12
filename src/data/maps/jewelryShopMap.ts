/**
 * 警備員イベントの舞台となる宝石店。警備員・泥棒・客と商品ショーケースを配置し、左端から町へ戻る。
 * タイル記号：# 石壁、. 木床、r 赤い敷物、C 商品ショーケース、J 店舗の出入口。
 */
/** 宝石店マップと警備員・泥棒・客の配置、町との往復ワープを定義する。 */
import type { MapDefinition } from '../../types/game';

export const JEWELRY_SHOP_MAP: MapDefinition = {
  id: 'jewelry_shop',
  name: '宝石店',
  subtitle: 'EVENT // KIND GUARD',
  layout: [
    '##################',
    '#................#',
    '#................#',
    '#..CCCC....CCCC..#',
    '#..rrrrrrrrrrrr..#',
    '#.......CC.......#',
    'J..rrrrrrrrrrrr..#',
    '#......CCCC......#',
    '#..rrrrrrrrrrrr..#',
    '#................#',
    '#................#',
    '##################',
  ],
  legend: {
    '#': { kind: 'wall_stone', solid: true },
    '.': { kind: 'floor_wood', solid: false },
    r: { kind: 'floor_rug', solid: false },
    C: { kind: 'jewelry_showcase', solid: true },
    J: { kind: 'jewelry_gate', solid: true },
  },
  npcs: [
    {
      id: 'jewelry_guard',
      name: '警備員',
      tx: 4,
      ty: 6,
      dir: 'right',
      spriteId: 'jewelry_guard',
      dialogueId: 'kind_guard_event',
    },
    {
      id: 'jewelry_thief',
      name: '泥棒',
      tx: 10,
      ty: 5,
      dir: 'left',
      spriteId: 'jewelry_thief',
      dialogueId: 'kind_guard_thief',
    },
    {
      id: 'jewelry_customer',
      name: '一般客',
      tx: 13,
      ty: 8,
      dir: 'left',
      spriteId: 'jewelry_customer',
      dialogueId: 'kind_guard_customer',
    },
  ],
  interactables: [],
  warps: [
    {
      id: 'jewelry_shop_to_town',
      tx: 0,
      ty: 6,
      targetMapId: 'town',
      targetTx: 16,
      targetTy: 6,
      targetDir: 'right',
      requireEnter: true,
    },
  ],
};
