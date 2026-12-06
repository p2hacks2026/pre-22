import type { EndingDefinition, GameState } from '../types/game';

/**
 * 仮本編のエンディング分岐定義一覧。
 * 配列の上から順に条件が評価されるため、優先度の高い特殊エンド・バッドエンドを上に配置します。
 * 本番ストーリーを作る際は、ここの条件とエピローグ文を差し替えるだけで分岐を制御できます。
 */
export const ENDINGS: EndingDefinition[] = [
  {
    id: 'end_collapse',
    code: 'END-03 // PARADOX',
    title: '世界崩壊：記号の暴走',
    subtitle: 'BAD / GLITCH ENDING',
    themeColor: '#ff4d6d',
    condition: (state) => state.core.collapseTriggered,
    getEpilogue: (state) => [
      '安全装置（safetyLock）の判定が反転した瞬間、世界の演算処理が暴走を始めた。',
      '「！」ひとつの位置を誤っただけで、空も地面もプログラムの残骸へと分解されていく。',
      `${state.playerStats.name}（${state.playerStats.age}歳）は最後のログが流れる画面の中で、自分の作った世界の終焉を見届けた……。`,
      '【ヒント】world_core.js の安全装置条件は正常（collapseTriggered = false）に保ちつつ、他のフラグを反転させてみよう。',
    ],
  },
  {
    id: 'end_true_harmony',
    code: 'END-00 // TRUE (!==)',
    title: 'ふたつの世界のデバッガー',
    subtitle: 'TRUE ENDING (仮)',
    themeColor: '#38bdf8',
    condition: (state) =>
      !state.core.collapseTriggered &&
      state.core.returnToReality &&
      state.core.worldSaved &&
      !state.npcState.allenCursed,
    getEpilogue: (state) => [
      '世界修復パッチと緊急脱出ゲートの両方を成立させ、さらに広場の青年アレンも救い出した！',
      '世界のバグはすべて取り除かれ、ゲームは本来の美しい姿を取り戻した。',
      `アレンたちの見送りを受け、${state.playerStats.name}は現実世界のデスクへと帰還する。`,
      'モニターには「BUILD SUCCEEDED — READY FOR RELEASE」の文字が静かに輝いていた。',
    ],
  },
  {
    id: 'end_stay_creator',
    code: 'END-02 // CREATOR',
    title: '世界に残る創造主',
    subtitle: 'WORLD SAVED ENDING (仮)',
    themeColor: '#34d399',
    condition: (state) => !state.core.collapseTriggered && state.core.worldSaved,
    getEpilogue: (state) => [
      '脱出ではなく「世界修復パッチ」の適用を選んだ。',
      '不安定だった世界のプログラムが安定化し、空に穏やかな光が差し込む。',
      !state.npcState.allenCursed
        ? '呪いから解放されたアレンが駆け寄り、「ありがとう、この世界の設計者さん！」と笑った。'
        : '街のどこかでまだ苦しむ人々を救うため、健一はノートPCを抱えて歩き出した。',
      '30歳のプログラマーの第二の人生は、自分が書いたコードの世界で続いていく。',
    ],
  },
  {
    id: 'end_return_reality',
    code: 'END-01 // ESCAPE',
    title: '現実世界への帰還',
    subtitle: 'NORMAL ENDING (仮)',
    themeColor: '#fbbf24',
    condition: (state) =>
      !state.core.collapseTriggered && state.core.returnToReality,
    getEpilogue: (state) => [
      '緊急脱出プロトコルが作動し、まばゆい光が健一の体を包み込む。',
      '気がつくと、そこは見慣れた深夜の自室——現実世界のパソコンの前だった。',
      !state.npcState.allenCursed
        ? 'ポケットの中には、アレンから貰ったお守りによく似たキーホルダーが不思議と残っていた。'
        : '画面の中では、まだ修復されきっていない仮の世界が静かに待機している。',
      '「……よし、明日もう一回コードを見直そう。」 健一は深く息をついた。',
    ],
  },
];

export function resolveEnding(state: GameState): EndingDefinition | null {
  for (const ending of ENDINGS) {
    if (ending.condition(state)) {
      return ending;
    }
  }
  return null;
}
