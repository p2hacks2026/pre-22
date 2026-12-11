import type { ItemDefinition } from '../types/game';

/**
 * インベントリ（Eキー）に表示されるアイテム定義一覧。
 * アイテムを追加したい場合はここにレコードを追記してください。
 */
export const ITEMS: Record<string, ItemDefinition> = {
  dev_laptop: {
    id: 'dev_laptop',
    name: '開発用ノートPC',
    icon: '💻',
    category: 'tool',
    description:
      '開発中ゲームの内部プログラムに接続できるノートPC。[Space]キーでいつでも開くことができる。',
  },
  dev_id_card: {
    id: 'dev_id_card',
    name: '開発者テスト用ID',
    icon: '🪪',
    category: 'key_item',
    description:
      'テストプレイ用の仮アカウント情報。登録名はプレイヤー設定、権限ランク: "D" / マスターキー所持: false。',
  },
  world_memo: {
    id: 'world_memo',
    name: '開発メモの切れ端',
    icon: '📝',
    category: 'memo',
    description:
      '開発中ゲームのデバッグメモ。まずはじまりの広場の東にある家に行って、サプライズパーティーのイベントを確認しよう。',
  },
  code_glossary: {
    id: 'code_glossary',
    name: 'コード用語のメモ',
    icon: '📖',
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
