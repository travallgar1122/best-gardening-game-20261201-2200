// Sound: a tiny WebAudio synth, no files. The context starts on the first user gesture.

export function createAudio() {
  let ctx = null, master = null, noise = null, muted = false, hissCount = 0;

  function start() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.35;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    let s = 12345;
    for (let i = 0; i < d.length; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      d[i] = (s / 0x7fffffff) * 2 - 1;
    }
  }

  function tone(freq, at, dur, type = 'sine', vol = 0.5, slideTo = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function hiss(at, dur, freq, vol) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t, ((hissCount++ * 0.137) % 0.5));
    src.stop(t + dur + 0.05);
  }

  const sfx = {
    plant: () => { tone(520, 0, 0.12, 'sine', 0.5, 180); hiss(0, 0.08, 900, 0.15); },
    water: () => { hiss(0, 0.45, 2600, 0.35); hiss(0.08, 0.3, 1400, 0.2); tone(900, 0.02, 0.06, 'sine', 0.12, 1400); },
    harvest: () => { tone(784, 0, 0.25, 'triangle', 0.4); tone(1175, 0.08, 0.35, 'triangle', 0.35); },
    coin: () => { tone(1568, 0.12, 0.12, 'square', 0.12); tone(2093, 0.19, 0.3, 'square', 0.1); },
    buy: () => { tone(1320, 0, 0.1, 'square', 0.1); tone(1760, 0.06, 0.18, 'square', 0.08); },
    refill: () => { hiss(0, 0.5, 600, 0.3); tone(220, 0, 0.3, 'sine', 0.2, 440); },
    deny: () => { tone(220, 0, 0.12, 'square', 0.12, 160); },
    ripe: () => { tone(1046, 0, 0.12, 'sine', 0.15); },
    dayEnd: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.4, 'triangle', 0.3)),
    season: () => {
      [523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.25, 'square', 0.12));
      [1046, 1318].forEach((f) => tone(f, 0.4, 0.7, 'triangle', 0.3));
      tone(523, 0.4, 0.7, 'sawtooth', 0.08);
    },
    goal: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.09, 0.5, 'triangle', 0.3)),
    end: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.16, 0.8, 'triangle', 0.3)),
  };

  return {
    start,
    play: (name) => sfx[name] && sfx[name](),
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.35;
      return muted;
    },
    get muted() { return muted; },
  };
}
