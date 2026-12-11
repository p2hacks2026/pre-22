import type { EndingDefinition, GameState } from '../types/game';

export function isTownAllFixed(state: GameState): boolean {
  return (
    state.surpriseParty.phase === 'completed' &&
    state.confession.surprised &&
    state.confession.reactionSeen &&
    state.overreactResidents.fixed &&
    state.overreactResidents.reactionSeen &&
    state.kindGuard.fixed &&
    state.kindGuard.reactionSeen
  );
}

export const ENDINGS: EndingDefinition[] = [
  {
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
  return ENDINGS.find((ending) => ending.condition(state)) ?? null;
}
