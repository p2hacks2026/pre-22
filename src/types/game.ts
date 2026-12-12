/**
 * ゲーム全体の型定義
 * VSCode上での補完・検証を効かせるため、ゲーム状態・マップ・スクリプト・会話・エンディングの型をここに集約しています。
 */

export type Direction = 'up' | 'down' | 'left' | 'right';

export type ScreenMode =
  | 'title'
  | 'intro'
  | 'playing'
  | 'ending';

/**
 * プレイヤーの現在位置と向き
 */
export interface PlayerPosition {
  mapId: string;
  /** ピクセル単位のワールドX座標 */
  x: number;
  /** ピクセル単位のワールドY座標 */
  y: number;
  dir: Direction;
}

/**
 * ゲーム世界の全状態（ストーリー分岐・コード書き換え結果・進行フラグ）
 * 新しいストーリー要素を追加したい場合は、ここにフィールドを追加してください。
 */
export interface GameState {
  // === 進行・システムフラグ ===
  hasPC: boolean;
  tutorialCompleted: boolean;
  currentMapId: string;
  inventory: string[];

  // === イントロ（現実世界） ===
  intro: {
    enterWorld: boolean;
  };

  // === チュートリアル（自室） ===
  playerStats: {
    name: string;
    age: number;
    hasMasterKey: boolean;
    rank: string;
  };
  door: {
    roomLocked: boolean;
  };

  // === 本編（はじまりの広場〜世界管制室） ===
  worldFlags: {
    escapeGateReady: boolean;
    stabilityPatch: boolean;
  };
  surpriseParty: {
    phase: 'not_started' | 'party_started' | 'fixed' | 'completed';
    started: boolean;
    girlSurprised: boolean;
    celebrationSeen: boolean;
    pcOpenedForParty: boolean;
  };
  confession: {
    started: boolean;
    surprised: boolean;
    reactionSeen: boolean;
  };
  overreactResidents: {
    started: boolean;
    fixed: boolean;
    reactionSeen: boolean;
    reactions: {
      skyBlue: boolean;
      waterTransparent: boolean;
      groundExists: boolean;
      fishRaining: boolean;
    };
  };
  kindGuard: {
    started: boolean;
    fixed: boolean;
    initialDialogueSeen: boolean;
    reactionSeen: boolean;
  };
  convenienceStore: {
    initialDialogueSeen: boolean;
    fixed: boolean;
    reactionSeen: boolean;
  };
  controlRoom: {
    hasHint: boolean;
    diagnosticsStarted: boolean;
    diagnosticsRunCount: number;
    lastDiagnostics: SystemDiagnosticsReport | null;
    diagnosticsComplete: boolean;
    managementLogSeen: boolean;
    seniorAvailable: boolean;
    seniorCodeUnlocked: boolean;
    seniorScriptOpened: boolean;
    seniorDecisionMade: boolean;
    isSeniorFixed: boolean;
    seniorSurprised: boolean;
  };

  // === エンディング到達状態 ===
  activeEndingId: string | null;
}

/**
 * アイテム定義
 */
export interface ItemDefinition {
  id: string;
  name: string;
  icon: string;
  category: 'key_item' | 'memo' | 'tool';
  description: string;
}

/**
 * マップ上のタイル種別
 */
export type TileKind =
  | 'void'
  | 'floor_wood'
  | 'floor_rug'
  | 'wall_room'
  | 'door_room'
  | 'bed'
  | 'desk'
  | 'bookshelf'
  | 'grass'
  | 'path'
  | 'water'
  | 'tree'
  | 'wall_stone'
  | 'gate_north'
  | 'management_terminal'
  | 'server_rack'
  | 'control_door'
  | 'flower'
  | 'control_floor'
  | 'signpost'
  | 'table'
  | 'potted_plant'
  | 'birthday_cake'
  | 'house_front'
  | 'house_door'
  | 'sand'
  | 'shoreline'
  | 'residential_gate'
  | 'beach_gate'
  | 'jewelry_gate'
  | 'jewelry_wall'
  | 'jewelry_showcase';

export interface TileLegendEntry {
  kind: TileKind;
  solid: boolean;
}

/**
 * マップ上のNPC定義
 */
