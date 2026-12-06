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
      name: '健一',
      age: 30,
      hasMasterKey: false,
      rank: 'D',
    },

    door: {
      roomLocked: true,
    },

    gate: {
      northOpen: false,
    },

    worldFlags: {
      blessingActive: false,
      escapeGateReady: false,
      stabilityPatch: false,
    },

    npcState: {
      allenCursed: true,
      allenCanSpeak: false,
      allenThanked: false,
    },

    core: {
      safetyLock: true,
      returnToReality: false,
      worldSaved: false,
      collapseTriggered: false,
    },

    activeEndingId: null,
  };
}
