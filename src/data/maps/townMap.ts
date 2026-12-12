/**
 * 本編の拠点となるラルハイ町。各イベント会場への出入口と、泉の案内オブジェクトを配置する。
 * 主な記号：# 石壁、T 木、~ 水、. 草、p 道、f 花、h/j 家と玄関、D 自室、
 * G 管制室、R 住宅街、B 浜辺、J 宝石店への入口、K 宝石店の壁、V テーブル、s 砂地。
 */
import type { GameState, MapDefinition } from '../../types/game';

/**
 * 仮本編マップ1：ラルハイ町
 * ここからはチュートリアルの目印なしで、プレイヤー自身がコードを読んで分岐を操作します。
 */
export const TOWN_MAP: MapDefinition = {
  id: 'town',
  name: 'ラルハイ町',
  subtitle: 'MAIN AREA // NO HINTS',
  layout: [
    '########GG########',
    'T.......pp.......T',
    'T..ff...pp...ff..T',
    'T..ff...pp...~~..T',
    'T.####..pp...~~..T',
    'T.#..#..pp.......K',
    'T.#D##..ppppppp..J',
    'T..p....pp....p..K',
    'T..ppppppp....p..T',
    'T.hhhhh.pp..fhhh.T',
    'T.hhjhhVpp..fhjh.T',
    'T.......pp.......T',
    'T..ff...pp...ff..T',
    'TTTTTTTTRRTTTBBBTT',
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
    V: { kind: 'table', solid: true },
    s: { kind: 'sand', solid: false },
    R: { kind: 'residential_gate', solid: true },
    B: { kind: 'beach_gate', solid: true },
    J: { kind: 'jewelry_gate', solid: true },
    K: { kind: 'jewelry_wall', solid: true },
  },
  npcs: [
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
      id: 'town_to_convenience_store',
      tx: 4,
      ty: 10,
      targetMapId: 'convenience_store',
      targetTx: 8,
      targetTy: 10,
      targetDir: 'up',
      requireEnter: true,
      canWarp: (state) => state.surpriseParty.celebrationSeen,
      blockedMessage:
        'サプライズパーティーを終えてから、コンビニへ向かおう。',
    },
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
      targetDir: 'up',
      requireEnter: true,
    },
    {
      id: 'town_to_jewelry_shop',
      tx: 17,
      ty: 6,
      targetMapId: 'jewelry_shop',
      targetTx: 1,
      targetTy: 6,
      targetDir: 'up',
      requireEnter: true,
      canWarp: (state) => state.surpriseParty.celebrationSeen,
      blockedMessage:
        'サプライズパーティーを終えてから、宝石店へ向かおう。',
    },
    {
      id: 'town_to_residential_left',
      tx: 8,
      ty: 13,
      targetMapId: 'residential',
      targetTx: 8,
      targetTy: 2,
      targetDir: 'down',
      requireEnter: true,
      canWarp: (state) => state.surpriseParty.celebrationSeen,
      blockedMessage:
        'サプライズパーティーを終えてから、住宅街へ向かおう。',
    },
    {
      id: 'town_to_residential_right',
      tx: 9,
      ty: 13,
      targetMapId: 'residential',
      targetTx: 9,
      targetTy: 2,
      targetDir: 'down',
      requireEnter: true,
      canWarp: (state) => state.surpriseParty.celebrationSeen,
      blockedMessage:
        'サプライズパーティーを終えてから、住宅街へ向かおう。',
    },
    ...[13, 14, 15].map((tx, index) => ({
      id: `town_to_beach_${index}`,
      tx,
      ty: 13,
      targetMapId: 'beach',
      targetTx: 1 + index,
      targetTy: 5,
      targetDir: 'right' as const,
      requireEnter: true,
      canWarp: (state: GameState) => state.surpriseParty.celebrationSeen,
      blockedMessage:
        'サプライズパーティーを終えてから、浜辺へ向かおう。',
    })),
    // 管制室の扉（y=9）直上の通路へ、室内向きで到着させる。
    {
      id: 'town_north_gate_left',
      tx: 8,
      ty: 0,
      targetMapId: 'control_room',
      targetTx: 6,
      targetTy: 8,
      targetDir: 'up',
      requireEnter: true,
    },
    {
      id: 'town_north_gate_right',
      tx: 9,
      ty: 0,
      targetMapId: 'control_room',
      targetTx: 7,
      targetTy: 8,
      targetDir: 'up',
      requireEnter: true,
    },
  ],
};
