import fs from 'fs';
const S = JSON.parse(fs.readFileSync('src/script.json')), V = JSON.parse(fs.readFileSync('audio/voice.json'));
const lead = { title: .9, obyvacka: .35, kuchyna: .4, polievka: .35, ryza: .3, gauc: .25, auto: .4, cesta: .4, korzo: .35, obchody: .25, hlad: .25, domov: .4 };
const pre = { a7: 4.2, s3: 1.1, s4: 1.0, s5: .7 };
const post = { t1: .5, t2: 1.0, o1: .3, o2: .5, o3: .9, o4: .35, o5: .45, o6: 1.0, k1: .5, k2: 1.1, k3: .8, k4: 1.0, k5: .35, k6: .5, p1: 3.6, p2: .25, p3: .5, p4: .7, r1: .7, r2: 1.1, r3: 4.8, r4: .6, g1: .5, g2: 1.5, g3: 1.8,
  a1: 2.4, a7: .5, a8: .6, a9: 1.3, c1: .5, c2: 1.3, c3: .4, c4: .6, c5: .8, c6: .7, z1: .7, z2: 1.3, s1: .4, s2: 1.0, s3: .5, s4: .5, s5: .35, s6: .9, h1: .4, h2: .2, h3: .2, h4: .45, h5: 1.0, h6: 1.9, h7: 1.4, d1: .9, d2: 1.0, d3: 1.3, d4: 2.2 };
let t = 0; const lines = [], scenes = [];
for (const l of S) {
  if (!scenes.length || scenes.at(-1).name !== l.sc) { if (scenes.length) scenes.at(-1).end = t; scenes.push({ name: l.sc, start: t }); t += lead[l.sc]; }
  t += pre[l.id] || 0; const d = V[l.id].dur, words = l.text.split(' '), w = words.map(x => x.replace(/[^\p{L}\d]/gu, '').length + 1.6 + (/[.,!?:]$/.test(x) ? 2.2 : 0)), sum = w.reduce((a, b) => a + b, 0) - (/[.,!?:]$/.test(words.at(-1)) ? 2.2 : 0);
  let a = 0; const ws = words.map((x, i) => { const o = { w: x, t: t + (V[l.id].words?.[i] ?? a / sum * d) }; a += w[i]; return o; });
  lines.push({ id: l.id, sc: l.sc, who: l.who, text: l.text, start: t, end: t + d, words: ws, env: V[l.id].env }); t += d + (post[l.id] ?? .3);
}
scenes.at(-1).end = t; scenes.push({ name: 'koniec', start: t, end: t + 3.6 }); t += 3.6;
fs.writeFileSync('timeline.json', JSON.stringify({ dur: t, lines, scenes })); console.log('total', t.toFixed(1), scenes.map(s => `${s.name}:${(s.end - s.start).toFixed(1)}`).join(' '));
