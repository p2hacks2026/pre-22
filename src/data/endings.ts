import type { EndingDefinition, GameState } from '../types/game';

export const ENDINGS: EndingDefinition[] = [
  {
    id: 'end1_surprised',
    code: 'END1 // SURPRISED',
    title: 'END1「びっくりした」',
    subtitle: 'ENDING',
    themeColor: '#f97316',
    portraitId: 'senior_normal',
    condition: (state) => state.controlRoom.seniorSurprised,
    getEpilogue: () => [
      '先輩は一人で、見つかったエラーを修正し始めた。',
      '先輩「はあ…。今後は気を付けないとな」',
      '// 今後は気をつけること！',
      '先輩「……。」',
      '先輩「このビックリマーク、いらないな」',
      'おわり！！！！！！！！！！',
    ],
  },
];

export function resolveEnding(state: GameState): EndingDefinition | null {
  return ENDINGS.find((ending) => ending.condition(state)) ?? null;
}
