export class Sound {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  init(): void {
    const resume = () => {
      if (this.ctx) this.ctx.resume();
    };
    document.addEventListener('click', resume, { once: true });
    document.addEventListener('keydown', resume, { once: true });
    document.addEventListener('touchstart', resume, { once: true });
  }

  setMuted(m: boolean): void {
    this.muted = m;
  }

  private getCtx(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    return this.ctx;
  }

  private shouldPlay(): boolean {
    return !this.muted;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'square', volume: number = 0.12): void {
    const ctx = this.getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  }

  private playSweep(startFreq: number, endFreq: number, duration: number, type: OscillatorType = 'square', volume: number = 0.12): void {
    const ctx = this.getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(endFreq, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  }

  move(): void {
    if (!this.shouldPlay()) return;
    this.playTone(300, 0.05, 'square', 0.15);
  }

  rotate(): void {
    if (!this.shouldPlay()) return;
    this.playTone(500, 0.05, 'square', 0.1);
  }

  softDrop(): void {
    if (!this.shouldPlay()) return;
    this.playTone(250, 0.04, 'square', 0.12);
  }

  hardDrop(): void {
    if (!this.shouldPlay()) return;
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(200, now);
    osc1.frequency.exponentialRampToValueAtTime(60, now + 0.15);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(400, now);
    osc2.frequency.exponentialRampToValueAtTime(120, now + 0.08);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.18);
    osc2.stop(now + 0.1);
  }

  hold(): void {
    if (!this.shouldPlay()) return;
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(500, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(750, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.12);
    osc2.stop(now + 0.12);
  }

  lineClear(lines: number): void {
    if (!this.shouldPlay()) return;
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const count = Math.min(lines, 4);
    const notes = [
      [],
      [{ freq: 400, delay: 0, dur: 0.2, sweep: 800 }],
      [{ freq: 400, delay: 0, dur: 0.1 }, { freq: 700, delay: 0.08, dur: 0.1 }],
      [{ freq: 350, delay: 0, dur: 0.08 }, { freq: 500, delay: 0.06, dur: 0.08 }, { freq: 800, delay: 0.12, dur: 0.1 }],
      [{ freq: 300, delay: 0, dur: 0.06 }, { freq: 400, delay: 0.05, dur: 0.06 }, { freq: 600, delay: 0.1, dur: 0.06 }, { freq: 900, delay: 0.15, dur: 0.15 }],
    ];

    for (const note of notes[count]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(note.freq, now);
      if ((note as any).sweep) {
        osc.frequency.linearRampToValueAtTime((note as any).sweep, now + note.dur);
      }
      const t = now + note.delay;
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + note.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + note.dur);
    }
  }

  levelUp(): void {
    if (!this.shouldPlay()) return;
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    [0, 0.08, 0.16].forEach((delay, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 400 + i * 200;
      const t = now + delay;
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  gameOver(): void {
    if (!this.shouldPlay()) return;
    this.playSweep(400, 80, 0.6, 'sawtooth', 0.1);
  }
}
