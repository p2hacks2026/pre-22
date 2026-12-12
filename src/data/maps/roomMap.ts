/**
 * チュートリアルの舞台となる綾人の自室。ベッド・本棚・PC机を調べ、ドアから町へ出る。
 * タイル記号：# 壁、. 木床、r ラグ、B ベッド、K 本棚、T PC机、D 出口ドア。
 */
import type { MapDefinition } from '../../types/game';

/**
 * チュートリアルマップ：主人公（綾人）のゲーム内の自室
 * レイアウト文字列を編集するだけで部屋の構造を変更できます。
 */
export const ROOM_MAP: MapDefinition = {
  id: 'room',
  name: '綾人の自室（ゲーム内）',
  subtitle: 'TUTORIAL AREA',
  layout: [
    '############',
    '#BB..KK..TT#',
    '#BB........#',
    '#...rrrr...#',
    '#...rrrr...#',
    '#..........#',
    '#..........#',
    '#####D######',
  ],
  legend: {
    '#': { kind: 'wall_room', solid: true },
    '.': { kind: 'floor_wood', solid: false },
    'r': { kind: 'floor_rug', solid: false },
    'B': { kind: 'bed', solid: true },
    'K': { kind: 'bookshelf', solid: true },
    'T': { kind: 'desk', solid: true },
    'D': { kind: 'door_room', solid: true },
  },
  npcs: [],
  interactables: [
    {
      id: 'room_bed',
      tx: 1,
      ty: 1,
      label: 'ベッド',
      onInteract: () => ({
        sfx: 'talk',
        lines: [
          {
            speaker: '綾人',
            text: '（デバッグモードでゲーム世界に入ったところだ。ここがゲーム内の自室みたいだな……。）',
          },
          {
            speaker: '綾人',
            text: '（この間取り……開発中ゲームの初期マップで間違いなさそうだ。）',
          },
        ],
      }),
    },
    {
      id: 'room_bed_2',
      tx: 2,
      ty: 1,
      label: 'ベッド',
      onInteract: () => ({
        sfx: 'talk',
        lines: [
          {
            speaker: '綾人',
            text: '（まだ少し頭がぼんやりする。部屋の中を調べてみよう。）',
          },
        ],
      }),
    },
    {
      id: 'room_bed_3',
      tx: 1,
      ty: 2,
      label: 'ベッド',
      onInteract: () => ({
        sfx: 'talk',
        lines: [
          {
            speaker: '綾人',
            text: '（ドット絵で描かれた自分のベッドだ。寝心地は意外と悪くない。）',
          },
        ],
      }),
    },
    {
      id: 'room_bed_4',
      tx: 2,
      ty: 2,
      label: 'ベッド',
      onInteract: () => ({
        sfx: 'talk',
        lines: [
          {
            speaker: '綾人',
            text: '（先輩に頼まれた動作確認を進めよう。）',
          },
        ],
      }),
    },
    {
      id: 'room_bookshelf_1',
      tx: 5,
      ty: 1,
      label: '本棚',
      onInteract: () => ({
        sfx: 'talk',
        lines: [
          {
            speaker: '本棚のメモ',
            text: '特になにもない。',
          },
        ],
      }),
    },
    {
      id: 'room_bookshelf_2',
      tx: 6,
      ty: 1,
      label: '本棚',
      onInteract: (state) => {
        if (state.inventory.includes('code_glossary')) {
          return {
            sfx: 'talk',
            lines: [
              {
                speaker: '綾人',
                text: '（本棚から見つけたコード用語のメモは、[E]キーの所持品から読み返せる。）',
              },
            ],
          };
        }

        return {
          sfx: 'pickup',
          lines: [
            {
              speaker: '綾人',
              text: '（本の間に、コード用語を書き留めたメモが挟まっている。）',
            },
            {
              speaker: 'システム',
              text: '【コード用語のメモ】を見つけた！[E]キーの所持品から確認できます。',
            },
          ],
          effect: (s) => {
            s.inventory.push('code_glossary');
          },
        };
      },
    },
    {
      id: 'room_desk_1',
      tx: 9,
      ty: 1,
      label: 'パソコン机',
      onInteract: (state) => {
        if (!state.hasPC) {
          return {
            sfx: 'pickup',
            lines: [
              {
                speaker: '綾人',
                text: '「おっ、机の上に俺のノートPCがそのまま置いてあるぞ！」',
              },
              {
                speaker: 'システム',
                text: '【開発用ノートPC】を手に入れた！',
              },
              {
                speaker: 'システム',
                text: '[Space]キーでいつでもPCを開き、プログラムを読み書きできます。（[E]キーでインベントリ確認）',
              },
              {
                speaker: '綾人',
                text: '（まずは[Space]でPCを開いて、部屋のドアのプログラムを確認してみよう！）',
              },
            ],
            effect: (s) => {
              s.hasPC = true;
              if (!s.inventory.includes('dev_laptop')) {
                s.inventory.unshift('dev_laptop');
              }
            },
          };
        }
        return {
          sfx: 'talk',
          lines: [
            {
              speaker: '綾人',
              text: '（PCはもう回収した。[Space]キーでコードエディタを開ける。）',
            },
          ],
        };
      },
    },
    {
      id: 'room_desk_2',
      tx: 10,
      ty: 1,
      label: 'パソコン机',
      onInteract: (state) => {
        if (!state.hasPC) {
          return {
            sfx: 'pickup',
            lines: [
              {
                speaker: '綾人',
                text: '「机の上に開発用ノートPCがある！画面がまだ生きているみたいだ。」',
              },
              {
                speaker: 'システム',
                text: '【開発用ノートPC】を手に入れた！[Space]キーでPCを開き、[E]キーで持ち物を確認できます。',
              },
            ],
            effect: (s) => {
              s.hasPC = true;
              if (!s.inventory.includes('dev_laptop')) {
                s.inventory.unshift('dev_laptop');
              }
            },
          };
        }
        return {
          sfx: 'talk',
          lines: [
            {
              speaker: '綾人',
              text: '（[Space]キーでPCを開いて、`room_door.js` を書き換えてみよう。）',
            },
          ],
        };
      },
    },
  ],
  warps: [
    {
      id: 'room_exit_door',
      tx: 5,
      ty: 7,
      targetMapId: 'town',
      targetTx: 3,
      targetTy: 7,
      targetDir: 'down',
      requireEnter: true,
      canWarp: (state) => !state.door.roomLocked,
      blockedMessage:
        'ドアはロックされている。まずは机の上のPCを探し、[Space]キーで `room_door.js` のコードを書き換えよう！',
      onWarp: (state) => {
        state.tutorialCompleted = true;
      },
    },
  ],
};
