/**
 * ゲーム内ゲームの起点となる開発オフィス。先輩NPCとデバッグ用デスクがあり、導入会話を開始する。
 * タイル記号：# 壁、. 木床、B 本棚、D デスク、T テーブル、P 植木鉢。マップ内ワープはない。
 */
/** ゲーム内ゲームの起点となる開発オフィスと、イントロ用NPC・机を定義する。 */
import type { MapDefinition } from '../../types/game';

export const OFFICE_MAP: MapDefinition = {
  id: 'office',
  name: '開発オフィス',
  subtitle: 'SCENE 00 // DEBUG REQUEST',
  layout: [
    '##############',
    '#............#',
    '#..B....B....#',
    '#..D..D..D...#',
    '#............#',
    '#............#',
    '#..D.T.D.....#',
    '#..P.........#',
    '#............#',
    '######DD######',
  ],
  legend: {
    '#': { kind: 'wall_room', solid: true },
    '.': { kind: 'floor_wood', solid: false },
    B: { kind: 'bookshelf', solid: true },
    D: { kind: 'desk', solid: true },
    T: { kind: 'table', solid: true },
    P: { kind: 'potted_plant', solid: true },
  },
  npcs: [
    {
      id: 'office_senior',
      name: '先輩プログラマー',
      tx: 7,
      ty: 4,
      dir: 'down',
      spriteId: 'senior',
      dialogueId: 'office_senior',
    },
  ],
  interactables: [
    {
      id: 'office_debug_desk',
      tx: 5,
      ty: 6,
      label: 'デバッグ用デスク',
      onInteract: () => ({
        sfx: 'talk',
        lines: [
          {
            speaker: '綾人',
            text: '先輩から預かった起動スクリプトとテスト用PCが置かれている。',
          },
        ],
      }),
    },
  ],
  warps: [],
};