export interface NpcDefinition {
  id: string;
  name: string;
  /** タイル座標X */
  tx: number;
  /** タイル座標Y */
  ty: number;
  dir: Direction;
  spriteId: string;
  dialogueId: string;
  /** 表示条件（省略時は常に表示） */
  visibleWhen?: (state: GameState) => boolean;
}

/**
 * マップ上の調べられるオブジェクト（Enterで調べる）
 */
export interface InteractableDefinition {
  id: string;
  /** タイル座標X */
  tx: number;
  /** タイル座標Y */
  ty: number;
  label: string;
  onInteract: (state: GameState) => InteractionResult;
}

/**
 * マップ遷移ポイント（踏むか調べることで別マップへ移動）
 */
export interface WarpDefinition {
  id: string;
  tx: number;
  ty: number;
  targetMapId: string;
  targetTx: number;
  targetTy: number;
  targetDir: Direction;
  /** trueの場合、Enterで調べた時のみ移動。falseなら踏むだけで移動 */
  requireEnter?: boolean;
  /** 移動可能条件（falseを返すとblockedMessageを表示） */
  canWarp?: (state: GameState) => boolean;
  blockedMessage?: string;
  onWarp?: (state: GameState) => void;
}

/**
 * マップ定義
 */
export interface MapDefinition {
  id: string;
  name: string;
  subtitle: string;
  /** 文字グリッド形式のマップデータ（1行＝横一列） */
  layout: string[];
  legend: Record<string, TileLegendEntry>;
  npcs: NpcDefinition[];
  interactables: InteractableDefinition[];
  warps: WarpDefinition[];
  ambientColor?: string;
}

/**
 * 会話・イベントの1ページ分
 */
export interface DialogueLine {
  speaker?: string;
  text: string;
  portraitId?: string;
  portraitPos?: 'left' | 'right';
  clearPortraits?: boolean;
}

export interface DialogueChoice {
  label: string;
  action: (state: GameState) => InteractionResult;
}

export interface InteractionResult {
  lines: DialogueLine[];
  /** 会話終了時にアプリ側でシーン遷移などを行う場合の識別子 */
  eventId?: string;
  /** 会話の後に状態を更新するコールバック */
  effect?: (state: GameState) => void;
  /** 選択肢を表示する場合 */
  choices?: DialogueChoice[];
  /** 会話後に特定のエンディングへ遷移する場合 */
  triggerEndingId?: string;
  /** 効果音の種類 */
  sfx?: 'talk' | 'pickup' | 'unlock' | 'alert' | 'glitch';
}

/**
 * PC（またはイントロ画面）でプレイヤーが編集するプログラム定義
 */
export interface EditableScriptDefinition {
  id: string;
  fileName: string;
  title: string;
  description: string;
  /** trueならチュートリアル用の目印（ハイライト行やガイド表示）を有効にする */
  isTutorial: boolean;
  /** チュートリアル時に強調表示する1始まりの行番号（本編では無視/未設定） */
  tutorialHighlightLines?: number[];
  /** チュートリアル時にエディタ上部に表示するヒント */
  tutorialHint?: string;
  /** このスクリプトがPCに表示される条件 */
  unlockedWhen: (state: GameState) => boolean;
  /** 初期コード */
  initialCode: string;
  /** 実行対象となる関数名または実行モード */
  execute: (userCode: string, state: GameState) => ScriptExecutionResult;
}

export interface ScriptExecutionResult {
  success: boolean;
  logs: string[];
  errorMessage?: string;
  /** 変更された重要な変化メッセージ（UI通知用） */
  worldChangeNotices: string[];
  systemDiagnostics?: SystemDiagnosticsReport;
  /** 即時エンディング発動が必要な場合 */
  triggerEndingId?: string;
}

export interface SystemDiagnosticRow {
  systemName: string;
  scanned: number;
  total: number;
  errorCount: number;
  normalCount: number;
  status: 'NORMAL' | 'ERROR';
}

export interface SystemDiagnosticsReport {
  rows: SystemDiagnosticRow[];
  scannedItems: number;
  totalItems: number;
  abnormalSystems: number;
  errorCount: number;
}

/**
 * エンディング定義
 */
export interface EndingDefinition {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  themeColor: string;
  portraitId?: string;
  /** どの条件で到達するか（優先度順に評価） */
  condition: (state: GameState) => boolean;
  getEpilogue: (state: GameState) => string[];
}
