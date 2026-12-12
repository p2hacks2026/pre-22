/*
 * GameStateの初期値を一元管理し、タイトル開始時とリスタート時の状態を揃える。
 * game.tsの型定義にある進行フラグ・各イベント状態・プレイヤー情報をここで初期化する。
 * NPCや端末の会話分岐はこれらの値を参照し、イベントの開始・調査・修正・反応確認を進める。
 * エンディング判定も街と管制室の状態を組み合わせるため、追加フラグは必ず初期値を持たせる。
 */

// ========================================== 初期状態の生成
import type { GameState } from '../types/game';

/**
 * ゲーム開始時の初期状態を生成します。
 * 新しいストーリー分岐・フラグを増やす場合は、まず `src/types/game.ts` の GameState を更新し、
 * ここの初期値を設定してください。
 */
export function createInitialGameState(): GameState {
  return {
    // 操作チュートリアルや所持品など、ゲーム全体で共有する基礎状態。
    hasPC: false,
    tutorialCompleted: false,
    currentMapId: 'room',
    inventory: ['dev_id_card', 'world_memo'],

    intro: {
      // 導入イベントの進行状態。
      enterWorld: false,
    },

    // 主人公の表示名・能力・ゲーム進行上の属性。
    playerStats: {
      name: '綾人',
      age: 30,
      hasMasterKey: false,
      rank: 'D',
    },

    // 最初の部屋から外へ出るまでのゲート条件。
    door: {
      roomLocked: true,
    },

    // 物語全体に影響する共通フラグ。個別イベント状態とは分けて管理する。
    worldFlags: {
      escapeGateReady: false,
      stabilityPatch: false,
    },
    // サプライズパーティーの段階と、開始・驚き・祝賀確認を管理する。
    // phaseはイベントの進行段階、各booleanは特定の出来事を一度だけ記録するための状態。
    surpriseParty: {
      phase: 'not_started',
      started: false,
      girlSurprised: false,
      celebrationSeen: false,
      pcOpenedForParty: false,
    },
    // 告白イベントの開始、驚きの発生、リアクション確認を区別して記録する。
    confession: {
      started: false,
      surprised: false,
      reactionSeen: false,
    },
    // 住民の過剰反応を修正するイベント。個別の反応設定と修正後の確認状態を保持する。
    overreactResidents: {
      started: false,
      fixed: false,
      reactionSeen: false,
      reactions: {
        skyBlue: true,
        waterTransparent: true,
        groundExists: true,
        fishRaining: false,
      },
    },
    // 門番イベントの開始・初回会話・コード修正・反応確認を段階別に管理する。
    kindGuard: {
      started: false,
      fixed: false,
      initialDialogueSeen: false,
      reactionSeen: false,
    },
    // 店員イベントの初回会話・コード修正・反応確認を管理する。
    convenienceStore: {
      initialDialogueSeen: false,
      fixed: false,
      reactionSeen: false,
    },
    // 管制室イベントの調査から先輩との最終選択までを管理する。
    // 診断の開始・実行結果・ログ確認が先輩の出現とコード修正可否につながる。
    controlRoom: {
      hasHint: false,
      diagnosticsStarted: false,
      diagnosticsRunCount: 0,
      lastDiagnostics: null,
      diagnosticsComplete: false,
      managementLogSeen: false,
      seniorAvailable: false,
      seniorCodeUnlocked: false,
      seniorScriptOpened: false,
      seniorDecisionMade: false,
      isSeniorFixed: false,
      seniorSurprised: false,
    },

    // END1〜END4の判定結果を保持する。開始時点では未到達なのでnull。
    activeEndingId: null,
  };
}
