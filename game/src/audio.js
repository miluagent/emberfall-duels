// Tiny synthesized sound effects with WebAudio: no audio files needed.
let ctx = null;
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  try {
    const a = ac(); const o = a.createOscillator(); const g = a.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), a.currentTime + dur);
    g.gain.setValueAtTime(gain, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch { /* sound is optional */ }
}
export const sfx = {
  play: () => { tone(520, 0.12, 'triangle', 0.1, 240); },
  hit: () => { tone(160, 0.16, 'square', 0.08, -80); },
  hero: () => { tone(110, 0.3, 'sawtooth', 0.1, -50); },
  heal: () => { tone(660, 0.25, 'sine', 0.08, 220); },
  death: () => { tone(300, 0.3, 'triangle', 0.09, -220); },
  win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.12), i * 140)); },
  lose: () => { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.1), i * 170)); },
  select: () => { tone(880, 0.06, 'sine', 0.05); },
};
