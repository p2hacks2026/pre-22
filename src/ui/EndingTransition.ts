/**
 * エンディング本編へ切り替わる前の全画面演出を管理するUI。
 * エンド別の色・粒子・診断ログを重ね、時間経過後に結果カードへ引き継ぐ。
 */
import { ENDINGS } from '../data/endings';
import type { GameState } from '../types/game';

export type EndingTransitionVariant =
  | 'surprise'
  | 'quiet'
  | 'completion'
  | 'unresolved';

export interface EndingTransitionConfig {
  variant: EndingTransitionVariant;
  emblem: string;
  accentColor: string;
  durationMs: number;
  fadeOutMs: number;
  particleTokens: string[];
  particleCount: number;
  statusLines: string[];
  getCaption: (state: GameState) => string;
}

/** 各エンディングの色、演出時間、表示ログ、粒子文字をまとめた定義。 */
export const ENDING_TRANSITION_CONFIGS: Record<string, EndingTransitionConfig> =
  {
    end1_surprised: {
      variant: 'surprise',
      emblem: '!?!!',
      accentColor: '#f97316',
      durationMs: 2400,
      fadeOutMs: 460,
      particleTokens: ['!', '!?', 'びっくり', '430', 'ERR'],
      particleCount: 22,
      statusLines: [
        'SYSTEM DIAGNOSTICS: 430 ERRORS',
        'ROOT CAUSE: replaceAll("!", "")',
        'SENIOR_REACTION: SURPRISED',
      ],
      getCaption: () =>
        '原因を突き止め、先輩もようやく驚いた——。',
    },
    end2_unfazed: {
      variant: 'quiet',
      emblem: '…',
      accentColor: '#38bdf8',
      durationMs: 2200,
      fadeOutMs: 460,
      particleTokens: ['…', '430', '==', '平常運転'],
      particleCount: 18,
      statusLines: [
        'TOWN_SYSTEMS: ALL FIXED',
        'SENIOR_REACTION: CALM',
        'DEBUG_DECISION: SKIPPED',
      ],
      getCaption: () => '先輩は、今日も驚かなかった。',
    },
    end3_complete_game: {
      variant: 'completion',
      emblem: 'RELEASE',
      accentColor: '#a78bfa',
      durationMs: 2300,
      fadeOutMs: 460,
      particleTokens: ['BUILD', '430', 'READY', '発売'],
      particleCount: 20,
      statusLines: [
        'SENIOR_REACTION: SURPRISED',
        'TOWN_SYSTEMS: ISSUES REMAIN',
        'GAME_STATUS: "COMPLETE"',
      ],
      getCaption: () => '不具合は、ゲームの個性になった。',
    },
    end4_unresolved: {
      variant: 'unresolved',
      emblem: '?!',
      accentColor: '#f43f5e',
      durationMs: 2300,
      fadeOutMs: 460,
      particleTokens: ['430', 'TODO', 'ERROR', 'お悩み'],
      particleCount: 20,
      statusLines: [
        'TOWN_SYSTEMS: ISSUES REMAIN',
        'SENIOR_REACTION: CALM',
        'DEBUG_QUEUE: NOT EMPTY',
      ],
      getCaption: () => '街にも、先輩にも、課題が残っている。',
    },
  };

export function getEndingTransitionConfig(
  endingId: string
): EndingTransitionConfig {
  // 未登録IDでも遷移演出を止めず、既存END1の安全な設定へフォールバックする。
  return (
    ENDING_TRANSITION_CONFIGS[endingId] ??
    ENDING_TRANSITION_CONFIGS.end1_surprised
  );
}

/**
 * エンディング画面へ遷移する直前に再生される、各エンド専用の全画面演出コンポーネント。
 */
export class EndingTransition {
  public readonly root: HTMLElement;
  private backdropEl: HTMLElement;
  private particlesEl: HTMLElement;
  private centerEl: HTMLElement;
  private emblemEl: HTMLElement;
  private codeEl: HTMLElement;
  private logsEl: HTMLElement;
  private captionEl: HTMLElement;
  private curtainEl: HTMLElement;

  private timers: number[] = [];
  private playing = false;

  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'ending-transition hidden';

    this.backdropEl = document.createElement('div');
    this.backdropEl.className = 'ending-tx-backdrop';

    this.particlesEl = document.createElement('div');
    this.particlesEl.className = 'ending-tx-particles';

    this.centerEl = document.createElement('div');
    this.centerEl.className = 'ending-tx-center';

    this.emblemEl = document.createElement('div');
    this.emblemEl.className = 'ending-tx-emblem';

    this.codeEl = document.createElement('div');
    this.codeEl.className = 'ending-tx-code';

    this.logsEl = document.createElement('div');
    this.logsEl.className = 'ending-tx-logs';

