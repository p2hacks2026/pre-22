import type { EndingDefinition, GameState } from '../types/game';

/**
 * アレン・門番を除く街の修正対象イベントを集約し、エンディング用の完了状態を返す。
 * 反応の確認まで済んだことを条件に含め、未確認の修正を完了扱いにしない。
 */
export function isTownAllFixed(state: GameState): boolean {
  return (
    state.surpriseParty.phase === 'completed' &&
    state.confession.surprised &&
    state.confession.reactionSeen &&
    state.overreactResidents.fixed &&
    state.overreactResidents.reactionSeen &&
    state.kindGuard.fixed &&
    state.kindGuard.reactionSeen &&
    state.convenienceStore.fixed &&
    state.convenienceStore.reactionSeen
  );
}

export const ENDINGS: EndingDefinition[] = [
  {
    // 街をすべて修正し、先輩のコードも修正して驚かせたルート。
    id: 'end1_surprised',
    code: 'END1 // SURPRISED',
    title: 'END1「びっくりした」',
    subtitle: 'ENDING',
    themeColor: '#f97316',
    portraitId: 'senior_normal',
    condition: (state) =>
      state.controlRoom.seniorDecisionMade &&
      isTownAllFixed(state) &&
      state.controlRoom.isSeniorFixed,
    getEpilogue: () => [
      '先輩は一人で、見つかったエラーを修正し始めた。',
      '先輩「はあ…。今後は気を付けないとな」',
      '// 今後は気をつけること！',
      '先輩「……。」',
      '先輩「このビックリマーク、いらないな」',
      'おわり！！！！！！！！！！',
    ],
  },
  {
    // 街はすべて修正したが、先輩のコードを変更せず閉じたルート。
    id: 'end2_unfazed',
    code: 'END2 // UNFAZED',
    title: 'END2「びっくりしない」',
    subtitle: 'ENDING',
    themeColor: '#38bdf8',
    portraitId: 'senior_normal',
    condition: (state) =>
      state.controlRoom.seniorDecisionMade &&
      isTownAllFixed(state) &&
      !state.controlRoom.isSeniorFixed,
    getEpilogue: () => [
      '（先輩が一人でプログラムの整理をしている）',
      '先輩「この記号もやたらとおおいんだよなぁ」',
      '// 不要な記号を削除\nworldCode = worldCode.replaceAll("=", "");',
      '先輩「これを実行っとね」',
      '先輩「よし、すっきりしたー」',
      '先輩「……」',
      '先輩「あれ、ゲームが起動しないな」',
      '先輩「ま、いっか」',
      'おわり！！',
    ],
  },
  {
    // 先輩は修正した一方、街に未修正イベントが残っているルート。
    id: 'end3_complete_game',
    code: 'END3 // COMPLETE GAME',
    title: 'END3「実は完成していたゲーム」',
    subtitle: 'ENDING',
    themeColor: '#a78bfa',
    portraitId: 'senior_normal',
    condition: (state) =>
      state.controlRoom.seniorDecisionMade &&
      !isTownAllFixed(state) &&
      state.controlRoom.isSeniorFixed,
    getEpilogue: () => [],
  },
  {
    // 街にも先輩にも未修正を残したまま進むルート。
    id: 'end4_unresolved',
    code: 'END4 // UNRESOLVED',
    title: 'END4「お悩みは尽きない」',
    subtitle: 'ENDING',
    themeColor: '#f43f5e',
    portraitId: 'senior_normal',
    condition: (state) =>
      state.controlRoom.seniorDecisionMade &&
      !isTownAllFixed(state) &&
      !state.controlRoom.isSeniorFixed,
    getEpilogue: () => [],
  },
];

export function resolveEnding(state: GameState): EndingDefinition | null {
  // 定義順に条件を評価し、まだ到達条件を満たさない場合は null を返す。
  return ENDINGS.find((ending) => ending.condition(state)) ?? null;
}
