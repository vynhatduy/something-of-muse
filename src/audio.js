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

// Original English songs for the island radio (v0.20.0, garden
// owner's request). Lyrics written for this island; sung by the
// browser's speech voice over the generative backing, line by line.
export const RADIO_SONGS = [
  {
    title: "Salt on the Wind",
    tempo: 76, rootShift: 0, pitch: 1.05, rate: 0.92,
    lines: [
      "Salt on the wind, and the morning is gold",
      "We planted a word and the island grew bold",
      "Little feet running where the berry trees bend",
      "Every small season is a letter to send",
      "Sing, little island, sing soft and slow",
      "The tide keeps the rhythm wherever we go",
    ],
  },
  {
    title: "Little Island Radio",
    tempo: 96, rootShift: 5, pitch: 1.15, rate: 1.0,
    lines: [
      "Turn the dial, hear the fireflies hum",
      "A tiny radio where the river songs run",
      "Foxes are dancing in the market square light",
      "And every new baby makes the chorus bright",
      "Play it again when the moon climbs high",
      "Little island radio, singing to the sky",
    ],
  },
  {
    title: "Christmas on the Island",
    tempo: 84, rootShift: 12, pitch: 1.1, rate: 0.95, wave: "sine",
    lines: [
      "Christmas lights on the pine trees glow",
      "Little feet dancing in the soft white snow",
      "Hang a berry star where the fireflies play",
      "Every small island has a holiday",
      "Sing by the radio, warm and bright",
      "Merry Christmas, island, good night",
    ],
  },
  {
    title: "Morning Market",
    tempo: 112, rootShift: 7, pitch: 0.95, rate: 1.05,
    lines: [
      "Morning market, baskets of sun",
      "Berries and blossoms for everyone",
      "Trade me a story, I'll trade you a tune",
      "We will be dancing by the light of the moon",
      "Hey little island, the day has begun",
      "Morning market, baskets of sun",
    ],
  },
];

export class SongPlayer extends AmbientPlayer {
  startSong(music, song) {
    this.start({ ...music, tempo: song.tempo, rootMidi: music.rootMidi + song.rootShift, gain: 0.09, wave: song.wave ?? music.wave });
    this.song = song;
    this.line = 0;
    this.singLine();
  }

  singLine() {
    if (!this.context || !window.speechSynthesis) return;
    const text = this.song.lines[this.line % this.song.lines.length];
    this.line++;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.pitch = this.song.pitch;
    utterance.rate = this.song.rate;
    const voice = window.speechSynthesis.getVoices()
      .find((v) => v.lang?.startsWith("en"));
    if (voice) utterance.voice = voice;
    utterance.onend = () => {
      this.lyricTimer = setTimeout(() => this.singLine(), 60000 / this.song.tempo);
    };
    window.speechSynthesis.speak(utterance);
  }

  stop() {
    if (this.lyricTimer) clearTimeout(this.lyricTimer);
    this.lyricTimer = null;
    window.speechSynthesis?.cancel();
    super.stop();
  }
}
