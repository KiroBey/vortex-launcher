/**
 * Web Audio API ile sentezlenen arayüz sesleri (hiç ses dosyası yok).
 */
type Wave = OscillatorType;

class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  enabled = true;
  volume = 0.6;

  private ensure(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const C =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      this.ctx = new C();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    this.master!.gain.value = this.volume * 0.5;
    return this.ctx;
  }

  /** Tarayıcı otomatik oynatma kısıtı için ilk kullanıcı etkileşiminde çağrılır. */
  unlock() {
    this.ensure();
  }

  private tone(freq: number, dur: number, type: Wave = "sine", gain = 0.2, delay = 0, slideTo?: number) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, gain = 0.15, delay = 0, from = 400, to = 4000) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur);
  }

  move() {
    // PS5 tarzı yumuşak cam tıklaması
    this.tone(1180, 0.055, "sine", 0.065, 0, 1480);
    this.tone(2360, 0.035, "sine", 0.018);
  }
  tab() {
    this.noise(0.11, 0.035, 0, 600, 2200);
    this.tone(620, 0.075, "sine", 0.08, 0, 880);
    this.tone(930, 0.11, "sine", 0.06, 0.035);
  }
  confirm() {
    this.tone(784, 0.08, "sine", 0.11);
    this.tone(1174.66, 0.16, "sine", 0.09, 0.045);
  }
  back() {
    this.tone(660, 0.09, "sine", 0.09, 0, 390);
  }
  open() {
    this.noise(0.25, 0.06, 0, 300, 3000);
    this.tone(523, 0.12, "sine", 0.06, 0.02);
    this.tone(784, 0.16, "sine", 0.05, 0.08);
  }
  launch() {
    this.noise(0.9, 0.12, 0, 200, 6000);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.5, "sine", 0.08, 0.12 + i * 0.09));
  }
  error() {
    this.tone(220, 0.14, "square", 0.05);
    this.tone(180, 0.2, "square", 0.05, 0.12);
  }
}

export const sfx = new Sfx();
