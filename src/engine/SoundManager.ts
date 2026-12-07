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

  private playSweep(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.05,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFreq),
      now + duration
    );
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public play(
    kind: 'talk' | 'pickup' | 'unlock' | 'alert' | 'glitch' | 'step' | 'open_pc'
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
    }
  }

  /**
   * 到達したエンディングごとの専用遷移効果音を再生します。
   */
  public playEnding(endingId: string): void {
    switch (endingId) {
      case 'end_collapse':
        // 不協和音グリッチと演算崩壊の重低音ドロップ
        this.playTone(185, 0.14, 'sawtooth', 0.07, 0);
        this.playTone(780, 0.07, 'square', 0.05, 0.08);
        this.playTone(165, 0.16, 'sawtooth', 0.07, 0.18);
        this.playTone(920, 0.06, 'square', 0.05, 0.28);
        this.playSweep(320, 42, 0.9, 'sawtooth', 0.07, 0.42);
        this.playSweep(190, 35, 1.1, 'square', 0.04, 0.55);
        break;

      case 'end_true_harmony':
        // 解放と達成を象徴する上昇アルペジオ＋和音
        this.playTone(523.25, 0.22, 'triangle', 0.055, 0);
        this.playTone(659.25, 0.22, 'triangle', 0.055, 0.11);
        this.playTone(783.99, 0.24, 'triangle', 0.055, 0.22);
        this.playTone(1046.5, 0.55, 'triangle', 0.06, 0.34);
        this.playTone(523.25, 0.9, 'sine', 0.04, 0.55);
        this.playTone(659.25, 0.9, 'sine', 0.04, 0.55);
        this.playTone(783.99, 0.9, 'sine', 0.04, 0.55);
        this.playTone(1174.66, 0.95, 'sine', 0.035, 0.68);
        break;

      case 'end_stay_creator':
        // 世界の安定化を象徴する穏やかなエメラルド和音
        this.playTone(392.0, 0.45, 'sine', 0.045, 0);
        this.playTone(493.88, 0.45, 'sine', 0.045, 0.16);
        this.playTone(587.33, 0.5, 'sine', 0.045, 0.32);
        this.playTone(739.99, 0.9, 'triangle', 0.04, 0.48);
        this.playTone(783.99, 1.0, 'sine', 0.04, 0.65);
        break;

      case 'end_return_reality':
        // 現実世界へ引き戻されるワープ上昇スイープ
        this.playSweep(240, 1180, 0.85, 'sine', 0.05, 0);
        this.playSweep(360, 1560, 0.75, 'triangle', 0.035, 0.18);
        this.playTone(880, 0.28, 'sine', 0.045, 0.9);
        this.playTone(1046.5, 0.55, 'sine', 0.045, 1.05);
        break;

      default:
        this.play('unlock');
        break;
    }
  }
}
