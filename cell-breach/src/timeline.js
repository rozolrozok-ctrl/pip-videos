// Time helpers. In episode.json a time can be:
//   1.5            seconds from the start of the scene
//   "40%"          part of the scene length
//   "@ribbon"      the moment that word is spoken   ("@ribbon:end" = when it finishes)
//   "@it#2"        second time that word is spoken
//   "end-0.6"      counted from the end; any form accepts +0.3 / -0.3 behind it
import { clamp, ease, lerp } from './kit.js';
const norm = s => s.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '');
export class Clock {
  constructor(timing) { this.words = timing.words; this.dur = timing.duration; }
  at(spec) {
    if (typeof spec === 'number') return spec;
    if (spec == null) return 0;
    const m = String(spec).match(/^(@[^+\s]+?|end|start|[\d.]+%)\s*(?:([+-])\s*([\d.]+))?$/); if (!m) throw new Error('Cannot read time "' + spec + '"');
    const off = m[2] ? (m[2] === '-' ? -1 : 1) * parseFloat(m[3]) : 0; let t;
    if (m[1] === 'end') t = this.dur; else if (m[1] === 'start') t = 0; else if (m[1].endsWith('%')) t = parseFloat(m[1]) / 100 * this.dur;
    else {
      let [w, tail] = m[1].slice(1).split(':'), n = 1; [w, n] = w.split('#'); n = +(n || 1);
      const hit = this.words.filter(x => norm(x.text) === norm(w))[n - 1]; if (!hit) throw new Error(`Word "${w}" is not spoken in this scene`);
      t = tail === 'end' ? hit.end : hit.start;
    }
    return t + off;
  }
}
const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i] ?? v, k)) : lerp(a, b, k);
/** "At time t start moving to this value and take dur seconds." */
export function track(keys, name, clock, init, conv = x => x) {
  const ks = keys.filter(k => k[name] !== undefined).map(k => ({ t: clock.at(k.t), d: k.dur ?? .5, v: conv(k[name]), e: ease[k.ease || 'inOut'] })).sort((a, b) => a.t - b.t);
  return t => { let v = init; for (const k of ks) { const p = k.d <= 0 ? (t >= k.t ? 1 : 0) : clamp((t - k.t) / k.d); if (p > 0) v = p >= 1 ? k.v : mix(v, k.v, k.e(p)); } return v; };
}
/** Classic camera keys: the camera is exactly at each key at its time and never stands still in between. */
export function cameraTrack(keys, clock) {
  const ks = keys.map(k => ({ t: clock.at(k.t), pos: k.pos, look: k.look, fov: k.fov ?? 40, roll: k.roll ?? 0, focus: k.focus ?? null })).sort((a, b) => a.t - b.t);
  return t => {
    let i = 0; while (i < ks.length - 2 && t > ks[i + 1].t) i++; const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)];
    const k0 = clamp((t - a.t) / Math.max(1e-6, b.t - a.t), 0, 1.0), k = lerp(k0, ease.inOut(k0), .55);
    return { pos: mix(a.pos, b.pos, k), look: mix(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll, b.roll, k), focus: a.focus == null ? null : (b.focus == null ? a.focus : { a: a.focus, b: b.focus, k }) };
  };
}
