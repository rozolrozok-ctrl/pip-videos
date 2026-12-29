import * as E from './engine.mjs'; import { c, W, H, INK, TAU, clamp, lerp, rnd, noise, shape, rr, circ, ell, poly, line, curve, at, alpha, clip, lg, rg, text, big, cached, rays, S } from './engine.mjs';
import * as C from './chars.mjs';
// ===== VW GOLF Mk5, 5-door, Reflex Silver. Side view facing right. Units = mm/4 (real: 4204 long, 1485 high, wb 2578, wheel 634)
const G = v => v / 4, X = v => G(v) - G(2102), Y = v => -G(v);
const mm = pts => pts.map(q => [X(q[0]), Y(q[1])]);
export function golfWheel(x, y, spin, s = 1) { at(x, y, s, 0, () => { circ(0, 0, 80, '#23212e', INK, 7); circ(0, 0, 58, '#9ea4b4', INK, 5); at(0, 0, 1, spin, () => { for (let i = 0; i < 5; i++) at(0, 0, 1, i * TAU / 5, () => { shape(p => { p.moveTo(-9, -12); p.lineTo(-13, -54); p.lineTo(13, -54); p.lineTo(9, -12); p.closePath(); }, '#e3e6ee', INK, 4); }); circ(0, 0, 17, '#e3e6ee', INK, 4); }); circ(0, 0, 8, '#4a5068', null); }); }
const bodyPath = p => { p.moveTo(X(70), Y(250)); p.bezierCurveTo(X(10), Y(300), X(-8), Y(480), X(14), Y(610)); p.lineTo(X(44), Y(690)); p.bezierCurveTo(X(52), Y(820), X(80), Y(930), X(150), Y(1020)); p.bezierCurveTo(X(250), Y(1180), X(330), Y(1310), X(400), Y(1392)); p.lineTo(X(330), Y(1428)); p.bezierCurveTo(X(700), Y(1470), X(1150), Y(1492), X(1560), Y(1482)); p.bezierCurveTo(X(1960), Y(1472), X(2230), Y(1440), X(2420), Y(1376)); p.bezierCurveTo(X(2700), Y(1260), X(2900), Y(1120), X(3090), Y(1008)); p.bezierCurveTo(X(3400), Y(965), X(3760), Y(900), X(3960), Y(790)); p.bezierCurveTo(X(4070), Y(730), X(4130), Y(660), X(4150), Y(590)); p.bezierCurveTo(X(4205), Y(540), X(4212), Y(400), X(4190), Y(320)); p.bezierCurveTo(X(4180), Y(260), X(4110), Y(230), X(4040), Y(225)); p.lineTo(X(3700), Y(215)); p.lineTo(X(400), Y(215)); p.closePath(); };
const winF = mm([[2930, 1012], [2800, 1105], [2560, 1250], [2400, 1335], [2230, 1378], [2030, 1398], [1985, 1010]]);
const winR = mm([[1900, 1010], [1930, 1402], [1500, 1405], [1240, 1390], [1010, 1110], [985, 1040], [1010, 1012]]);
export function golf(o = {}) {
  const { spin = 0, tiltF = 0, inside, lights = 0, dirt = 0, doorOpen = 0 } = o; const wy = -79, fx = X(3334), rx = X(756);
  ell(0, 2, 540, 20, 'rgba(20,8,50,.35)', null);
  at(0, 0, 1, tiltF, () => {
    // wheel wells
    circ(fx, wy, 98, '#15121f', null); circ(rx, wy, 98, '#15121f', null);
    c.save(); c.beginPath(); bodyPath(c); c.strokeStyle = INK; c.lineWidth = 18; c.lineJoin = 'round'; c.stroke(); c.restore();
    // body with wheel arch cut-outs
    clip(p => { p.rect(-2000, -2000, 4000, 4000); p.arc(fx, wy, 90, 0, TAU, true); p.closePath(); p.moveTo(rx + 90, wy); p.arc(rx, wy, 90, 0, TAU, true); }, () => {
      shape(bodyPath, lg(0, Y(1490), 0, Y(200), [0, '#f4f6fa'], [.32, '#d5d9e2'], [.36, '#eef1f6'], [.5, '#c3c8d4'], [.62, '#a8aebd'], [.66, '#c9ceda'], [.85, '#8f95a8'], [1, '#6c7186']), null);
      clip(bodyPath, () => {
        // shoulder reflection, lower shading
        poly(mm([[60, 905], [3990, 840], [3990, 800], [60, 860]]), 'rgba(255,255,255,.55)', null); poly(mm([[0, 345], [4210, 345], [4210, 180], [0, 180]]), 'rgba(40,40,70,.28)', null);
        line(mm([[160, 868], [1200, 878], [3000, 862], [3760, 800]]), '#7e8498', 3);
        // tail light (two rounded chambers wrapping into the hatch)
        shape(p => { p.moveTo(X(48), Y(1010)); p.lineTo(X(190), Y(1000)); p.bezierCurveTo(X(330), Y(990), X(340), Y(800), X(210), Y(770)); p.lineTo(X(20), Y(740)); p.closePath(); }, '#c8102e', INK, 6); circ(X(200), Y(895), 17, '#ff5a5a', '#8c0c20', 3); circ(X(110), Y(822), 11, '#ffe3d8', '#8c0c20', 3);
        // headlight: teardrop pulled back into the wing
        shape(p => { p.moveTo(X(4120), Y(690)); p.bezierCurveTo(X(4020), Y(800), X(3830), Y(865), X(3610), Y(868)); p.bezierCurveTo(X(3660), Y(770), X(3790), Y(690), X(4100), Y(640)); p.closePath(); }, lg(X(3600), 0, X(4120), 0, [0, '#dfe8f4'], [1, '#9fb4cc']), INK, 6); circ(X(3950), Y(738), 15, lights ? '#fff7c2' : '#f7fbff', '#5b6b85', 4); circ(X(3800), Y(790), 10, '#ffb24a', '#5b6b85', 3);
        rr(X(4060), Y(470), 60, 20, 6, '#2c2a3a', INK, 4);
        // bumpers + rub strips
        line(mm([[20, 610], [520, 590]]), '#7e8498', 3); line(mm([[4160, 575], [3640, 560]]), '#7e8498', 3);
        rr(X(1010), Y(560), G(930), 11, 4, '#5b6076', null); rr(X(1985), Y(560), G(960), 11, 4, '#5b6076', null); rr(X(0), Y(500), G(330), 11, 4, '#5b6076', null);
        // doors
        line(mm([[1950, 1010], [1935, 330], [2900, 330], [3000, 480], [2985, 1000]]), '#6a7086', 4); line(mm([[1950, 330], [1290, 330], [1150, 560], [960, 760], [975, 1010]]), '#6a7086', 4);
        rr(X(2020), Y(850), 50, 12, 6, '#e7eaf1', INK, 3); rr(X(1080), Y(850), 50, 12, 6, '#e7eaf1', INK, 3);
        // fuel flap: right rear wing
        rr(X(520), Y(890), 42, 40, 9, null, '#7e8498', 3);
        if (dirt) for (let i = 0; i < 26; i++) ell(X(rnd(i) * 4200), Y(230 + rnd(i + 40) * 230), 14 + rnd(i + 7) * 22, 7, 'rgba(110,80,50,.4)', null);
      });
    });
    c.beginPath(); c.arc(fx, wy, 90, Math.PI * .97, TAU * 1.01); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.beginPath(); c.arc(rx, wy, 90, Math.PI * .97, TAU * 1.01); c.stroke();
    // glasshouse
    const glass = lg(0, Y(1400), 0, Y(1000), [0, '#5d7590'], [1, '#2a3550']);
    const rearG = mm([[205, 1035], [350, 1230], [455, 1375], [560, 1392], [330, 1035]]);
    poly(rearG, '#36425f', INK, 5);
    const ws = mm([[3010, 1025], [2860, 1120], [2620, 1262], [2455, 1352], [2570, 1262], [2800, 1118], [2950, 1022]]); poly(ws, '#55708e', INK, 4);
    for (const w of [winR, winF]) poly(w, glass, INK, 7);
    if (inside) clip(p => { for (const w of [winR, winF]) { w.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); } }, () => { inside({ front: [X(2240), Y(1010)], rear: [X(1440), Y(1010)], rear2: [X(1640), Y(1010)], front2: [X(2420), Y(1010)] }); c.save(); c.globalAlpha *= .22; poly(mm([[1300, 1410], [1700, 1410], [1420, 1000], [1020, 1000]]), '#fff', null); poly(mm([[2300, 1410], [2480, 1410], [2300, 1000], [2100, 1000]]), '#fff', null); c.restore(); });
    for (const w of [winR, winF]) poly(w, null, INK, 7);
    line(mm([[1170, 1300], [1165, 1015]]), INK, 6);
    // mirror
    shape(p => { p.moveTo(X(2830), Y(1010)); p.lineTo(X(2850), Y(1075)); p.quadraticCurveTo(X(2830), Y(1140), X(2720), Y(1130)); p.lineTo(X(2690), Y(1030)); p.closePath(); }, '#cfd4de', INK, 5);
    line(mm([[1000, 1490], [820, 1600]]), INK, 5); // antenna
    if (lights) { c.save(); c.globalAlpha *= .5 * lights; poly([[X(4000), Y(740)], [X(6400), Y(1250)], [X(6400), Y(0)], [X(4000), Y(690)]], lg(X(4000), 0, X(6400), 0, [0, 'rgba(255,246,190,.9)'], [1, 'rgba(255,246,190,0)']), null); c.restore(); }
  });
  golfWheel(fx, wy, spin); golfWheel(rx, wy, spin);
}
// front view (for the arrival)
export function golfFront(o = {}) {
  ell(0, 4, 250, 20, 'rgba(20,8,50,.35)', null); for (const s of [-1, 1]) rr(s * 172 - 34, -92, 68, 96, 16, '#23212e', INK, 7);
  const sv = lg(0, -370, 0, -40, [0, '#f4f6fa'], [.5, '#cdd2dd'], [1, '#8a90a4']);
  shape(p => { p.moveTo(-150, -235); p.bezierCurveTo(-140, -330, -125, -362, -90, -368); p.quadraticCurveTo(0, -378, 90, -368); p.bezierCurveTo(125, -362, 140, -330, 150, -235); p.closePath(); }, sv, INK, 9);
  shape(p => { p.moveTo(-138, -238); p.bezierCurveTo(-128, -320, -118, -346, -88, -350); p.quadraticCurveTo(0, -358, 88, -350); p.bezierCurveTo(118, -346, 128, -320, 138, -238); p.closePath(); }, '#46597a', INK, 6);
  if (o.inside) clip(p => { p.moveTo(-138, -238); p.bezierCurveTo(-128, -320, -118, -346, -88, -350); p.quadraticCurveTo(0, -358, 88, -350); p.bezierCurveTo(118, -346, 128, -320, 138, -238); p.closePath(); }, o.inside);
  for (const s of [-1, 1]) ell(s * 196, -236, 30, 20, '#cfd4de', INK, 6);
  shape(p => { p.moveTo(-176, -214); p.quadraticCurveTo(-150, -246, -100, -246); p.lineTo(100, -246); p.quadraticCurveTo(150, -246, 176, -214); p.bezierCurveTo(226, -180, 222, -80, 206, -52); p.lineTo(-206, -52); p.bezierCurveTo(-222, -80, -226, -180, -176, -214); }, sv, INK, 9);
  line([[-112, -236], [-66, -172]], '#7e8498', 5); line([[112, -236], [66, -172]], '#7e8498', 5);
  rr(-74, -172, 148, 26, 10, '#23212e', INK, 6); line([[-66, -159], [66, -159]], '#c9ceda', 4); circ(0, -160, 23, '#e3e6ee', INK, 5); text('V', 0, -168, 19, INK, null); text('W', 0, -152, 19, INK, null);
  for (const s of [-1, 1]) { shape(p => { p.moveTo(s * 80, -150); p.quadraticCurveTo(s * 92, -186, s * 150, -198); p.quadraticCurveTo(s * 200, -204, s * 204, -178); p.quadraticCurveTo(s * 196, -146, s * 150, -142); p.closePath(); }, '#c6d6e8', INK, 6); circ(s * 128, -168, 19, o.lights ? '#fff7c2' : '#f2f7fc', '#5b6b85', 4); circ(s * 170, -174, 15, '#e8eef6', '#5b6b85', 4); }
  rr(-190, -112, 380, 46, 16, '#2c2a3a', INK, 6); for (const s of [-1, 1]) circ(s * 160, -89, 13, '#e8eef6', INK, 4);
  rr(-68, -112, 136, 32, 5, '#fff', INK, 5); c.fillStyle = '#1c50a8'; c.fillRect(-64, -108, 14, 24); text('PD·069NR', 7, -95, 21, INK, null, 0, { font: 'PopS' });
  if (o.lights) for (const s of [-1, 1]) { circ(s * 128, -168, 110, rg(s * 128, -168, 5, 110, [0, 'rgba(255,250,200,.9)'], [1, 'rgba(255,250,200,0)']), null); }
}
// Golf-o-saurus
export function golfDino(t, inside) {
  const st = t * 9; for (const [x, k, col] of [[-250, 0, '#8d93a6'], [230, Math.PI, '#8d93a6']]) leg(x + 40, st + k + 1.6, col);
  shape(p => { p.moveTo(-440, -230); p.bezierCurveTo(-600, -240, -720, -330 + Math.sin(t * 6) * 30, -840, -450 + Math.sin(t * 6) * 60); p.bezierCurveTo(-740, -260, -640, -120, -420, -110); p.closePath(); }, '#b5bac8', INK, 10);
  for (let i = 0; i < 9; i++) { const x = -400 + i * 78, y = -340 - Math.sin((i + .5) / 9 * Math.PI) * 60; poly([[x - 38, y + 50], [x, y - 60], [x + 38, y + 50]], '#e2475f', INK, 8); }
  at(0, -70, 1, Math.sin(st * 2) * .012, () => {
    shape(p => { p.moveTo(330, -240); p.bezierCurveTo(430, -300, 440, -420, 520, -470); p.bezierCurveTo(600, -510, 760, -470, 770, -400); p.bezierCurveTo(770, -350, 700, -330, 620, -330); p.bezierCurveTo(560, -250, 520, -100, 420, -90); p.closePath(); }, '#c9ceda', INK, 10);
    poly([[610, -338], [770, -400], [764, -352], [706, -318]], '#7a1230', INK, 8); for (let i = 0; i < 4; i++) poly([[640 + i * 32, -350 - i * 12], [652 + i * 32, -326 - i * 12], [664 + i * 32, -358 - i * 12]], '#fff', INK, 4);
    circ(590, -430, 26, '#fff7c2', INK, 7); circ(598, -430, 11, INK, null); line([[560, -470], [620, -456]], INK, 10);
    golfShell(inside);
  });
  for (const [x, k, col] of [[-250, 0, '#c3c8d4'], [230, Math.PI, '#c3c8d4']]) leg(x, st + k, col);
  function leg(x, q, col) { const fx = x + Math.cos(q) * 75, fy = -Math.max(0, Math.sin(q)) * 50; C.limb([x, -150], [fx, fy - 26], 150, 1, col, 62, 8); shape(p => { p.moveTo(fx - 40, fy + 4); p.quadraticCurveTo(fx - 34, fy - 44, fx + 20, fy - 40); p.quadraticCurveTo(fx + 72, fy - 30, fx + 70, fy + 4); p.closePath(); }, col, INK, 8); for (let i = 0; i < 3; i++) ell(fx + 14 + i * 24, fy - 2, 9, 9, '#fff', INK, 4); }
}
function golfShell(inside) { c.save(); clip(p => p.rect(-700, -600, 1400, 600 - 40), () => { golfNoWheels(inside); }); c.restore(); }
export function golfNoWheels(inside) { // body, wheels hidden
  shape(bodyPath, lg(0, Y(1490), 0, Y(200), [0, '#f4f6fa'], [.5, '#c3c8d4'], [1, '#7c8298']), INK, 9);
  clip(bodyPath, () => { poly(mm([[60, 905], [3990, 840], [3990, 800], [60, 860]]), 'rgba(255,255,255,.55)', null); line(mm([[1950, 1010], [1935, 330], [2900, 330], [3000, 480], [2985, 1000]]), '#6a7086', 4); line(mm([[1950, 330], [1290, 330], [1150, 560], [960, 760], [975, 1010]]), '#6a7086', 4); rr(X(2020), Y(850), 50, 12, 6, '#e7eaf1', INK, 3); rr(X(1080), Y(850), 50, 12, 6, '#e7eaf1', INK, 3); shape(p => { p.moveTo(X(48), Y(1010)); p.lineTo(X(190), Y(1000)); p.bezierCurveTo(X(330), Y(990), X(340), Y(800), X(210), Y(770)); p.lineTo(X(20), Y(740)); p.closePath(); }, '#c8102e', INK, 6); shape(p => { p.moveTo(X(4120), Y(690)); p.bezierCurveTo(X(4020), Y(800), X(3830), Y(865), X(3610), Y(868)); p.bezierCurveTo(X(3660), Y(770), X(3790), Y(690), X(4100), Y(640)); p.closePath(); }, '#dfe8f4', INK, 6); });
  for (const w of [winR, winF]) poly(w, '#3a4866', INK, 7);
  if (inside) clip(p => { for (const w of [winR, winF]) { w.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); } }, () => inside({ front: [X(2240), Y(1010)], rear: [X(1440), Y(1010)], rear2: [X(1640), Y(1010)], front2: [X(2420), Y(1010)] }));
  for (const w of [winR, winF]) poly(w, null, INK, 7);
}
export function flame(x, y, s, t, k = 0, rot = 0) { at(x, y, s, rot, () => { const f = i => 1 + noise(t * 18, k + i) * .25; shape(p => { p.moveTo(0, -44); p.quadraticCurveTo(-120 * f(1), -46, -260 * f(2), 0); p.quadraticCurveTo(-120 * f(3), 46, 0, 44); p.closePath(); }, '#ff7a1a', INK, 8); shape(p => { p.moveTo(0, -26); p.quadraticCurveTo(-80 * f(4), -26, -160 * f(5), 0); p.quadraticCurveTo(-80 * f(1), 26, 0, 26); p.closePath(); }, '#ffe066', null); }); }
export function golfRocket(t, inside) {
  flame(-500, -170, 1.3, t, 1); flame(-470, -60, .8, t, 9);
  poly([[-430, -330], [-560, -470], [-470, -480], [-250, -360]], '#e2475f', INK, 9); poly([[-420, -60], [-560, 60], [-430, 60], [-220, -50]], '#e2475f', INK, 9);
  rr(-530, -225, 90, 110, 18, '#6c7186', INK, 9); rr(-505, -95, 70, 70, 14, '#6c7186', INK, 9);
  golfNoWheels(inside);
  shape(p => { p.moveTo(500, -190); p.quadraticCurveTo(640, -170, 720, -110); p.quadraticCurveTo(640, -60, 500, -60); p.closePath(); }, '#e2475f', INK, 9);
  rr(-120, -62, 300, 60, 24, '#e8e8f0', INK, 8); text('SLOVAK SPACE', 30, -32, 27, '#c8102e', null); flame(-120, -32, .55, t, 5);
}
export function golfShip(t, inside) {
  line([[-60, -330], [-60, -900]], INK, 34); line([[-60, -330], [-60, -900]], '#8a5a34', 18);
  const b = 30 * Math.sin(t * 2.2); shape(p => { p.moveTo(-250, -850); p.quadraticCurveTo(-60, -880, 150, -850); p.quadraticCurveTo(230 + b, -690, 150, -520); p.quadraticCurveTo(-60, -480, -250, -520); p.quadraticCurveTo(-170 + b, -690, -250, -850); }, '#f6efe0', INK, 10);
  at(-20 + b * .5, -690, 1.1, 0, () => { circ(0, -16, 60, INK, null); rr(-32, 20, 64, 44, 10, INK, null); circ(-23, -18, 17, '#f6efe0', null); circ(23, -18, 17, '#f6efe0', null); poly([[-7, 8], [0, -6], [7, 8]], '#f6efe0', null); for (const i of [-1, 0, 1]) line([[i * 16, 40], [i * 16, 62]], '#f6efe0', 5); });
  poly([[-60, -900], [-60, -970], [60, -940 + b * .3], [-60, -905]], '#c8102e', INK, 8);
  golfNoWheels(inside);
  shape(p => { p.moveTo(-600, -190); p.lineTo(620, -190); p.quadraticCurveTo(700, -200, 740, -270); p.quadraticCurveTo(690, 20, 420, 40); p.lineTo(-460, 40); p.quadraticCurveTo(-590, -20, -600, -190); }, '#9a6236', INK, 10);
  for (let i = 1; i < 4; i++) line([[-585 + i * 12, -190 + i * 56], [650 - i * 45, -190 + i * 56]], '#6e4324', 6);
  for (let i = 0; i < 4; i++) { circ(-400 + i * 230, -96, 34, '#3a2414', INK, 8); rr(-394 + i * 230, -112, 60, 30, 8, '#3b3a48', INK, 7); }
}
// ===== furniture / places
export function couch(x, y, s = 1, sq = 0) {
  at(x, y, s, 0, () => {
    ell(0, 6, 470, 26, 'rgba(20,8,50,.35)', null); for (const k of [-380, 380]) rr(k - 18, -30, 36, 36, 6, '#4a2a1a', INK, 7);
    const r1 = '#b3212f', r2 = '#8e1524', r3 = '#d23a45';
    shape(p => { p.moveTo(-400, -150); p.quadraticCurveTo(-420, -400, -330, -410); p.quadraticCurveTo(0, -450, 330, -410); p.quadraticCurveTo(420, -400, 400, -150); p.closePath(); }, lg(0, -430, 0, -150, [0, r3], [1, r2]), INK, 10);
    for (let i = 0; i < 5; i++) { circ(-250 + i * 125, -320, 9, '#6d0f1b', INK, 4); line([[-250 + i * 125, -308], [-262 + i * 125, -270]], '#6d0f1b', 4); line([[-250 + i * 125, -308], [-236 + i * 125, -274]], '#6d0f1b', 4); }
    rr(-400, -112, 800, 92, 24, r2, INK, 10);
    for (const k of [-1, 1]) shape(p => { p.moveTo(k * 4, -196 + sq); p.quadraticCurveTo(k * 180, -214 + sq * 1.6, k * 352, -196); p.lineTo(k * 352, -116); p.quadraticCurveTo(k * 180, -104, k * 4, -116); p.closePath(); }, lg(0, -210, 0, -110, [0, r3], [1, r1]), INK, 9);
    for (const k of [-1, 1]) { shape(p => { p.moveTo(k * 350, -20); p.lineTo(k * 350, -240); p.bezierCurveTo(k * 340, -310, k * 470, -310, k * 462, -230); p.lineTo(k * 454, -20); p.closePath(); }, lg(0, -290, 0, 0, [0, r3], [1, r2]), INK, 10); }
    // patches, stuffing, spring
    at(230, -150, 1, .1, () => { rr(-34, -24, 68, 46, 5, '#7a6a3a', INK, 5); for (let i = -2; i <= 2; i++) line([[i * 14, -30], [i * 14, -18]], '#fff', 3); });
    curve([[-250, -164], [-226, -180], [-204, -166], [-180, -176], [-172, -152], [-206, -142], [-244, -146]], '#f6efe0', INK, 5);
    shape(p => { p.moveTo(-110, -200 + sq); for (let i = 0; i < 9; i++) p.lineTo(-110 + (i % 2 ? 15 : -15), -204 - i * 7 + sq); }, null, '#d7dbe6', 5);
    shape(p => { p.moveTo(-150, -418); p.lineTo(150, -418); p.lineTo(130, -350); for (let i = 0; i < 8; i++) p.quadraticCurveTo(115 - i * 33, -325, 98 - i * 33, -350); p.closePath(); }, 'rgba(255,250,235,.95)', INK, 5); for (let i = 0; i < 7; i++) circ(-105 + i * 35, -380, 8, null, '#cdbf9c', 3);
  });
}
export function wallpaper(w, h, a = '#c99a5b', b = '#b98645') { c.fillStyle = a; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 90) { c.fillStyle = b; c.fillRect(x, 0, 30, h); for (let y = (x / 90 % 2) * 60; y < h; y += 120) { at(x + 60, y, 1, 0, () => { for (let i = 0; i < 4; i++) ell(Math.cos(i * TAU / 4) * 11, Math.sin(i * TAU / 4) * 11, 9, 9, '#a5642e', null); circ(0, 0, 6, '#f0cf8a', null); }); } } }
export function bytovka(w = 900, floors = 4, night = 0) { // old brown apartment block, origin bottom centre
  const fh = 190, h = floors * fh + 110; ell(0, 4, w * .56, 24, 'rgba(20,8,50,.3)', null);
  rr(-w / 2, -h, w, h, 4, lg(0, -h, 0, 0, [0, '#8f6340'], [1, '#6f482c']), INK, 11); rr(-w / 2 - 18, -h - 24, w + 36, 40, 6, '#54351f', INK, 9);
  clip(p => p.rect(-w / 2 + 5, -h + 16, w - 10, h - 20), () => { for (let f = 0; f <= floors; f++) { c.fillStyle = 'rgba(50,25,10,.4)'; c.fillRect(-w / 2, -110 - f * fh, w, 7); } for (let i = 1; i < 5; i++) { c.fillStyle = 'rgba(50,25,10,.25)'; c.fillRect(-w / 2 + i * w / 5, -h, 5, h); } for (let i = 0; i < 26; i++) { const x = -w / 2 + rnd(i) * w, y = -h + rnd(i + 9) * h; curve([[x, y], [x + 40 + rnd(i) * 40, y - 12], [x + 60, y + 40], [x + 10, y + 50 + rnd(i + 3) * 70]], i % 3 ? 'rgba(55,28,12,.22)' : 'rgba(200,170,130,.25)', null); } line([[-w * .4, -h + 20], [-w * .36, -h + 150], [-w * .41, -h + 230], [-w * .37, -h + 330]], 'rgba(30,12,5,.7)', 5); });
  for (let f = 0; f < floors; f++) for (let i = 0; i < 5; i++) { const x = -w / 2 + (i + .5) * w / 5, y = -110 - f * fh - 150, on = night && rnd(f * 7 + i * 3 + 2) > .45; rr(x - 48, y, 96, 100, 5, on ? '#ffdf7a' : night ? '#2c3350' : '#8fb9d6', INK, 7); line([[x, y], [x, y + 100]], INK, 6); if (!on) poly([[x - 40, y + 8], [x - 12, y + 8], [x - 40, y + 60]], 'rgba(255,255,255,.4)', null); if (rnd(f * 5 + i) > .5) { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - 43, y + 5, 86, 20); }
    if ((i === 1 || i === 3)) { rr(x - 74, y + 62, 148, 58, 4, ['#a8763f', '#7d8a4f', '#a8763f', '#9a5a3c'][f % 4], INK, 7); for (let k = -3; k <= 3; k++) line([[x + k * 20, y + 68], [x + k * 20, y + 114]], 'rgba(30,12,5,.4)', 4); if (f === 1 && i === 1) { circ(x + 88, y + 40, 32, '#e8e8f0', INK, 6); line([[x + 88, y + 40], [x + 108, y + 22]], INK, 5); } if (f === 2 && i === 3) { line([[x - 70, y + 34], [x + 70, y + 34]], INK, 3); rr(x - 50, y + 34, 34, 42, 3, '#e2475f', INK, 4); rr(x + 2, y + 34, 24, 54, 3, '#fff', INK, 4); } } }
  rr(-70, -150, 140, 150, 4, '#3f5a4a', INK, 9); rr(-56, -136, 52, 84, 3, night ? '#ffdf7a' : '#9cc7d9', INK, 6); rr(4, -136, 52, 84, 3, night ? '#ffdf7a' : '#9cc7d9', INK, 6); poly([[-110, -156], [110, -156], [92, -184], [-92, -184]], '#54351f', INK, 8); rr(84, -120, 34, 60, 4, '#c9ceda', INK, 5); text('38', 0, -212, 34, '#fff', INK, 9);
}
export function tree(x, y, s = 1, k = 0) { at(x, y, s, 0, () => { rr(-14, -110, 28, 112, 6, '#7a4a2a', INK, 7); curve([[-90, -130], [-100, -210], [-50, -280], [20, -290], [86, -240], [96, -160], [50, -110], [-30, -105]], k ? '#4d9a4a' : '#3f8a4c', INK, 9); curve([[-50, -190], [-30, -250], [20, -258], [30, -220], [-20, -170]], 'rgba(255,255,255,.18)', null); }); }
export function pine(x, y, s = 1, col = '#2f6e4a') { at(x, y, s, 0, () => { rr(-9, -40, 18, 42, 3, '#6b4024', INK, 6); for (let i = 0; i < 3; i++) poly([[-66 + i * 14, -34 - i * 58], [0, -140 - i * 58], [66 - i * 14, -34 - i * 58]], col, INK, 7); }); }
// Rokoš ridge: the "sleeping monk" silhouette above the village
export function rokos(y, col, stroke = INK, k = 1) { shape(p => { p.moveTo(-200, y + 500); p.lineTo(-200, y - 60 * k); p.bezierCurveTo(-40, y - 90 * k, 60, y - 130 * k, 120, y - 200 * k); p.bezierCurveTo(150, y - 262 * k, 196, y - 262 * k, 222, y - 218 * k); p.lineTo(244, y - 236 * k); p.lineTo(262, y - 196 * k); p.bezierCurveTo(286, y - 206 * k, 296, y - 176 * k, 312, y - 156 * k); p.bezierCurveTo(400, y - 180 * k, 470, y - 330 * k, 620, y - 330 * k); p.bezierCurveTo(760, y - 326 * k, 800, y - 210 * k, 900, y - 170 * k); p.bezierCurveTo(1000, y - 130 * k, 1120, y - 150 * k, 1300, y - 90 * k); p.lineTo(1300, y + 500); p.closePath(); }, col, stroke, 9); }
export function house(x, y, s, wall, roof) { at(x, y, s, 0, () => { rr(-70, -90, 140, 92, 2, wall, INK, 7); poly([[-88, -86], [0, -164], [88, -86]], roof, INK, 7); rr(30, -160, 22, 46, 2, '#8a5a3a', INK, 5); rr(-50, -66, 36, 36, 2, '#8fd0f0', INK, 5); rr(8, -58, 34, 58, 2, '#7a4a2a', INK, 5); }); }
export function church(x, y, s = 1) { at(x, y, s, 0, () => { rr(-20, -120, 150, 122, 2, '#f7ecd2', INK, 7); poly([[-34, -116], [6, -176], [130, -176], [146, -116]], '#c0482f', INK, 7); rr(-74, -230, 74, 232, 2, '#fdf4df', INK, 7); shape(p => { p.moveTo(-82, -228); p.bezierCurveTo(-84, -280, -48, -278, -42, -330); p.lineTo(-32, -330); p.bezierCurveTo(-26, -278, 8, -280, 8, -228); p.closePath(); }, '#4d8f74', INK, 7); line([[-37, -330], [-37, -378]], INK, 7); line([[-52, -362], [-22, -362]], INK, 7); circ(-37, -186, 19, '#fff', INK, 5); line([[-37, -186], [-37, -198]], INK, 4); line([[-37, -186], [-28, -182]], INK, 4); for (const k of [30, 90]) shape(p => { p.moveTo(k - 13, -30); p.lineTo(k - 13, -74); p.arc(k, -74, 13, Math.PI, 0); p.lineTo(k + 13, -30); p.closePath(); }, '#8fd0f0', INK, 5); }); }
export function sign(x, y, s, label, o = {}) { at(x, y, s, o.rot || 0, () => { const w = o.w || 460; for (const k of [-1, 1]) rr(k * w * .36 - 8, -20, 16, 210, 3, '#9aa0b2', INK, 6); rr(-w / 2, -120, w, 120, 12, o.bg || '#fff', INK, 9); rr(-w / 2 + 10, -110, w - 20, 100, 8, null, o.fg || INK, 5); text(label, 0, -57, 46, o.fg || INK, null, 0, { max: w - 50 }); }); }
export const cloud = (x, y, s, a = 1) => alpha(a, () => at(x, y, s, 0, () => curve([[-130, 30], [-150, -20], [-90, -50], [-50, -100], [30, -100], [70, -60], [130, -50], [150, 10], [110, 40], [0, 44]], '#fff', INK, 7)));
export function plateGolden(x, y, s, t) { rays(x, y, 1400, 18, t * .4, '#ffd93b', .5); }
export function phone(s = 1, scroll = 0, on = 1) { at(0, 0, s, 0, () => { rr(-34, -62, 68, 124, 13, '#20202c', INK, 6); clip(p => p.roundRect(-28, -52, 56, 104, 6), () => { c.fillStyle = on ? '#fff' : '#111'; c.fillRect(-40, -60, 80, 130); if (on) for (let i = -1; i < 4; i++) { const y = -52 + i * 60 - (scroll % 60), k = Math.floor(scroll / 60) + i; c.fillStyle = ['#ff6b81', '#5ec8f0', '#ffd93b', '#7ee0a0', '#b38cff'][((k % 5) + 5) % 5]; c.fillRect(-24, y + 4, 48, 38); circ(-16, y + 50, 4, '#e2475f', null); rr(-8, y + 47, 28, 5, 2, '#ccc', null); } }); }); }
export function drumstick(s = 1, rot = 0, bite = 0) { at(0, 0, s, rot, () => { line([[60, 60], [150, 150]], INK, 44); line([[60, 60], [150, 150]], '#fff4dc', 26); circ(152, 136, 19, '#fff4dc', INK, 8); circ(138, 154, 19, '#fff4dc', INK, 8); line([[70, 70], [140, 140]], '#fff4dc', 24); curve([[-130, -90], [-70, -150], [20, -130], [90, -50], [104, 40], [84, 96], [30, 100], [-50, 84], [-120, 20], [-146, -40]], rg(-40, -40, 10, 190, [0, '#ffb84d'], [.7, '#d9771f'], [1, '#a44d12']), INK, 11); for (let i = 0; i < 26; i++) { const q = rnd(i) * TAU, r = Math.sqrt(rnd(i + 50)) * 88; ell(-22 + Math.cos(q) * r, -22 + Math.sin(q) * r * .95, 7 + rnd(i + 3) * 9, 5 + rnd(i + 5) * 5, i % 2 ? '#8f430f' : '#ffd27a', null, 0, q); } curve([[-108, -70], [-70, -112], [-20, -116], [-60, -86], [-92, -48]], 'rgba(255,255,255,.55)', null); if (bite) for (let i = 0; i < 3; i++) circ(-150 + i * 20, -110 + i * 46 - i * i * 10, 46 * bite, '#fff', null); }); }
export function pot(t, lid = 0, s = 1) { at(0, 0, s, 0, () => { shape(p => { p.moveTo(-130, -150); p.lineTo(130, -150); p.lineTo(118, -8); p.quadraticCurveTo(0, 12, -118, -8); p.closePath(); }, lg(-130, 0, 130, 0, [0, '#7f8698'], [.3, '#d9dde7'], [.6, '#a2a8b8'], [1, '#686e82']), INK, 9); for (const k of [-1, 1]) shape(p => { p.arc(k * 132, -110, 26, k > 0 ? -1.5 : 1.6, k > 0 ? 1.5 : 4.6); }, null, INK, 16); ell(0, -150, 131, 26, '#3f5a1c', INK, 9); for (let i = 0; i < 4; i++) curve([[-110 + i * 60, -140], [-90 + i * 60, -140], [-84 + i * 60, -90 + i % 2 * 26], [-98 + i * 60, -70 + i % 2 * 26], [-112 + i * 60, -96]], '#7fae2a', INK, 5); }); }
export function potLid(x, y, r, s = 1) { at(x, y, s, r, () => { shape(p => { p.moveTo(-138, 6); p.bezierCurveTo(-120, -56, 120, -56, 138, 6); p.quadraticCurveTo(0, 26, -138, 6); }, lg(-130, 0, 130, 0, [0, '#8f96a8'], [.3, '#e6e9f0'], [1, '#747a8e']), INK, 9); circ(0, -50, 17, '#3b3a48', INK, 7); }); }
export function stamp(s, x, y, size, col, k, rot = -.12) { if (k <= 0) return; const z = lerp(3.2, 1, E.eo(clamp(k))); alpha(clamp(k * 3), () => at(x, y, z, rot, () => { c.font = `${size}px PopB`; const w = c.measureText(s).width; rr(-w / 2 - 34, -size * .72, w + 68, size * 1.4, 22, INK, null); rr(-w / 2 - 24, -size * .62, w + 48, size * 1.2, 16, null, col, 9); text(s, 0, size * .03, size, col, null, 0, { font: 'PopB' }); })); }
