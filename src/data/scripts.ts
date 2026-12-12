/**
 * PCエディタで実行できるプログラムと、各スクリプトが状態へ反映する処理を定義する。
 * プレイヤー入力は必ず CodeSandbox を通し、成功した結果だけをゲーム状態へ反映する。
 */
import { runCodeInSandbox } from '../engine/CodeSandbox';
import type {
  EditableScriptDefinition,
  GameState,
  SystemDiagnosticRow,
  SystemDiagnosticsReport,
} from '../types/game';

/** SYSTEM DIAGNOSTICS が走査する4システムと、それぞれの項目数・正常項目数。 */
const SYSTEM_DIAGNOSTIC_TARGETS = [
  { systemName: '住民の行動プログラム', total: 128, normalItems: 26 },
  { systemName: '感情制御プログラム', total: 256, normalItems: 25 },
  { systemName: 'マップ管理プログラム', total: 32, normalItems: 32 },
  { systemName: 'システム整合性', total: 128, normalItems: 31 },
] as const;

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
    id: 'convenience_store',
    fileName: 'convenience_store.js',
    title: 'コンビニの商品受け渡し',
    description: '商品を一つ渡した後、在庫に応じて受け渡しを終了するプログラム。',
    isTutorial: false,
    tutorialHint:
      'do ～ while 文は、まず do の中の処理を一度実行し、その後、while の条件式が true である間、同じ処理を繰り返すものだよ！\nまた、&& は左右の条件が両方とも true のときに、条件式全体が true になるよ！\n現在のコードでは、「商品を渡し終えている」かつ「在庫が残っている」ときに、商品を渡す処理が繰り返されるようになっている。本来、商品を渡し終えたら処理は終了するはずだね。現在の条件式に問題がないか確認してみよう！',
    unlockedWhen: (state) =>
      state.hasPC && state.convenienceStore.initialDialogueSeen,
    initialCode: [
      '// 商品の在庫数',
      'let stock = 100;',
      '',
      '// 商品を渡し終えたか',
      'let isDelivered = false;',
      '',
      'do {',
      '    giveItem();  // 商品を一つ渡す',
      '    stock--;  // 在庫を1減らす',
      '    isDelivered = true;  // 商品を渡し終えたかをtrueにする',
      '} while (isDelivered && stock > 0);',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      const deliveryCount = { value: 0 };
      const verification: Record<string, unknown> = {};
      const result = runCodeInSandbox({
        code: [
          userCode,
          '',
          'verification.stock = stock;',
          'verification.isDelivered = isDelivered;',
        ].join('\n'),
        readonlyContext: {},
        mutableContext: { verification },
        apis: {
          giveItem: () => {
            deliveryCount.value++;
            if (deliveryCount.value > 100) {
              throw new Error('商品の受け渡し回数が上限を超えました。');
            }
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

      const whileCondition = userCode.match(/\bwhile\s*\(([^)]*)\)/)?.[1] ?? '';
      const negatedDeliveryCondition =
        /(?:!\s*isDelivered\b|isDelivered\s*={2,3}\s*false)\s*&&\s*stock\s*>\s*0/.test(
          whileCondition
        );
      const wasFixed = state.convenienceStore.fixed;
      state.convenienceStore.fixed =
        negatedDeliveryCondition &&
        deliveryCount.value === 1 &&
        verification.stock === 99 &&
        verification.isDelivered === true;
      if (wasFixed !== state.convenienceStore.fixed) {
        state.convenienceStore.reactionSeen = false;
      }

      return {
        success: true,
        logs: [
          ...result.logs,
          `[CONVENIENCE STORE] giveItem() calls = ${deliveryCount.value}`,
          `[CONVENIENCE STORE] stock = ${String(verification.stock)}`,
          `[CONVENIENCE STORE] isDelivered = ${String(verification.isDelivered)}`,
          `[CONVENIENCE STORE] fixed = ${state.convenienceStore.fixed}`,
        ],
        worldChangeNotices: state.convenienceStore.fixed
          ? wasFixed
            ? []
            : ['コンビニの商品受け渡しが正常になった！']
          : [],
      };
    },
  },

  {
    // 端末から開くエラー検知スクリプト。コード内の条件式を実行し、件数を画面へ返す。
    id: 'system_diagnostics',
    fileName: 'system_diagnostics.js',
    title: 'エラー検知システム',
    description: '全システムを走査し、異常数を集計する診断プログラム。',
    isTutorial: false,
    tutorialHint:
      'このコードには、2ヵ所直すべきところがあるよ！本来はシステム内の異常を検出するコードだけど、今は調査項目が正常な場合に count が増えているよ。さらに、その後の処理では count が0の場合に異常システムとして数えられている。本来、どの条件でエラー件数や異常システム数を増やすべきか考えてみよう！',
    unlockedWhen: (state) =>
      state.hasPC &&
      state.currentMapId === 'control_room' &&
      state.controlRoom.diagnosticsStarted &&
      state.controlRoom.managementLogSeen,
    initialCode: [
      'let errorCount = 0;        // 全システムのエラー総件数',
      'let abnormalSystems = 0;  // 異常が発生しているシステムの数',
      '',
      '// 各システムの診断を行う関数',
      '// system：調査するシステムの名前',
      '// total：そのシステム内の調査項目数',
      'function checkSystem(system, total) {',
      '',
      '    let count = 0;  // 現在調査しているシステムのエラー件数',
      '',
      '    // totalの回数だけ処理を繰り返す',
      '    for (let i = 0; i < total; i++) {',
      '',
      '        // i番目の調査項目が正常かどうかを確認',
      '        // isNormalは正常ならtrue、異常ならfalseを返す',
      '        if (isNormal(system, i)) {',
      '            count++;  // countの値を1増やす',
      '        }',
      '    }',
      '',
      '    // 調査結果に応じて異常を報告する',
      '    if (count == 0) {',
      '        abnormalSystems++;   // 異常システム数を1増やす',
      '        errorCount += count; // エラー総件数にcountを加算',
      '    }',
      '}',
      '',
      '// 各システムの調査（システム名, 調査項目数）',
      'checkSystem("住民の行動プログラム", 128);',
      'checkSystem("感情制御プログラム", 256);',
      'checkSystem("マップ管理プログラム", 32);',
      'checkSystem("システム整合性", 128);',
      '',
      '// 異常システム数とエラー総件数を表示',
      'showResult(abnormalSystems, errorCount);',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      // プレイヤーが直す2つの条件式を読み取り、診断結果の集計方法を決める。
      const itemCondition = userCode.match(
        /\bif\s*\(\s*(!\s*)?isNormal\s*\(\s*system\s*,\s*i\s*\)\s*\)/
      );
      const aggregateCondition = userCode.match(
        /\bif\s*\(\s*count\s*(!==|!=|===|==)\s*0\s*\)/
      );
      if (!itemCondition || !aggregateCondition) {
        return {
          success: false,
          logs: [],
          errorMessage:
            '各調査項目の条件と、異常システムを判定する条件を確認してください。',
          worldChangeNotices: [],
        };
      }

      // 実際の走査数はsandbox内の isNormal() 呼び出しで記録する。
      const checks = new Map<
        string,
        { scanned: number; errors: number; normal: number }
      >(
        SYSTEM_DIAGNOSTIC_TARGETS.map(({ systemName }) => [
          systemName,
          { scanned: 0, errors: 0, normal: 0 },
        ])
      );
      const resultCapture = new Map<
        string,
        { abnormalSystems: number; errorCount: number }
      >();

      const result = runCodeInSandbox({
        code: userCode,
        readonlyContext: {},
        mutableContext: {},
        apis: {
          isNormal: (system: unknown, index: unknown) => {
            const target = SYSTEM_DIAGNOSTIC_TARGETS.find(
              (entry) => entry.systemName === system
            );
            if (
              !target ||
              typeof index !== 'number' ||
              !Number.isInteger(index) ||
              index < 0 ||
              index >= target.total
            ) {
              throw new Error('不明なシステム名、または調査項目です。');
            }

            const normal = index >= target.total - target.normalItems;
            const systemChecks = checks.get(target.systemName)!;
            systemChecks.scanned++;
            systemChecks[normal ? 'normal' : 'errors']++;
            return normal;
          },
          showResult: (abnormalSystems: unknown, errorCount: unknown) => {
            if (
              typeof abnormalSystems !== 'number' ||
              !Number.isInteger(abnormalSystems) ||
              typeof errorCount !== 'number' ||
              !Number.isInteger(errorCount)
            ) {
              throw new Error('診断結果の集計値が正しくありません。');
            }
            resultCapture.set('summary', { abnormalSystems, errorCount });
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
      const shownResult = resultCapture.get('summary');
      if (!shownResult) {
        return {
          success: false,
          logs: result.logs,
          errorMessage: 'showResult() が呼び出されていません。',
          worldChangeNotices: [],
        };
      }

      // 正常項目を数えているか、0件以外を異常扱いしているかを式から反映する。
      const countsErrors = Boolean(itemCondition[1]);
      const reportsNonzero = aggregateCondition[1].startsWith('!');
      const rows: SystemDiagnosticRow[] = SYSTEM_DIAGNOSTIC_TARGETS.map(
        ({ systemName, total }) => {
          const systemChecks = checks.get(systemName)!;
          const count = countsErrors
            ? systemChecks.errors
            : systemChecks.normal;
          const abnormal = reportsNonzero ? count !== 0 : count === 0;
          const errorCount = abnormal ? count : 0;
          return {
            systemName,
            scanned: systemChecks.scanned,
            total,
            errorCount,
            normalCount: total - errorCount,
            status: abnormal ? 'ERROR' : 'NORMAL',
          };
        }
      );
      const report: SystemDiagnosticsReport = {
        rows,
        scannedItems: rows.reduce((total, row) => total + row.scanned, 0),
        totalItems: SYSTEM_DIAGNOSTIC_TARGETS.reduce(
          (total, system) => total + system.total,
          0
        ),
        abnormalSystems: shownResult.abnormalSystems,
        errorCount: shownResult.errorCount,
      };
      // 430件・3システムの異常を検出できた時点で診断完了としてログ閲覧を許可する。
      const passed =
        report.abnormalSystems === 3 && report.errorCount === 430;
      const wasComplete = state.controlRoom.diagnosticsComplete;
      state.controlRoom.lastDiagnostics = report;
      state.controlRoom.diagnosticsRunCount++;
      state.controlRoom.diagnosticsComplete ||= passed;

      return {
        success: true,
        logs: [
          ...result.logs,
          `[DIAGNOSTICS] abnormalSystems = ${report.abnormalSystems}`,
          `[DIAGNOSTICS] errorCount = ${report.errorCount}`,
        ],
        worldChangeNotices: [
          passed && !wasComplete
            ? '大規模なシステム異常を検出した。管理ログを確認しよう。'
            : 'システム診断が完了した。',
        ],
        systemDiagnostics: report,
      };
    },
  },

  {
    // 先輩との会話後にだけ開く。条件式の修正を適用した結果を先輩の反応フラグへ反映する。
    id: 'senior_reaction',
    fileName: 'senior_reaction.js',
    title: '先輩の反応判定',
    description: '予想と実際の状況を比較し、先輩の反応を切り替えるプログラム。',
    isTutorial: false,
    unlockedWhen: (state) =>
      state.hasPC &&
      state.currentMapId === 'control_room' &&
      state.controlRoom.seniorCodeUnlocked,
    initialCode: [
      '// 予想していた状況',
      'const expected = "正常に動作するゲーム";',
      '',
      '// 実際の状況',
      'const actual = "430件のエラーが発生したゲーム";',
      '',
      '// 先輩の反応',
      'if (expected == actual) {',
      '    surprise();',
      '} else {',
      '    stayCalm();',
      '}',
    ].join('\n'),
    execute: (userCode: string, state: GameState) => {
      let reaction: 'surprised' | 'calm' | null = null;
      const result = runCodeInSandbox({
        code: userCode,
        readonlyContext: {},
        mutableContext: {},
        apis: {
          surprise: () => {
            reaction = 'surprised';
          },
          stayCalm: () => {
            reaction = 'calm';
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
      if (reaction === null) {
        return {
          success: false,
          logs: result.logs,
          errorMessage:
            '先輩の反応を surprise() または stayCalm() で決定してください。',
          worldChangeNotices: [],
        };
      }

      const wasSurprised = state.controlRoom.seniorSurprised;
      state.controlRoom.seniorSurprised = reaction === 'surprised';
      // 期待値と実際の値を != で比較して反応を切り替えた場合を修正済みとする。
      state.controlRoom.isSeniorFixed =
        reaction === 'surprised' &&
        /\bif\s*\(\s*expected\s*!=\s*actual\s*\)/.test(userCode);
      const worldChangeNotices: string[] = [];
      if (!wasSurprised && state.controlRoom.seniorSurprised) {
        worldChangeNotices.push('先輩の反応プログラムが修正された！');
      } else if (wasSurprised && !state.controlRoom.seniorSurprised) {
        worldChangeNotices.push('先輩の反応が元に戻った。');
      }

      return {
        success: true,
        logs: [
          ...result.logs,
          `[SENIOR] surprised = ${state.controlRoom.seniorSurprised}`,
        ],
        worldChangeNotices,
      };
    },
  },
];
