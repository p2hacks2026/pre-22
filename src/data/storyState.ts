import type { GameState } from '../types/game';

/**
 * ゲーム開始時の初期状態を生成します。
 * 新しいストーリー分岐・フラグを増やす場合は、まず `src/types/game.ts` の GameState を更新し、
 * ここの初期値を設定してください。
 */
export function createInitialGameState(): GameState {
  return {
    hasPC: false,
    tutorialCompleted: false,
    currentMapId: 'room',
    inventory: ['dev_id_card', 'world_memo'],

    intro: {
      enterWorld: false,
    },

    playerStats: {
      name: '綾人',
      age: 30,
      hasMasterKey: false,
      rank: 'D',
    },

    door: {
      roomLocked: true,
    },

    worldFlags: {
      escapeGateReady: false,
      stabilityPatch: false,
    },
    surpriseParty: {
      phase: 'not_started',
      started: false,
      girlSurprised: false,
      celebrationSeen: false,
      pcOpenedForParty: false,
    },
    confession: {
      started: false,
      surprised: false,
      reactionSeen: false,
    },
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
    kindGuard: {
      started: false,
      fixed: false,
      initialDialogueSeen: false,
      reactionSeen: false,
    },
    convenienceStore: {
      initialDialogueSeen: false,
      fixed: false,
      reactionSeen: false,
    },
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

    activeEndingId: null,
  };
}
