import type { MapDefinition } from '../../types/game';

/**
 * 仮本編マップ1：はじまりの広場
 * ここからはチュートリアルの目印なしで、プレイヤー自身がコードを読んで分岐を操作します。
 */
export const TOWN_MAP: MapDefinition = {
  id: 'town',
  name: 'はじまりの広場（仮）',
  subtitle: 'MAIN AREA // NO HINTS',
  layout: [
    '########GG########',
    'T.......pp.......T',
    'T..ff...pp...ff..T',
    'T..ff...pp...~~..T',
    'T.####..pp...~~..T',
    'T.#..#..pp.......T',
    'T.#D##..ppppppp..T',
    'T..p....pp....p..T',
    'T..ppppppp....p..T',
    'T.......pp..fhhh.T',
    'T..ff...pp..fhjh.T',
    'T.......pp.......T',
    'T..ff........ff..T',
    'TTTTTTTTTTTTTsssTT',
  ],
  legend: {
    '#': { kind: 'wall_stone', solid: true },
    'T': { kind: 'tree', solid: true },
    '~': { kind: 'water', solid: true },
    '.': { kind: 'grass', solid: false },
    'p': { kind: 'path', solid: false },
    'f': { kind: 'flower', solid: false },
    'D': { kind: 'door_room', solid: true },
    'G': { kind: 'gate_north', solid: true },
    h: { kind: 'house_front', solid: true },
    j: { kind: 'house_door', solid: true },
    s: { kind: 'sand', solid: false },
  },
  npcs: [
    {
      id: 'npc_gatekeeper',
      name: '北門の門番',
      tx: 7,
      ty: 2,
      dir: 'down',
      spriteId: 'guard',
      dialogueId: 'gatekeeper',
    },
    {
      id: 'npc_allen',
      name: '青年アレン',
      tx: 14,
      ty: 7,
      dir: 'left',
      spriteId: 'allen',
      dialogueId: 'villager_allen',
    },
  ],
  interactables: [
    {
      id: 'town_fountain_1',
      tx: 13,
      ty: 3,
      label: '泉',
      onInteract: () => ({
        sfx: 'talk',
        lines: [
          {
            speaker: 'システム',
            text: '透き通った泉の水面が揺れている。ここから先はチュートリアルの目印が一切ない本編エリアだ。',
          },
          {
            speaker: '綾人',
            text: '（[Space]でPCを開けば、町のプログラムファイルが追加されているはずだ。）',
          },
        ],
      }),
    },
    {
      id: 'town_fountain_2',
      tx: 14,
      ty: 3,
      label: '泉',
      onInteract: () => ({
        sfx: 'talk',
        lines: [
          {
            speaker: '綾人',
            text: '（[E]キーでインベントリのIDカードやメモを見直すと、コードを読むヒントになるかもしれない。）',
          },
        ],
      }),
    },
  ],
  warps: [
    {
      id: 'town_to_room',
      tx: 3,
      ty: 6,
      targetMapId: 'room',
      targetTx: 5,
      targetTy: 6,
      targetDir: 'up',
      requireEnter: true,
      canWarp: () => true,
    },
    {
      id: 'town_to_party_house',
      tx: 14,
      ty: 10,
      targetMapId: 'party_house',
      targetTx: 7,
      targetTy: 10,
      targetDir: 'down',
      requireEnter: true,
    },
    ...[14, 15, 16].map((tx, index) => ({
      id: `town_to_beach_${index}`,
      tx,
      ty: 13,
      targetMapId: 'beach',
      targetTx: 6 + index,
      targetTy: 9,
      targetDir: 'down' as const,
      requireEnter: false,
    })),
    {
      id: 'town_north_gate_left',
      tx: 8,
      ty: 0,
      targetMapId: 'shrine',
      targetTx: 6,
      targetTy: 10,
      targetDir: 'up',
      requireEnter: false,
      canWarp: (state) => state.gate.northOpen,
      blockedMessage:
        '北門は固く閉じられている。門番の話とPCの `town_gate.js` を読んでみよう。',
    },
    {
      id: 'town_north_gate_right',
      tx: 9,
      ty: 0,
      targetMapId: 'shrine',
      targetTx: 7,
      targetTy: 10,
      targetDir: 'up',
      requireEnter: false,
      canWarp: (state) => state.gate.northOpen,
      blockedMessage:
        '北門は固く閉じられている。門番の話とPCの `town_gate.js` を読んでみよう。',
    },
  ],
};
