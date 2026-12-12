/**
 * Web Audio API の発振音を組み合わせてゲーム効果音を生成するエンジン。
 * UI操作・移動・イベント・エンディングごとの音を外部音声ファイルなしで再生する。
 */
/**
 * Web Audio API を用いた軽量レトロ効果音マネージャ。
 * 外部音声ファイル不要で動作します（ミュート切り替え対応）。
 */
export class SoundManager {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainLevel = 0.05,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public play(
    kind:
      | 'talk'
      | 'pickup'
      | 'unlock'
      | 'alert'
      | 'glitch'
      | 'step'
      | 'open_pc'
      | 'impact'
  ): void {
    switch (kind) {
      case 'talk':
        this.playTone(520, 0.05, 'triangle', 0.04);
        break;
      case 'step':
        this.playTone(140, 0.035, 'triangle', 0.02);
        break;
      case 'pickup':
        this.playTone(523.25, 0.09, 'square', 0.05, 0);
        this.playTone(659.25, 0.09, 'square', 0.05, 0.08);
        this.playTone(783.99, 0.16, 'square', 0.05, 0.16);
        break;
      case 'unlock':
        this.playTone(440, 0.08, 'triangle', 0.06, 0);
        this.playTone(660, 0.08, 'triangle', 0.06, 0.07);
        this.playTone(880, 0.18, 'triangle', 0.06, 0.14);
        break;
      case 'open_pc':
        this.playTone(600, 0.05, 'sine', 0.04, 0);
        this.playTone(900, 0.07, 'sine', 0.04, 0.05);
        break;
      case 'alert':
        this.playTone(220, 0.12, 'sawtooth', 0.05, 0);
        this.playTone(180, 0.16, 'sawtooth', 0.05, 0.11);
        break;
      case 'glitch':
        this.playTone(130, 0.07, 'sawtooth', 0.07, 0);
        this.playTone(740, 0.05, 'square', 0.05, 0.05);
        this.playTone(95, 0.18, 'sawtooth', 0.07, 0.1);
        break;
      case 'impact':
        this.playTone(92, 0.28, 'triangle', 0.1);
        this.playTone(58, 0.34, 'sawtooth', 0.035, 0.01);
        break;
    }
  }

  /**
   * 到達したエンディングごとの専用遷移効果音を再生します。
   */
  public playEnding(endingId: string): void {
    switch (endingId) {
      case 'end1_surprised':
        this.playTone(392, 0.14, 'triangle', 0.06, 0);
        this.playTone(784, 0.12, 'square', 0.05, 0.1);
        this.playTone(1046.5, 0.32, 'triangle', 0.06, 0.2);
        break;
      case 'end2_unfazed':
        this.playTone(523.25, 0.12, 'sine', 0.04, 0);
        this.playTone(523.25, 0.16, 'sine', 0.03, 0.16);
        break;
      case 'end3_complete_game':
        this.playTone(392, 0.12, 'triangle', 0.05, 0);
        this.playTone(523.25, 0.12, 'triangle', 0.05, 0.12);
        this.playTone(659.25, 0.24, 'triangle', 0.06, 0.24);
        break;
      case 'end4_unresolved':
        this.playTone(220, 0.12, 'sawtooth', 0.045, 0);
        this.playTone(196, 0.16, 'sawtooth', 0.04, 0.14);
        break;

      default:
        this.play('unlock');
        break;
    }
  }
}