    this.captionEl = document.createElement('p');
    this.captionEl.className = 'ending-tx-caption';

    this.centerEl.append(
      this.emblemEl,
      this.codeEl,
      this.logsEl,
      this.captionEl
    );

    this.curtainEl = document.createElement('div');
    this.curtainEl.className = 'ending-tx-curtain';

    this.root.append(
      this.backdropEl,
      this.particlesEl,
      this.centerEl,
      this.curtainEl
    );
  }

  public get isPlaying(): boolean {
    return this.playing;
  }

  /** 画面全面の演出を開始し、完了後にエンディング本文を表示する。 */
  public play(
    endingId: string,
    state: GameState,
    onComplete: () => void
  ): void {
    this.cancel();

    const config = getEndingTransitionConfig(endingId);
    const ending = ENDINGS.find((e) => e.id === endingId);
    this.playing = true;

    this.root.dataset.ending = endingId;
    this.root.dataset.variant = config.variant;
    this.root.style.setProperty('--tx-accent', config.accentColor);
    this.root.classList.remove('hidden', 'is-curtain', 'is-leaving');

    this.emblemEl.textContent = config.emblem;
    this.codeEl.textContent = ending?.code ?? endingId.toUpperCase();
    this.captionEl.textContent = config.getCaption(state);

    // 背景・粒子・中央の印とログを組み立て、設定された時間で幕とフェードを進める。
    this.populateParticles(config);
    this.scheduleLogs(config);

    // アニメーションを確実に先頭から再生するため強制リフロー
    void this.root.offsetWidth;

    const curtainLeadMs = Math.max(400, config.durationMs - 450);
    this.scheduleTimer(() => {
      this.root.classList.add('is-curtain');
    }, curtainLeadMs);

    this.scheduleTimer(() => {
      this.playing = false;
      onComplete();
      this.root.classList.add('is-leaving');
      this.scheduleTimer(() => {
        this.root.classList.add('hidden');
        this.root.classList.remove('is-curtain', 'is-leaving');
        this.particlesEl.innerHTML = '';
        this.logsEl.innerHTML = '';
      }, config.fadeOutMs);
    }, config.durationMs);
  }

  /** 表示タイマーを解除し、演出DOMを次回再生可能な状態へ戻す。 */
  public cancel(): void {
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
    this.playing = false;
    this.root.classList.add('hidden');
    this.root.classList.remove('is-curtain', 'is-leaving');
    this.particlesEl.innerHTML = '';
    this.logsEl.innerHTML = '';
  }

  private scheduleTimer(fn: () => void, delayMs: number): void {
    const id = window.setTimeout(fn, delayMs);
    this.timers.push(id);
  }

  private populateParticles(config: EndingTransitionConfig): void {
    this.particlesEl.innerHTML = '';
    for (let i = 0; i < config.particleCount; i++) {
      const span = document.createElement('span');
      span.className = 'ending-tx-particle';
      span.textContent =
        config.particleTokens[i % config.particleTokens.length];

      // 決定的な擬似配置で毎回バラつきのある美しい軌道を生成
      const xPct = ((i * 37 + 13) % 92) + 4;
      const yPct = ((i * 53 + 19) % 84) + 8;
      const delay = ((i % 7) * 0.14).toFixed(2);
      const dur = (1.35 + (i % 5) * 0.25).toFixed(2);
      const driftX = ((i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 14)).toFixed(0);
      const angle = ((i * 41) % 360).toFixed(0);

      span.style.setProperty('--px', `${xPct}%`);
      span.style.setProperty('--py', `${yPct}%`);
      span.style.setProperty('--p-delay', `${delay}s`);
      span.style.setProperty('--p-dur', `${dur}s`);
      span.style.setProperty('--p-dx', `${driftX}px`);
      span.style.setProperty('--p-angle', `${angle}deg`);

      this.particlesEl.appendChild(span);
    }
  }

  /** ステータス行を段階表示して、エンド固有の診断ログを演出に重ねる。 */
  private scheduleLogs(config: EndingTransitionConfig): void {
    this.logsEl.innerHTML = '';
    const lineCount = config.statusLines.length;
    const stepMs = Math.floor(
      Math.max(260, (config.durationMs - 850) / Math.max(1, lineCount))
    );

    config.statusLines.forEach((text, index) => {
      const lineEl = document.createElement('div');
      lineEl.className = 'ending-tx-log-line';
      if (index === lineCount - 1) {
        lineEl.classList.add('is-final');
      }
      lineEl.textContent = `> ${text}`;
      this.logsEl.appendChild(lineEl);

      this.scheduleTimer(() => {
        lineEl.classList.add('visible');
      }, 160 + index * stepMs);
    });
  }
}
