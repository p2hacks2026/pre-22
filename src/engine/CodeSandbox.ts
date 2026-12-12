/**
 * プレイヤー記述コードの実行環境を限定し、ログと実行結果を返すエンジン補助。
 * 読み取り専用データの凍結と、許可したAPI・状態だけを引数として渡す仕組みを担う。
 */
/**
 * プレイヤーがPC上で編集したJavaScriptコードを安全に実行するためのサンドボックス。
 * - window / document などの危険なグローバルへのアクセスを遮断
 * - 読み取り専用オブジェクト（player, world など）への直接代入を検出し、演算子書き換えを促す
 * - console.log の出力と構文・実行時エラーをターミナル表示用に整形して返す
 */

export interface SandboxRunOptions {
  code: string;
  /** 読み取り専用コンテキスト（Object.freeze される） */
  readonlyContext: Record<string, Record<string, unknown>>;
  /** 書き換え・出力用コンテキスト（スクリプトの結果を受け取る） */
  mutableContext: Record<string, Record<string, unknown>>;
  /** boot() などのカスタムAPI */
  apis?: Record<string, (...args: unknown[]) => void>;
}

export interface SandboxRunOutput {
  ok: boolean;
  logs: string[];
  error?: string;
}

const FORBIDDEN_IDENTIFIERS = [
  'window',
  'document',
  'globalThis',
  'self',
  'fetch',
  'XMLHttpRequest',
  'localStorage',
  'sessionStorage',
  'Function',
  'eval',
  'importScripts',
];

/** 読み取り専用コンテキストを深く凍結し、ネストした値の書き換えも防ぐ。 */
function deepFreeze<T extends Record<string, unknown>>(obj: T): T {
  Object.freeze(obj);
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val && typeof val === 'object' && !Object.isFrozen(val)) {
      deepFreeze(val as Record<string, unknown>);
    }
  }
  return obj;
}

/**
 * プレイヤーコードを限定された引数だけを持つ関数として実行し、ログとエラーを返す。
 * ブラウザーのグローバル識別子は実行前に拒否し、読み取り専用データは複製して凍結する。
 */
export function runCodeInSandbox(options: SandboxRunOptions): SandboxRunOutput {
  const logs: string[] = [];

  // 空入力や禁止識別子は実行前に失敗として返し、ゲーム状態へ処理を進めない。
  if (!options.code.trim()) {
    return {
      ok: false,
      logs,
      error: 'コードが空です。処理内容を記述してください。',
    };
  }

  // 外部ページやブラウザー状態へ到達できる識別子を、コード実行より前に遮断する。
  for (const forbidden of FORBIDDEN_IDENTIFIERS) {
    const pattern = new RegExp(`\\b${forbidden}\\b`);
    if (pattern.test(options.code)) {
      return {
        ok: false,
        logs,
        error: `セキュリティ制約: "${forbidden}" はこの端末からは参照できません。`,
      };
    }
  }

  const sandboxConsole = {
    log: (...args: unknown[]) => {
      logs.push(
        args
          .map((arg) =>
            typeof arg === 'object' && arg !== null
              ? JSON.stringify(arg)
              : String(arg)
          )
          .join(' ')
      );
    },
    warn: (...args: unknown[]) => {
      logs.push('[WARN] ' + args.map(String).join(' '));
    },
    error: (...args: unknown[]) => {
      logs.push('[ERR] ' + args.map(String).join(' '));
    },
  };

  // スクリプトが利用できる名前と値を明示し、暗黙のグローバル参照に頼らせない。
  const frozenEntries = Object.entries(options.readonlyContext).map(
    ([key, val]) => [key, deepFreeze(structuredClone(val))] as const
  );

  const paramNames: string[] = [
    'console',
    ...frozenEntries.map(([k]) => k),
    ...Object.keys(options.mutableContext),
    ...Object.keys(options.apis ?? {}),
  ];

  const paramValues: unknown[] = [
    sandboxConsole,
    ...frozenEntries.map(([, v]) => v),
    ...Object.values(options.mutableContext),
    ...Object.values(options.apis ?? {}),
  ];

  try {
    const fn = new Function(
      ...paramNames,
      `"use strict";\n${options.code}`
    );
    fn(...paramValues);
    return { ok: true, logs };
  } catch (err) {
    if (err instanceof TypeError && err.message.includes('read only property')) {
      return {
        ok: false,
        logs,
        error:
          '読み取り専用のステータス値は直接書き換えられません。条件式や「!」「!=」「==」などの演算子を書き換えてください。',
      };
    }
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      logs,
      error: `実行エラー: ${message}`,
    };
  }
}
