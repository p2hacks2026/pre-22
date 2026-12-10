import { runCodeInSandbox } from '../engine/CodeSandbox';
import type { EditableScriptDefinition, GameState } from '../types/game';

/**
 * ゲーム内でプレイヤーが書き換えることができる全プログラム定義。
 * - isTutorial: true のスクリプトだけエディタ上に「目印（ハイライト・ヒント）」を表示します。
 * - isTutorial: false の本編スクリプトは目印なしで、プレイヤー自身がコードを読んで判断します。
 */
export const EDITABLE_SCRIPTS: EditableScriptDefinition[] = [
  {
    id: 'intro_boot',
    fileName: 'boot_sequence.js',
    title: 'デバッグモード起動',
    description: '開発中ゲームの動作確認を行うための起動スクリプト。',
    isTutorial: false,
    unlockedWhen: () => false, // イントロ専用画面で直接使用
    initialCode: [
      '// [DEBUG MODE] boot_sequence.js',
      '// 開発中ゲームの動作確認用起動スクリプト',
      'const developer = { name: "綾人", age: 30 };',
      '',
      '// ★ 目印: デバッグモードでゲーム世界に入る条件を成立させて実行しよう',
      'const enterWorld = false;',
      '',
      'if (enterWorld == true) {',
      '  enterGameWorld(developer);',
      '}',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      let booted = false;
      const result = runCodeInSandbox({
        code: userCode,
        readonlyContext: {},
        mutableContext: {},
        apis: {
          enterGameWorld: (dev: unknown) => {
            booted = true;
            const name =
              dev && typeof dev === 'object' && 'name' in dev
                ? String((dev as { name: unknown }).name)
                : state.playerStats.name;
            state.playerStats.name = name;
          },
        },
      });

      if (!result.ok) {
        return {
          success: false,
          logs: result.logs,
          errorMessage: result.error,
          worldChangeNotices: [],
        };
      }

      if (booted) {
        state.intro.enterWorld = true;
        return {
          success: true,
          logs: [
            ...result.logs,
            '[SYSTEM] enterGameWorld() 実行検知。仮想世界へ接続します...',
          ],
          worldChangeNotices: ['世界起動シーケンスが有効化された！'],
        };
      }

      return {
        success: true,
        logs: [
          ...result.logs,
          '[SYSTEM] 動作確認完了。enterGameWorld() はまだ呼ばれていません。',
        ],
        worldChangeNotices: [],
      };
    },
  },

  {
    id: 'room_door',
    fileName: 'room_door.js',
    title: '自室ドア制御',
    description: 'チュートリアル：自室の出入口ロックを制御するプログラム。',
    isTutorial: false,
    unlockedWhen: (state) => state.hasPC,
    initialCode: [
      '// [TUTORIAL] room_door.js - 自室のドア制御',
      '// ★ 目印: 下の「==」を「!=」に書き換えて実行してみよう！',
      '',
      '// 現在の状態: player.hasMasterKey は false',
      'if (player.hasMasterKey == true) {',
      '  door.roomLocked = false;',
      '} else {',
      '  door.roomLocked = true;',
      '}',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      const doorOut = { roomLocked: state.door.roomLocked };
      const prevLocked = state.door.roomLocked;

      const result = runCodeInSandbox({
        code: userCode,
        readonlyContext: {
          player: { ...state.playerStats },
        },
        mutableContext: {
          door: doorOut,
        },
      });

      if (!result.ok) {
        return {
          success: false,
          logs: result.logs,
          errorMessage: result.error,
          worldChangeNotices: [],
        };
      }

      state.door.roomLocked = Boolean(doorOut.roomLocked);
      const notices: string[] = [];
      if (prevLocked && !state.door.roomLocked) {
        notices.push('カチッ……自室のドアのロックが解除された！');
      } else if (!prevLocked && state.door.roomLocked) {
        notices.push('自室のドアが再びロックされた。');
      }

      return {
        success: true,
        logs: [
          ...result.logs,
          `[DOOR] door.roomLocked = ${state.door.roomLocked}`,
        ],
        worldChangeNotices: notices,
      };
    },
  },

  {
    id: 'town_gate',
    fileName: 'town_gate.js',
    title: '北門セキュリティ',
    description: 'はじまりの広場・北門の通行許可ロジック。',
    isTutorial: false, // 本編のため目印なし
    unlockedWhen: (state) => state.hasPC && state.tutorialCompleted,
    initialCode: [
      '// town_gate.js - はじまりの広場・北門セキュリティ',
      '// 門番NPCの通行許可ロジック',
      '',
      'function evaluateGate(player, gate) {',
      '  if (player.rank == "S") {',
      '    gate.northOpen = true;',
      '  } else {',
      '    gate.northOpen = false;',
      '  }',
      '}',
      '',
      'evaluateGate(player, gate);',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      const gateOut = { northOpen: state.gate.northOpen };
      const prevOpen = state.gate.northOpen;

      const result = runCodeInSandbox({
        code: userCode,
        readonlyContext: {
          player: { ...state.playerStats },
        },
        mutableContext: {
          gate: gateOut,
        },
      });

      if (!result.ok) {
        return {
          success: false,
          logs: result.logs,
          errorMessage: result.error,
          worldChangeNotices: [],
        };
      }

      state.gate.northOpen = Boolean(gateOut.northOpen);
      const notices: string[] = [];
      if (!prevOpen && state.gate.northOpen) {
        notices.push('北門の認証ステータスが「通行許可」に書き換わった！');
      } else if (prevOpen && !state.gate.northOpen) {
        notices.push('北門の認証ステータスが「通行禁止」に戻った。');
      }

      return {
        success: true,
        logs: [
          ...result.logs,
          `[GATE] gate.northOpen = ${state.gate.northOpen}`,
        ],
        worldChangeNotices: notices,
      };
    },
  },

  {
    id: 'town_villager',
    fileName: 'town_villager.js',
    title: '住人ステータス制御',
    description: '広場にいる青年アレンの状態を管理しているスクリプト。',
    isTutorial: false, // 本編のため目印なし
    unlockedWhen: (state) => state.hasPC && state.tutorialCompleted,
    initialCode: [
      '// town_villager.js - 広場NPCステータス管理',
      '// 住人アレンの状態制御ルーチン',
      '',
      'const blessing = world.blessingActive;',
      'npc.allenCursed = !blessing;',
      'npc.allenCanSpeak = !npc.allenCursed;',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      const npcOut = {
        allenCursed: state.npcState.allenCursed,
        allenCanSpeak: state.npcState.allenCanSpeak,
      };
      const wasCursed = state.npcState.allenCursed;

      const result = runCodeInSandbox({
        code: userCode,
        readonlyContext: {
          world: { ...state.worldFlags },
        },
        mutableContext: {
          npc: npcOut,
        },
      });

      if (!result.ok) {
        return {
          success: false,
          logs: result.logs,
          errorMessage: result.error,
          worldChangeNotices: [],
        };
      }

      state.npcState.allenCursed = Boolean(npcOut.allenCursed);
      state.npcState.allenCanSpeak = Boolean(npcOut.allenCanSpeak);

      const notices: string[] = [];
      if (wasCursed && !state.npcState.allenCursed) {
        notices.push('広場の青年アレンを縛っていた呪いのフラグが解除された！');
      } else if (!state.npcState.allenCursed && !state.npcState.allenCanSpeak) {
        notices.push('アレンの呪いは解けたが、発話フラグが false のままだ。');
      } else if (state.npcState.allenCursed && state.npcState.allenCanSpeak) {
        notices.push('アレンは呪われたままだが、声だけは出るようになったようだ。');
      }

      return {
        success: true,
        logs: [
          ...result.logs,
          `[NPC] npc.allenCursed = ${state.npcState.allenCursed}`,
          `[NPC] npc.allenCanSpeak = ${state.npcState.allenCanSpeak}`,
        ],
        worldChangeNotices: notices,
      };
    },
  },

  {
    id: 'surprise_party',
    fileName: 'surprise_party.js',
    title: 'サプライズパーティー反応判定',
    description: 'サプライズパーティーで少女が驚くかどうかを判定するプログラム。',
    isTutorial: true,
    tutorialHighlightLines: [8],
    tutorialHint:
      '==は『等しい』、 !=は『等しくない』という意味を表すよ！人が驚くのは、予想していたことと実際に起きたことがどんな関係にあるときだろう。',
    unlockedWhen: (state) =>
      state.hasPC && state.surpriseParty.phase !== 'not_started',
    initialCode: [
      '// 予想していた出来事',
      'const expected = "いつも通りの日常";',
      '',
      '// 実際に起きた出来事',
      'const actual = "サプライズパーティー";',
      '',
      '// 少女の反応',
      'if (expected == actual) {',
      '  surprise();',
      '} else {',
      '  stayCalm();',
      '}',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      let surprised = false;
      let stayedCalm = false;

      const result = runCodeInSandbox({
        code: userCode,
        readonlyContext: {},
        mutableContext: {},
        apis: {
          surprise: () => {
            surprised = true;
          },
          stayCalm: () => {
            stayedCalm = true;
          },
        },
      });

      if (!result.ok) {
        return {
          success: false,
          logs: result.logs,
          errorMessage: result.error,
          worldChangeNotices: [],
        };
      }

      const notices: string[] = [];
      if (surprised) {
        state.surpriseParty.girlSurprised = true;
        state.surpriseParty.phase = 'fixed';
        notices.push('少女がサプライズに驚いた！パーティーは大成功だ！');
      } else if (stayedCalm) {
        state.surpriseParty.girlSurprised = false;
        if (state.surpriseParty.started) {
          state.surpriseParty.phase = 'party_started';
        }
      }

      return {
        success: true,
        logs: [
          ...result.logs,
          `[PARTY] girlSurprised = ${state.surpriseParty.girlSurprised}`,
        ],
        worldChangeNotices: notices,
      };
    },
  },

  {
    id: 'confession_event',
    fileName: 'confession_reaction.js',
    title: '告白の反応判定',
    description: '告白されることを予想していたかを判定し、女性の反応を切り替えるプログラム。',
    isTutorial: false,
    unlockedWhen: (state) => state.hasPC && state.confession.started,
    initialCode: [
      '// 告白されることを予想していたか',
      'const isExpected = false;',
      '',
      '// 女性の反応',
      'if (isExpected) {',
      '  surprise();',
      '} else {',
      '  stayCalm();',
      '}',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      let surprised = false;
      let stayedCalm = false;

      const result = runCodeInSandbox({
        code: userCode,
        readonlyContext: {},
        mutableContext: {},
        apis: {
          surprise: () => {
            surprised = true;
          },
          stayCalm: () => {
            stayedCalm = true;
          },
        },
      });

      if (!result.ok) {
        return {
          success: false,
          logs: result.logs,
          errorMessage: result.error,
          worldChangeNotices: [],
        };
      }

      const wasSurprised = state.confession.surprised;
      if (surprised) {
        state.confession.surprised = true;
      } else if (stayedCalm) {
        state.confession.surprised = false;
      }
      const worldChangeNotices: string[] = [];
      if (!wasSurprised && state.confession.surprised) {
        worldChangeNotices.push('告白される女性が初めての告白に驚いた！');
      } else if (wasSurprised && !state.confession.surprised) {
        worldChangeNotices.push('告白される女性の反応が元に戻った。');
      }

      return {
        success: true,
        logs: [
          ...result.logs,
          `[CONFESSION] surprised = ${state.confession.surprised}`,
        ],
        worldChangeNotices,
      };
    },
  },

  {
    id: 'resident_reactions',
    fileName: 'resident_reactions.js',
    title: '住民の反応判定',
    description: '出来事が予想通りかどうかで住宅街の住民の反応を決めるプログラム。',
    isTutorial: false,
    unlockedWhen: (state) => state.hasPC && state.overreactResidents.started,
    initialCode: [
      '// 住民の反応を決める関数',
      'function react(event, isExpected) {',
      '  if (isExpected) {',
      '    surprise(event);',
      '  } else {',
      '    stayCalm(event);',
      '  }',
      '}',
      '',
      '// 各出来事に対する住民の反応',
      'react("空が青い", true);',
      'react("水が透明", true);',
      'react("地面がある", true);',
      'react("魚が降ってくる", false);',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      if (/function\s+react\s*\(\s*event\s*,\s*!\s*isExpected\s*\)/.test(userCode)) {
        return {
          success: false,
          logs: [],
          errorMessage:
            'function reactのカッコ内は情報を受け取る部分なので、変数の前に！を付けることができない。もう一度コードを確認してみよう！',
          worldChangeNotices: [],
        };
      }

      const reactions = { ...state.overreactResidents.reactions };
      const setReaction = (event: unknown, surprised: boolean): void => {
        switch (event) {
          case '空が青い':
            reactions.skyBlue = surprised;
            break;
          case '水が透明':
            reactions.waterTransparent = surprised;
            break;
          case '地面がある':
            reactions.groundExists = surprised;
            break;
          case '魚が降ってくる':
            reactions.fishRaining = surprised;
            break;
        }
      };
      const result = runCodeInSandbox({
        code: userCode,
        readonlyContext: {},
        mutableContext: {},
        apis: {
          surprise: (event: unknown) => setReaction(event, true),
          stayCalm: (event: unknown) => setReaction(event, false),
        },
      });

      if (!result.ok) {
        return {
          success: false,
          logs: result.logs,
          errorMessage: result.error,
          worldChangeNotices: [],
        };
      }

      const wasFixed = state.overreactResidents.fixed;
      const previousReactions = state.overreactResidents.reactions;
      const reactionsChanged =
        reactions.skyBlue !== previousReactions.skyBlue ||
        reactions.waterTransparent !== previousReactions.waterTransparent ||
        reactions.groundExists !== previousReactions.groundExists ||
        reactions.fishRaining !== previousReactions.fishRaining;
      state.overreactResidents.reactions = reactions;
      state.overreactResidents.fixed =
        !reactions.skyBlue &&
        !reactions.waterTransparent &&
        !reactions.groundExists &&
        reactions.fishRaining;
      const worldChangeNotices: string[] = [];
      if (!wasFixed && state.overreactResidents.fixed) {
        worldChangeNotices.push('住宅街の住民が、予想外の出来事に驚くようになった！');
      } else if (wasFixed && !state.overreactResidents.fixed) {
        worldChangeNotices.push('住宅街の住民の反応が元に戻った。');
      } else if (reactionsChanged) {
        worldChangeNotices.push('住宅街の住民の反応が変化した！');
      }

      return {
        success: true,
        logs: [
          ...result.logs,
          `[RESIDENTS] fixed = ${state.overreactResidents.fixed}`,
          `[RESIDENTS] reactions = ${JSON.stringify(reactions)}`,
        ],
        worldChangeNotices,
      };
    },
  },

  {
    id: 'kind_guard',
    fileName: 'guard_check.js',
    title: '宝石店の警備判定',
    description: '警備員が泥棒と一般客を見分ける条件を確認するプログラム。',
    isTutorial: false,
    unlockedWhen: (state) => state.hasPC && state.kindGuard.initialDialogueSeen,
    initialCode: [
      '// 警備員の行動を決める関数',
      'function checkCustomer(person, isThief) {',
      '    if (isThief == false) {',
      '        arrest(person);',
      '    } else {',
      '        letPass(person);',
      '    }',
      '}',
      '',
      '// 各人物に対する警備員の行動',
      'checkCustomer("泥棒", true);',
      'checkCustomer("一般客", false);',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      const arrested: unknown[] = [];
      const passed: unknown[] = [];
      const result = runCodeInSandbox({
        code: userCode,
        readonlyContext: {},
        mutableContext: {},
        apis: {
          arrest: (person: unknown) => {
            arrested.push(person);
          },
          letPass: (person: unknown) => {
            passed.push(person);
          },
        },
      });

      if (!result.ok) {
        return {
          success: false,
          logs: result.logs,
          errorMessage: result.error,
          worldChangeNotices: [],
        };
      }

      const fixed = arrested.includes('泥棒') && passed.includes('一般客');
      const wasFixed = state.kindGuard.fixed;
      state.kindGuard.fixed = fixed;
      if (wasFixed !== fixed) state.kindGuard.reactionSeen = false;

      const worldChangeNotices: string[] = [];
      if (!wasFixed && fixed) {
        worldChangeNotices.push('宝石店の警備員が泥棒を捕まえ、一般客を通すようになった！');
      } else if (wasFixed && !fixed) {
        worldChangeNotices.push('宝石店の警備員の判定が元に戻った。');
      }

      return {
        success: true,
        logs: [
          ...result.logs,
          `[KIND GUARD] fixed = ${state.kindGuard.fixed}`,
        ],
        worldChangeNotices,
      };
    },
  },

  {
    id: 'final_audit',
    fileName: 'final_audit.js',
    title: '世界の最終監査',
    description: '街と浜辺のイベントが正常に解決されたかを管制室で確認するプログラム。',
    isTutorial: false,
    unlockedWhen: (state) =>
      state.hasPC &&
      state.currentMapId === 'control_room' &&
      state.surpriseParty.celebrationSeen &&
      state.confession.reactionSeen,
    initialCode: [
      '// final_audit.js - イベント動作確認の最終監査',
      'if (events.partyResolved && events.confessionResolved) {',
      '  control.auditComplete = true;',
      '}',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      const control = { auditComplete: state.controlRoom.auditComplete };
      const result = runCodeInSandbox({
        code: userCode,
        readonlyContext: {
          events: {
            partyResolved: state.surpriseParty.celebrationSeen,
            confessionResolved: state.confession.reactionSeen,
          },
        },
        mutableContext: { control },
      });

      if (!result.ok) {
        return {
          success: false,
          logs: result.logs,
          errorMessage: result.error,
          worldChangeNotices: [],
        };
      }

      const wasComplete = state.controlRoom.auditComplete;
      state.controlRoom.auditComplete = Boolean(control.auditComplete);
      return {
        success: true,
        logs: [
          ...result.logs,
          `[AUDIT] auditComplete = ${state.controlRoom.auditComplete}`,
        ],
        worldChangeNotices:
          !wasComplete && state.controlRoom.auditComplete
            ? ['世界管制室の最終監査が完了した！']
            : [],
      };
    },
  },

  {
    id: 'world_core',
    fileName: 'world_core.js',
    title: '世界コア最終プロトコル',
    description: '世界の祠に存在する中枢制御プログラム。',
    isTutorial: false, // 本編のため目印なし
    unlockedWhen: (state) =>
      state.hasPC &&
      state.tutorialCompleted &&
      (state.currentMapId === 'shrine' || state.gate.northOpen),
    initialCode: [
      '// world_core.js - 世界のコア最終プロトコル (仮本編)',
      '// 変更を適用後、祠の中央端末を調べて確定してください。',
      '',
      '// 1. 緊急脱出プロトコル',
      'if (world.escapeGateReady == true) {',
      '  core.returnToReality = true;',
      '} else {',
      '  core.returnToReality = false;',
      '}',
      '',
      '// 2. 世界修復パッチ',
      'if (world.stabilityPatch != false) {',
      '  core.worldSaved = true;',
      '} else {',
      '  core.worldSaved = false;',
      '}',
      '',
      '// 3. 安全装置 (SYSTEM GUARD)',
      'if (world.safetyLock == true) {',
      '  core.collapseTriggered = false;',
      '} else {',
      '  core.collapseTriggered = true;',
      '}',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      const coreOut = {
        returnToReality: state.core.returnToReality,
        worldSaved: state.core.worldSaved,
        collapseTriggered: state.core.collapseTriggered,
      };

      const result = runCodeInSandbox({
        code: userCode,
        readonlyContext: {
          world: {
            escapeGateReady: state.worldFlags.escapeGateReady,
            stabilityPatch: state.worldFlags.stabilityPatch,
            safetyLock: state.core.safetyLock,
          },
          player: { ...state.playerStats },
        },
        mutableContext: {
          core: coreOut,
        },
      });

      if (!result.ok) {
        return {
          success: false,
          logs: result.logs,
          errorMessage: result.error,
          worldChangeNotices: [],
        };
      }

      state.core.returnToReality = Boolean(coreOut.returnToReality);
      state.core.worldSaved = Boolean(coreOut.worldSaved);
      state.core.collapseTriggered = Boolean(coreOut.collapseTriggered);

      const notices: string[] = [];
      if (state.core.collapseTriggered) {
        notices.push('⚠ 警告: 安全装置が解除された！祠のコアが危険な赤色に明滅している…');
      } else if (state.core.returnToReality && state.core.worldSaved) {
        notices.push('脱出ゲートと世界修復パッチの両方が有効になった！祠のコアを確認しよう。');
      } else if (state.core.returnToReality) {
        notices.push('現実世界への緊急脱出プロトコルが起動準備に入った！');
      } else if (state.core.worldSaved) {
        notices.push('世界修復パッチが有効化された！祠のコアが穏やかな光を放っている。');
      }

      return {
        success: true,
        logs: [
          ...result.logs,
          `[CORE] returnToReality = ${state.core.returnToReality}`,
          `[CORE] worldSaved = ${state.core.worldSaved}`,
          `[CORE] collapseTriggered = ${state.core.collapseTriggered}`,
        ],
        worldChangeNotices: notices,
      };
    },
  },
];
