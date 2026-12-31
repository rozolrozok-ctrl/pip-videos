// Runs inside headless Chromium. Everything is a pure function of the frame number.
import * as T from 'three';
import { Engine } from './engine.js';
import { U, V, clamp, wander, hash, FONT } from './kit.js';
import { Clock, cameraTrack, track } from './timeline.js';
import { Character } from './characters.js';
import { lab } from './set_lab.js';
import { lake } from './set_lake.js';
import { house } from './set_house.js';
import { roulette } from './set_roulette.js';
import { mine } from './set_mine.js';
const SETS = { lab, lake, house, roulette, mine };
let ep, timing, engine, shot, fps;

window.boot = async ({ w, h, samples }) => {
  ep = await (await fetch('/episode.json')).json(); timing = await (await fetch('/timing.json')).json(); fps = ep.video.fps;
  const f = new FontFace(FONT.replaceAll('"', ''), 'url(/fonts/Montserrat_800ExtraBold.ttf)'); await f.load(); document.fonts.add(f);
  engine = new Engine(w, h, samples); engine.base = samples; document.body.append(engine.r.domElement); return true;
};
window.setup = id => {
  const cfg = ep.scenes.find(s => s.id === id), tm = timing.scenes.find(s => s.id === id); if (!cfg || !tm) throw new Error('No scene ' + id);
  const clock = new Clock(tm), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, engine.w / engine.h, .05, 220), actors = {}, props = {};
  engine.samples = Math.max(engine.base, cfg.samples && engine.base >= 4 ? cfg.samples : 0); U.uCaustic.value = 0; U.uRim.value.setRGB(0, 0, 0);
  const point = (p, t) => {
    if (Array.isArray(p)) return p.length === 2 ? V(p[0], 0, p[1]) : V(...p); if (p === 'camera') return camera.position.clone();
    const [k, n, part] = p.split(':'); if (k === 'prop') { if (!props[n]) throw new Error('No prop ' + n); return props[n](t); }
    if (k === 'actor') { const a = actors[n]; if (part === 'wristR') return a.wrist('R'); if (part === 'wristL') return a.wrist('L'); return a.hc.getWorldPosition(V(0, 0, 0)); } throw new Error('Cannot point at ' + p);
  };
  const ctx = { cfg, scene, camera, clock, engine, opts: cfg.options || {}, brand: ep.channel, characters: ep.characters, actors, props, point, events: {}, ev: (n, d = null) => cfg.events?.[n] !== undefined ? clock.at(cfg.events[n]) : d, dur: tm.duration, U };
  const set = SETS[cfg.set](ctx), world = { ground: set.ground, point, seed: cfg.blinkSeed ?? ep.scenes.indexOf(cfg) * 3.37 };
  for (const a of cfg.actors || []) { const c = new Character(ep.characters[a.character], a.name || a.character); c.animate(a, clock, world); actors[a.name || a.character] = c; scene.add(c.root); if (c.fx) scene.add(c.fx); }
  if (set.ready) set.ready();
  const cam = cameraTrack(cfg.camera, clock), shakes = (cfg.shake || []).map(s => ({ ...s, t: clock.at(s.t) })), black = track(cfg.black || [], 'v', clock, 0), post = { ...set.post, ...(cfg.post || {}) }, drift = cfg.drift ?? 1;
  const update = t => {
    U.uTime.value = t + (cfg.timeOffset || 0); const c = cam(t); camera.position.set(...c.pos); camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(c.roll * Math.PI / 180);
    camera.position.x += wander(t * .8, 1) * .018 * drift; camera.position.y += wander(t * .7, 2) * .014 * drift; camera.rotateX(wander(t * .75, 3) * .0035 * drift); camera.rotateY(wander(t * .65, 4) * .0035 * drift);
    for (const s of shakes) { const k = t - s.t; if (k >= 0) { const a = s.amount * Math.exp(-k * (s.decay ?? 5)); if (a > .001) { camera.position.x += Math.sin(k * 83 + 1) * a * .5; camera.position.y += Math.sin(k * 97) * a * .6; camera.rotateZ(Math.sin(k * 71 + 2) * a * .35); camera.rotateX(Math.sin(k * 89 + .5) * a * .22); } } }
    camera.fov = c.fov; camera.updateMatrixWorld(true); set.update(t); for (const a of Object.values(actors)) a.update(t); if (set.late) set.late(t);
    if (c.focus != null && post.dof) { const D = f => typeof f === 'number' ? f : -camera.worldToLocal(point(f, t)).z, f = c.focus.k === undefined ? D(c.focus) : D(c.focus.a) * (1 - c.focus.k) + D(c.focus.b) * c.focus.k; post.dof = { ...post.dof, focus: Math.max(.1, f) }; }
    post.black = black(t);
  };
  shot = { scene, camera, lights: set.lights, reflect: set.reflect, post, update, start: tm.start_frame }; update(0); return { frames: tm.frames, start: tm.start_frame, events: ctx.events };
};
window.shoot = async (frame, url) => { const b = engine.frame(shot, frame / fps, shot.start + frame, fps); await fetch(url, { method: 'POST', body: b }); return true; };
window.whenIs = (id, spec) => new Clock(timing.scenes.find(s => s.id === id)).at(spec);
