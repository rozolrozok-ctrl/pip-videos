// Flat drawn episodes ("style": "drawn"). Same interface as ../main.js: every frame is a pure function of its number.
import { Clock } from '../timeline.js';
import { clamp, lerp, sm, hash, rng, wob, cv, D } from './ink.js';
import { person } from './people.js';
import { SETS as S0, CAST as C0 } from './sets.js';
import { SETS_JP, CAST_JP } from './japan.js';
const SETS = { ...S0, ...SETS_JP }, CAST = { ...C0, ...CAST_JP };
let ep, timing, W, H, out, g, fps, shot, grain, light;
const clockOf = id => new Clock(timing.scenes.find(s => s.id === id));
window.boot = async ({ w, h }) => {
  ep = await (await fetch('/episode.json')).json(); timing = await (await fetch('/timing.json')).json(); fps = ep.video.fps; W = w; H = h;
  for (const [n, f] of [['Montserrat800', 'Montserrat_800ExtraBold.ttf'], ['Kannada700', 'NotoSansKannada_700.woff2']]) { const q = new FontFace(n, `url(/fonts/${f})`); await q.load(); document.fonts.add(q); }
  out = new OffscreenCanvas(w, h); g = out.getContext('2d', { willReadFrequently: true }); light = new OffscreenCanvas(270, 480);
  grain = [1, 2, 3].map(s => cv(540, 960, (q, a, b) => { const d = q.createImageData(a, b), R = rng(s); for (let i = 0; i < d.data.length; i += 4) { const v = R() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; } q.putImageData(d, 0, 0); })); return true;
};
const mix = (a, b, k) => typeof a === 'number' && typeof b === 'number' ? lerp(a, b, k) : Array.isArray(a) && Array.isArray(b) && typeof a[0] === 'number' ? b.map((v, i) => lerp(a[i] ?? v, v, k)) : b;
/** an actor's state at time t: base values, then each key eases in over its dur */
function state(a, clock, t) { let o = { ...a }; for (const k of a.keys || []) { const t0 = clock.at(k.t), d = k.dur ?? .22; if (t < t0) continue; const u = d ? sm(t0, t0 + d, t) : 1; for (const [n, v] of Object.entries(k)) if (n !== 't' && n !== 'dur') o[n] = o[n] === undefined ? v : mix(o[n], v, u); } return o; }
window.setup = id => {
  const cfg = ep.scenes.find(s => s.id === id), tm = timing.scenes.find(s => s.id === id), clock = clockOf(id), ctx = { cfg, clock, opts: cfg.options || {}, dur: tm.duration }, set = SETS[cfg.set](ctx), cam = (cfg.camera || []).map(k => ({ ...k, t: clock.at(k.t) }));
  const view = t => { if (!cam.length) return [540, 960, 1]; let i = 0; while (i < cam.length - 2 && t > cam[i + 1].t) i++; const a = cam[i], b = cam[Math.min(i + 1, cam.length - 1)], k0 = clamp((t - a.t) / Math.max(1e-6, b.t - a.t)), k = lerp(k0, k0 * k0 * (3 - 2 * k0), .55); return [lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k)]; };
  const shakes = (cfg.shake || []).map(s => ({ ...s, t: clock.at(s.t) }));
  shot = { frames: tm.frames, draw(t) {
    let [x, y, z] = view(t), roll = wob(t * .7, 3) * .004; x += wob(t * .8, 1) * 7; y += wob(t * .7, 2) * 6; for (const s of shakes) { const k = t - s.t; if (k >= 0) { const a = s.amount * Math.exp(-k * (s.decay ?? 6)); x += Math.sin(k * 83 + 1) * a; y += Math.sin(k * 97) * a; roll += Math.sin(k * 71) * a * .0006; } }
    const S = W / 1080; g.setTransform(S, 0, 0, S, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 1080, 1920);
    const lay = (d, f) => { const q = 1 + (z - 1) * d; g.save(); g.translate(540, 960); g.rotate(roll); g.scale(q, q); g.translate(-540 - (x - 540) * d, -960 - (y - 960) * d); f(); g.restore(); };
    const cast = () => { for (const a of cfg.actors || []) { const o = state(a, clock, t); lay(o.depth ?? 1, () => { const s = o.s ?? 1; g.save(); g.translate(o.x, o.y ?? 1500); g.fillStyle = 'rgba(12,4,14,.45)'; g.beginPath(); g.ellipse(0, 4, 150 * s, 24 * s, 0, 0, 7); g.fill(); if (o.tremble) g.translate(Math.sin(t * 47) * 2.4 * o.tremble, 0); g.scale(s * (o.flip ? -1 : 1), s); const C = CAST[a.who]; C.draw ? C.draw(g, o, t) : person(g, C, o, t); g.restore(); }); } };
    if (set.raw) set.draw(g, t); else {
      set.draw(g, t, lay, cast); if (cfg.set !== 'room') cast();
      const L = cfg.light; if (L) { const q = light.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.fillStyle = L.amb; q.fillRect(0, 0, 270, 480); q.globalCompositeOperation = 'lighter'; for (const [lx, ly, r, c, a, fl = 1] of L.pts || []) { const px = (540 + (lx - x) * z) / 4, py = (960 + (ly - y) * z) / 4, rr = r * z / 4 * (1 + wob(t * 7, lx) * .05 * fl), h = q.createRadialGradient(px, py, 0, px, py, rr), aa = a * (1 + wob(t * 9, ly) * .1 * fl); h.addColorStop(0, `rgba(${c},${Math.min(1, aa)})`); h.addColorStop(.5, `rgba(${c},${Math.min(1, aa) * .45})`); h.addColorStop(1, `rgba(${c},0)`); q.fillStyle = h; q.fillRect(0, 0, 270, 480); } g.globalCompositeOperation = 'multiply'; g.imageSmoothingQuality = 'high'; g.drawImage(light, 0, 0, 1080, 1920); g.globalCompositeOperation = 'source-over'; }
      if (cfg.flash) for (const f of cfg.flash) { const k = t - clock.at(f); if (k >= 0 && k < .5) { g.fillStyle = `rgba(205,222,255,${.75 * Math.exp(-k * 13) + (k > .12 && k < .2 ? .3 : 0)})`; g.fillRect(0, 0, 1080, 1920); } }
    }
    let v = g.createRadialGradient(540, 860, 420, 540, 940, 1180); v.addColorStop(0, 'rgba(4,2,8,0)'); v.addColorStop(1, `rgba(4,2,8,${cfg.vig ?? .55})`); g.fillStyle = v; g.fillRect(0, 0, 1080, 1920);
    g.globalCompositeOperation = 'overlay'; g.drawImage(grain[Math.floor(t * 15) % 3], 0, 0, 1080, 1920); g.globalCompositeOperation = 'source-over'; if (cfg.black) { const k = t - clock.at(cfg.black); if (k >= 0) { g.fillStyle = '#000'; g.fillRect(0, 0, 1080, 1920); } }
  } }; return { frames: tm.frames };
};
window.shoot = async (frame, url) => { shot.draw(frame / fps); await fetch(url, { method: 'POST', body: g.getImageData(0, 0, W, H).data }); return true; };
window.whenIs = (id, spec) => clockOf(id).at(spec);
