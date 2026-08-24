// Procedural WebAudio. Created lazily on first user gesture.
let ctx = null;

export function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, dur, type, vol, when = 0, wobble = 0) {
  try { if (localStorage.getItem('denturesSound') === '0') return; } catch (e) {}
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  let lfo = null, lg = null;
  if (wobble > 0) { // wavering grandma voice
    lfo = ctx.createOscillator();
    lg = ctx.createGain();
    lfo.frequency.value = 9;
    lg.gain.value = wobble;
    lfo.connect(lg);
    lg.connect(o.frequency);
    lfo.start(t0);
    lfo.stop(t0 + dur);
  }
  o.connect(g);
  g.connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur);
}

export function sfxChomp() {
  tone(180, 0.08, 'square', 0.18);
  tone(90, 0.12, 'sawtooth', 0.14, 0.05);
}
export function sfxJump() { tone(300, 0.15, 'sine', 0.15, 0, 20); tone(500, 0.1, 'sine', 0.1, 0.05); }
export function sfxCrack() {
  tone(120, 0.25, 'sawtooth', 0.3);
  tone(75, 0.4, 'square', 0.22, 0.03);
}
export function sfxNom() { tone(660, 0.07, 'triangle', 0.16); tone(880, 0.09, 'triangle', 0.14, 0.06); }
export function sfxOver() {
  [330, 290, 240, 160].forEach((f, i) => tone(f, 0.35, 'sawtooth', 0.2, i * 0.28, 12));
}
export function voice(base = 400) { // wavery grandma encouragement yell
  tone(base, 0.28, 'sawtooth', 0.09, 0, 30);
  tone(base * 1.25, 0.3, 'sawtooth', 0.08, 0.22, 35);
  tone(base * 0.9, 0.35, 'sawtooth', 0.07, 0.45, 30);
}
