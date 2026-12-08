import type { MapDefinition } from '../../types/game';

/**
 * 第1イベントの舞台となる少女の家。パーティー会場は中央のテーブルを囲む配置です。
 */
export const PARTY_HOUSE_MAP: MapDefinition = {
  id: 'party_house',
  name: '少女の家',
  subtitle: 'EVENT 01 // SURPRISE PARTY',
  layout: [
    '################',
    '#P............P#',
    '#..............#',
    '#..BBBB......B.#',
    '#..............#',
    '#...rrrrrrrr...#',
    '#...rrrTTrrr...#',
    '#...rrrCTrrr...#',
    '#...rrrrrrrr...#',
    '#..............#',
    '#......DD......#',
    '################',
  ],
  legend: {
    '#': { kind: 'wall_room', solid: true },
    '.': { kind: 'floor_wood', solid: false },
    r: { kind: 'floor_rug', solid: false },
    P: { kind: 'potted_plant', solid: true },
    B: { kind: 'bookshelf', solid: true },
    T: { kind: 'table', solid: true },
    C: { kind: 'birthday_cake', solid: true },
    D: { kind: 'house_door', solid: true },
  },
  npcs: [
    {
      id: 'npc_party_girl',
      name: '少女',
      tx: 7,
      ty: 5,
      dir: 'down',
      spriteId: 'party_girl',
      dialogueId: 'surprise_party_girl',
      visibleWhen: (state) =>
        state.currentMapId === 'party_house' ||
        state.surpriseParty.phase !== 'not_started',
    },
    {
      id: 'npc_party_friend',
      name: '友人',
      tx: 5,
      ty: 7,
      dir: 'right',
      spriteId: 'party_friend',
      dialogueId: 'surprise_party_house_friend',
      visibleWhen: (state) =>
        state.currentMapId === 'party_house' ||
        state.surpriseParty.phase !== 'not_started',
    },
    {
      id: 'npc_party_guest',
      name: '友人B',
      tx: 10,
      ty: 7,
      dir: 'left',
      spriteId: 'party_guest',
      dialogueId: 'surprise_party_guest',
      visibleWhen: (state) =>
        state.currentMapId === 'party_house' ||
        state.surpriseParty.phase !== 'not_started',
    },
  ],
  interactables: [
    {
      id: 'party_house_cake',
      tx: 7,
      ty: 7,
      label: '誕生日ケーキ',
      onInteract: () => ({
        sfx: 'talk',
        lines: [
          {
            speaker: '綾人',
            text: '（テーブルには誕生日ケーキや料理が並んでいる。みんなでお祝いする準備は万端だ。）',
          },
        ],
      }),
    },
    {
      id: 'party_house_bookshelf',
      tx: 3,
      ty: 3,
      label: '本棚',
      onInteract: () => ({
        sfx: 'talk',
        lines: [
          {
            speaker: '綾人',
            text: '（少女の家の本棚だ。リビングには本や観葉植物が飾られている。）',
          },
        ],
      }),
    },
  ],
  warps: [
    {
      id: 'party_house_to_town_left',
      tx: 7,
      ty: 10,
      targetMapId: 'town',
      targetTx: 14,
      targetTy: 11,
      targetDir: 'down',
      requireEnter: true,
    },
    {
      id: 'party_house_to_town_right',
      tx: 8,
      ty: 10,
      targetMapId: 'town',
      targetTx: 14,
      targetTy: 11,
      targetDir: 'down',
      requireEnter: true,
    },
  ],
};
