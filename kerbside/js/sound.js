// Kerbside: rain, a low city hum and a slow bass line, all made on the spot.
let c = null, master, rainGain, next = 0, step = 0, on = true, timer = 0;
const BASS = [36, 0, 36, 0, 43, 0, 0, 41, 36, 0, 36, 39, 0, 34, 0, 0], hz = n => 440 * 2 ** ((n - 69) / 12);
function noise() { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
let nb;
export function start() {
  if (c) { c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; c = new A(); master = c.createGain(); master.gain.value = on ? .5 : 0; master.connect(c.destination); nb = noise();
  const r = c.createBufferSource(), f = c.createBiquadFilter(); r.buffer = nb; r.loop = true; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .4; rainGain = c.createGain(); rainGain.gain.value = .06; r.connect(f).connect(rainGain).connect(master); r.start();
  for (const [h, g] of [[49, .05], [73.7, .025]]) { const o = c.createOscillator(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.value = h; const l = c.createBiquadFilter(); l.frequency.value = 170; a.gain.value = g; o.connect(l).connect(a).connect(master); o.start(); }
  next = c.currentTime + .2; timer = setInterval(tick, 90);
}
function tone(t, f, d, g, type, cut) { const o = c.createOscillator(), a = c.createGain(), l = c.createBiquadFilter(); o.type = type; o.frequency.value = f; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(90, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(l).connect(a).connect(master); o.start(t); o.stop(t + d + .05); }
function tss(t, d, g, f) { const s = c.createBufferSource(), a = c.createGain(), l = c.createBiquadFilter(); s.buffer = nb; l.type = 'highpass'; l.frequency.value = f; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(l).connect(a).connect(master); s.start(t, Math.random()); s.stop(t + d + .02); }
function tick() { if (document.hidden) { next = c.currentTime + .2; return; } while (next < c.currentTime + .25) { const n = BASS[step % 16]; if (n) tone(next, hz(n), .42, .2, 'sawtooth', 620); if (step % 8 === 0) tone(next, 52, .2, .34, 'sine', 400); if (step % 8 === 4) tss(next, .13, .06, 1800); if (step % 2) tss(next, .035, .022, 7000); if (step % 64 === 48) for (const k of [60, 63, 67]) tone(next, hz(k), 2.2, .035, 'sawtooth', 1500); step++; next += .172; } }
export const setRain = v => { if (c) rainGain.gain.setTargetAtTime(.02 + v * .13, c.currentTime, 1); };
export function setOn(v) { on = v; if (c) master.gain.setTargetAtTime(v ? .5 : 0, c.currentTime, .05); }
export const stepSound = () => { if (c) tss(c.currentTime, .05, .03, 900); };
export const blip = (f = 520) => { if (c) tone(c.currentTime, f, .12, .09, 'square', 2400); };
