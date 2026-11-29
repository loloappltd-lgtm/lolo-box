// LOLO KINGDOMS — AudioManager: small synthesized sound effects and a calm background tune (Web Audio, no files).
// Settings (sound, music, graphics quality) are kept per device in localStorage.
const KEY = 'lolo_kingdoms_settings';
export const settings = (() => { let s = { sound: true, music: true, quality: matchMedia('(pointer: coarse)').matches ? 'low' : 'high' }; try { Object.assign(s, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {} return s; })();
export const saveSettings = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) {} };
let ctx = null, musicGain = null, musicTimer = null;
const ac = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (ctx.state === 'suspended') ctx.resume(); return ctx; };
function tone(f, d, type = 'sine', v = 0.15, when = 0, dest) { const c = ac(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(dest || c.destination); o.start(t); o.stop(t + d + 0.05); }
const SFX = {
  click: () => tone(660, 0.08, 'triangle', 0.08),
  build: () => { tone(220, 0.12, 'square', 0.06); tone(330, 0.12, 'square', 0.06, 0.1); },
  done: () => [523, 659, 784].forEach((f, k) => tone(f, 0.18, 'triangle', 0.1, k * 0.09)),
  coin: () => { tone(988, 0.08, 'square', 0.05); tone(1319, 0.14, 'square', 0.05, 0.07); },
  level: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.3, 'triangle', 0.12, k * 0.12)),
  error: () => tone(160, 0.18, 'sawtooth', 0.06),
  // battle (soft, cartoon-like)
  hit: () => { tone(240, 0.07, 'square', 0.045); tone(150, 0.09, 'triangle', 0.06, 0.02); },
  shoot: () => { tone(900, 0.06, 'triangle', 0.04); tone(600, 0.08, 'triangle', 0.03, 0.04); },
  launch: () => { tone(180, 0.2, 'sawtooth', 0.04); tone(260, 0.15, 'triangle', 0.04, 0.1); },
  boom: () => { tone(90, 0.35, 'sine', 0.16); tone(60, 0.4, 'triangle', 0.1, 0.03); },
  horn: () => { tone(220, 0.5, 'sawtooth', 0.05); tone(277, 0.5, 'sawtooth', 0.04, 0.05); tone(330, 0.7, 'triangle', 0.05, 0.25); },
  poof: () => [784, 988, 1319].forEach((f, k) => tone(f, 0.14, 'triangle', 0.05, k * 0.05)),
};
const lastSfx = {};
export function sfx(n) { if (!settings.sound || !SFX[n]) return; const now = performance.now(); if (now - (lastSfx[n] || 0) < 70) return; lastSfx[n] = now; SFX[n](); } // the same sound at most every 70 ms
// a soft desert tune: pentatonic notes over a low drone, looped
const NOTES = [293.7, 329.6, 392, 440, 523.3, 440, 392, 329.6];
export function music(on) {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (!on || !settings.music) return; const c = ac(); if (!c) return; if (!musicGain) { musicGain = c.createGain(); musicGain.gain.value = 0.35; musicGain.connect(c.destination); }
  let k = 0; const step = () => { if (!settings.music) return; const n = NOTES[(k * 3 + (k >> 2)) % NOTES.length]; tone(n, 0.9, 'sine', 0.05, 0, musicGain); if (k % 4 === 0) tone(146.8, 2.2, 'triangle', 0.035, 0, musicGain); k++; };
  step(); musicTimer = setInterval(step, 620);
}
// browsers only allow audio after the first touch
addEventListener('pointerdown', () => { ac(); if (settings.music && !musicTimer && window.__KG && window.__KG.playing) music(true); }, { once: false, passive: true });
