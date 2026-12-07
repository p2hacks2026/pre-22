import type { GameState, InteractionResult } from '../types/game';
import { resolveEnding } from './endings';

/**
 * NPCとの会話やイベント分岐の定義。
 * state（ゲーム状態）を参照して、コード書き換え前後のセリフ変化や分岐を記述します。
 */
export const DIALOGUES: Record<string, (state: GameState) => InteractionResult> = {
  gatekeeper: (state) => {
    if (state.gate.northOpen) {
      return {
        sfx: 'talk',
        lines: [
          {
            speaker: '北門の門番',
            text: '「おや……端末の通行許可が『true』になっているな。ランクDのようだがシステムが通せと言っている。」',
          },
          {
            speaker: '北門の門番',
            text: '「よし、北の『世界の祠』へ通っていいぞ！」',
          },
        ],
      };
    }

    return {
      sfx: 'talk',
      lines: [
        {
          speaker: '北門の門番',
          text: '「止まれ！ここから先は『世界の祠』だ。ランクSの勇者しか通すわけにはいかん。」',
        },
        {
          speaker: '綾人',
          text: '（俺のテスト用IDはランク "D" ……。[Space]でPCを開いて、門の判定プログラムを読んでみるか。）',
        },
      ],
    };
  },

  villager_allen: (state) => {
    // 完全に呪いが解けて、話せる状態
    if (!state.npcState.allenCursed && state.npcState.allenCanSpeak) {
      if (!state.npcState.allenThanked) {
        return {
          sfx: 'pickup',
          lines: [
            {
              speaker: '青年アレン',
              text: '「ふぅ……！急に体を縛っていた見えない鎖が消えたよ！君が世界のコードを直してくれたのかい？」',
            },
            {
              speaker: '青年アレン',
              text: '「お礼にこれを渡しておくよ。『世界の祠』のコアには、脱出と修復、2つの道があるらしいんだ。」',
            },
            {
              speaker: 'システム',
              text: '【アレンのお守り】を手に入れた！（[E]キーで確認できます）',
            },
          ],
          effect: (s) => {
            s.npcState.allenThanked = true;
            if (!s.inventory.includes('allen_charm')) {
              s.inventory.push('allen_charm');
            }
          },
        };
      }

      return {
        sfx: 'talk',
        lines: [
          {
            speaker: '青年アレン',
            text: '「北門の先の祠には世界のコアがある。安全装置（safetyLock）だけは絶対に壊さないようにな！」',
          },
        ],
      };
    }

    // 呪いは残っているが声だけ出るレア状態
    if (state.npcState.allenCursed && state.npcState.allenCanSpeak) {
      return {
        sfx: 'talk',
        lines: [
          {
            speaker: '青年アレン',
            text: '「ううっ……声だけは出るようになったけど、体から呪いが抜けない……！呪いフラグ自体を false にしてくれ……！」',
          },
        ],
      };
    }

    // 呪いが解けたのに発話フラグがfalseの状態
    if (!state.npcState.allenCursed && !state.npcState.allenCanSpeak) {
      return {
        sfx: 'talk',
        lines: [
          {
            speaker: '青年アレン',
            text: '（呪いの気配は消えているが、口元が動かず話せないようだ…… `allenCanSpeak` も確認してみよう。）',
          },
        ],
      };
    }

    // 初期状態
    return {
      sfx: 'alert',
      lines: [
        {
          speaker: '青年アレン',
          text: '「…………（呪いのステータスに縛られて動けないようだ）」',
        },
        {
          speaker: '綾人',
          text: '（体が固まって話せないみたいだ。PCで住人のステータス管理コードを確認してみよう。）',
        },
      ],
    };
  },

  shrine_core: (state) => {
    const matchedEnding = resolveEnding(state);

    if (!matchedEnding) {
      return {
        sfx: 'talk',
        lines: [
          {
            speaker: '世界のコア端末',
            text: '【STATUS】returnToReality: false / worldSaved: false / collapseTriggered: false',
          },
          {
            speaker: '綾人',
            text: '（まだどの結末条件も満たしていないようだ。[Space]キーでPCを開き、`world_core.js` の条件を書き換えよう。）',
          },
        ],
      };
    }

    if (state.core.collapseTriggered) {
      return {
        sfx: 'glitch',
        lines: [
          {
            speaker: '世界のコア端末',
            text: '【⚠ DANGER】safetyLock が無効化され、collapseTriggered = true になっています！',
          },
        ],
        choices: [
          {
            label: 'このままコアを起動する（崩壊エンドへ）',
            action: () => ({
              sfx: 'glitch',
              lines: [
                {
                  speaker: 'システム',
                  text: '世界のコアが激しく点滅し、視界がノイズに飲み込まれていく……！',
                },
              ],
              triggerEndingId: matchedEnding.id,
            }),
          },
          {
            label: 'やめてコードを書き直す',
            action: () => ({
              sfx: 'talk',
              lines: [
                {
                  speaker: '綾人',
                  text: '（危ないところだった……。[Space]で `world_core.js` を確認しよう。）',
                },
              ],
            }),
          },
        ],
      };
    }

    return {
      sfx: 'unlock',
      lines: [
        {
          speaker: '世界のコア端末',
          text: `【READY】起動可能なプロトコルを検知しました →「${matchedEnding.title}」`,
        },
      ],
      choices: [
        {
          label: 'プロトコルを確定して実行する',
          action: () => ({
            sfx: 'unlock',
            lines: [
              {
                speaker: '世界のコア端末',
                text: '最終プロトコルを実行します。さようなら、そしておつかれさま——。',
              },
            ],
            triggerEndingId: matchedEnding.id,
          }),
        },
        {
          label: 'まだ探索・コード編集を続ける',
          action: () => ({
            sfx: 'talk',
            lines: [
              {
                speaker: '綾人',
                text: '（別の演算パターンも試せそうだ。もう少し考えてみよう。）',
              },
            ],
          }),
        },
      ],
    };
  },
};
