// Generative ambient music, played with the Web Audio API.
//
// Each world carries its own scale, tempo and 16-step motif (see world.js).
// The player loops the motif as soft plucks over a slow pad chord, through
// a feedback delay for space. No audio files, no samples: the island sings
// with arithmetic.

const midiToFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

export class AmbientPlayer {
  constructor() {
    this.context = null;
    this.timer = null;
    this.step = 0;
  }

  get playing() {
    return this.context !== null;
  }

  start(music) {
    this.stop();
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.context = ctx;
    this.music = music;
    this.step = 0;

    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);

    // A gentle echo so single notes feel like they cross water.
    this.delay = ctx.createDelay(1);
    this.delay.delayTime.value = 60 / music.tempo / 2;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.32;
    const wet = ctx.createGain();
    wet.gain.value = 0.25;
    this.delay.connect(feedback).connect(this.delay);
    this.delay.connect(wet).connect(this.master);

    this.playPad();
    const stepMs = (60 / music.tempo / 2) * 1000;
    this.timer = setInterval(() => this.playStep(), stepMs);
    this.playStep();
  }

  noteMidi(degree) {
    const { rootMidi, scale } = this.music;
    const octave = Math.floor(degree / scale.length);
    return rootMidi + 12 + scale[degree % scale.length] + octave * 12;
  }

  playStep() {
    const ctx = this.context;
    if (!ctx) return;
    const degree = this.music.motif[this.step % this.music.motif.length];
    this.step++;
    if (this.step % 32 === 0) this.playPad();
    if (degree === null) return;

    const osc = ctx.createOscillator();
    osc.type = this.music.wave ?? "triangle";
    osc.frequency.value = midiToFreq(this.noteMidi(degree));
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this.music.gain ?? 0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
    osc.connect(gain);
    gain.connect(this.master);
    gain.connect(this.delay);
    osc.start(now);
    osc.stop(now + 1.7);
  }

  playPad() {
    const ctx = this.context;
    if (!ctx) return;
    const { rootMidi, scale } = this.music;
    const chord = [rootMidi, rootMidi + scale[2], rootMidi + 7, rootMidi + 12];
    const now = ctx.currentTime;
    const barSeconds = (60 / this.music.tempo) * 8;
    for (const midi of chord) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = midiToFreq(midi);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.045, now + barSeconds * 0.3);
      gain.gain.linearRampToValueAtTime(0, now + barSeconds);
      osc.connect(gain).connect(this.master);
      osc.start(now);
      osc.stop(now + barSeconds + 0.1);
    }
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.context) {
      const ctx = this.context;
      this.context = null;
      ctx.close().catch(() => {});
    }
  }
}
