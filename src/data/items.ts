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
      '自分が開発していたゲーム世界の内部プログラムに接続できるノートPC。[Space]キーでいつでも開くことができる。',
  },
  dev_id_card: {
    id: 'dev_id_card',
    name: '開発者テスト用ID',
    icon: '🪪',
    category: 'key_item',
    description:
      'テストプレイ用の仮アカウント情報。登録名: 綾人 (30歳) / 権限ランク: "D" / マスターキー所持: false。',
  },
  world_memo: {
    id: 'world_memo',
    name: '開発メモの切れ端',
    icon: '📝',
    category: 'memo',
    description:
      'リリース前チェックの走り書き。「自室→はじまりの広場→北門→世界の祠」。「！」や「!=」の反転バグに注意すること。',
  },
  code_glossary: {
    id: 'code_glossary',
    name: 'コード用語のメモ',
    icon: '📖',
    category: 'memo',
    description:
      'cursed は「呪われた」。allenCursed はアレンが呪われているか、allenCanSpeak は話せるかを表す。blessing は「祝福」で、! は状態を反転させる記号。',
  },
  allen_charm: {
    id: 'allen_charm',
    name: 'アレンのお守り',
    icon: '🔮',
    category: 'key_item',
    description:
      '呪いから解放された青年アレンから託された小さな結晶。世界のコアに刻まれた想いが宿っている。',
  },
};
