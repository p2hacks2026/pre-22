import type { ItemDefinition } from '../types/game';

/**
 * インベントリ（Eキー）に表示されるアイテム定義一覧。
 * アイテムを追加したい場合はここにレコードを追記してください。
 */
export const ITEMS: Record<string, ItemDefinition & { image?: string }> = {
  dev_laptop: {
    id: 'dev_laptop',
    name: '開発用ノートPC',
    icon: '💻',
    image: '/portraits/item_pc.png',
    category: 'tool',
    description:
      '開発中ゲームの内部プログラムに接続できるノートPC。[Space]キーでいつでも開くことができる。',
  },
  dev_id_card: {
    id: 'dev_id_card',
    name: '開発者テスト用ID',
    icon: '🪪',
    image: '/portraits/item_id.png',
    category: 'key_item',
    description:
      'テストプレイ用の仮アカウント情報。登録名はプレイヤー設定、権限ランク: "D" / マスターキー所持: false。',
  },
  world_memo: {
    id: 'world_memo',
    name: '開発メモの切れ端',
    icon: '📝',
    image: '/portraits/item_kaihatu.png',
    category: 'memo',
    description: '町の南東にある家から確認する。',
  },
  code_glossary: {
    id: 'code_glossary',
    name: 'コード用語のメモ',
    icon: '📖',
    image: '/portraits/item_code.png',
    category: 'memo',
    description:
      '! は状態を反転させ、!= は「等しくない」を表す記号。',
  },
  control_room_hint: {
    id: 'control_room_hint',
    name: '管制室のヒント',
    icon: '📚',
    category: 'memo',
    description:
      '本棚で見つけたプログラムのヒント。PCエディタでチュートリアルの説明とコード行の目印を確認できます。',
  },
};
