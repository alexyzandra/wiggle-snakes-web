/* ---------- Rolling map: the sky stays still, the ground rolls (owner idea, 2026-12-17) ---------- */
// Before: the map's bushes and flowers slid with the path in a straight line, so in portrait they floated up into
// the sky, and in landscape the ones above the path sat on the clouds. Now the ground is a big round hill:
//  - Landscape: the stops ride the top of a hill that turns like a wheel as you travel left and right.
//  - Portrait: the hill is seen from the front. Stops you finished roll away over the top of the hill, the next
//    ones roll up from below. Anything past the top of the hill is hidden behind it, never painted on the sky.
// Each stretch of path wears the ground of its world (Garden meadow, Ocean beach, Night field: a level with
// world: 'night' gets it), and the sky slowly takes on the colours of the world your snake is in.
// Loads after thinking.js and store.js: it reuses their camera, drag and tap code and only changes the drawing.
(() => {
if (typeof mapGeom !== 'function' || typeof mapCam !== 'object' || window.mapRoll || location.search.indexOf('noroll') >= 0) return; // ?noroll: the old flat map, for comparisons
window.mapRoll = true;
const HALF_PI = Math.PI / 2;
const GROUND = {
  garden: { base: '#c6d990', dabs: ['#a2c9b0', '#d9e39a', '#6f9a4e', '#fff4a3', '#4f9a84'], rim: '#8fb86a', path: '#f2dfae',
    items: [['bush', '🌳', 1.25], ['flower', '🌼', .8], ['buttercup', '🌷', .8], ['pink', '🌸', .8], ['rock', '🪨', .7], ['purple', '🌸', .8], ['bush', '🌳', 1.1], ['blue', '🌼', .8]] },
  ocean: { base: '#f1dda8', dabs: ['#e2c182', '#fff4d4', '#7fd0df', '#4fb3c9', '#f7e7bd'], rim: '#d9bf83', path: '#fff3d4', pools: true,
    items: [['shell', '🐚', .75], ['kelp', '🌿', 1.05], ['rock', '🪨', .75], ['@starfish', '⭐', .7], ['shell', '🐚', .65], ['@coral', '🪸', .95]] },
  night: { base: '#46557f', dabs: ['#34416b', '#5c6aa0', '#6f5f9e', '#8ea0d6', '#2c385e'], rim: '#6475a8', path: '#cdd6f2', glow: true,
    items: [['blue', '🌼', .8], ['purple', '🌸', .8], ['rock', '🪨', .7], ['bush', '🌳', 1.1], ['star', '⭐', .55]] },
};
// Cartoon look: the same hill in flat, bright colours (no paint), like the Cartoon garden
if (CLASSIC) {
  Object.assign(GROUND.garden, { base: '#86d96c', dabs: ['#9be37f', '#74c95c', '#a7e58a'], rim: '#4fa83f', path: '#f4e2b0' });
  Object.assign(GROUND.ocean, { base: '#ffe3a3', dabs: ['#ffd98a', '#fff0c8', '#6fd3ff'], rim: '#e8b860', path: '#fff4d8' });
  Object.assign(GROUND.night, { base: '#3d4a8c', dabs: ['#34407a', '#4a58a0', '#5a4f9a'], rim: '#6f7fd0', path: '#cdd6f2' });
}
const SKY = {
  garden: { base: '#fffae9', washes: ['#63b6ce', '#698ec1'], alpha: .17, far: ['#a9cbb4', '#c3d9a0'] },
  ocean: { base: '#f2fbf6', washes: ['#4fc0d6', '#8bd8e8', '#f3dfa8'], alpha: .19, sea: true },
  night: { base: '#28325e', washes: ['#3b4783', '#1b2249', '#5b4f90'], alpha: .5, stars: true, far: ['#36416f', '#2e3863'] },
};
const worldOf = i => (LEVELS[i] && GROUND[LEVELS[i].world]) ? LEVELS[i].world : 'garden';
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// Small painted blobs, dried once, then stamped many times a frame (cheap on old phones).
const blobs = {};
function blob(color) {
  if (blobs[color]) return blobs[color];
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  let st = color.length * 977 + parseInt(color.slice(1), 16) % 9973;
  const rand = () => (st = Math.imul(st, 1664525) + 1013904223 >>> 0) / 4294967296;
  if (CLASSIC) { const b = c.getContext('2d'); b.fillStyle = color; b.beginPath(); b.ellipse(64, 32, 52, 22, 0, 0, TAU); b.fill(); }
  else washBrush(rand)(c.getContext('2d'), 64, 32, 50, 20, color, 1, 5);
  return blobs[color] = c;
}
// The fixed sky, painted once per screen size and world.
const skies = {};
function sky(name, crest) {
  const key = name + W + 'x' + H; if (skies[key]) return skies[key];
  for (const k in skies) if (k.startsWith(name)) delete skies[k];
  const p = SKY[name], c = document.createElement('canvas'); c.width = W; c.height = H;
  const b = c.getContext('2d'); let st = 839 + name.length * 31;
  const rand = () => (st = Math.imul(st, 1664525) + 1013904223 >>> 0) / 4294967296;
  const wash = washBrush(rand);
  if (CLASSIC) { // a clean gradient sky, flat sea or hills, round stars
    const top = { garden: ['#6fd3ff', '#dcf7ff'], ocean: ['#4cc8f5', '#d6f6ff'], night: ['#141a40', '#3a4688'] }[name];
    const g = b.createLinearGradient(0, 0, 0, crest); g.addColorStop(0, top[0]); g.addColorStop(1, top[1]); b.fillStyle = g; b.fillRect(0, 0, W, H);
    if (p.stars) for (let i = 0; i < 60; i++) { b.fillStyle = i % 5 ? '#fffbe6' : '#ffe58a'; b.beginPath(); b.arc(rand() * W, rand() * crest * .9, (1 + rand() * 1.6) * S, 0, TAU); b.fill(); }
    if (p.sea) { b.fillStyle = '#2ec4ff'; b.fillRect(0, crest - 30 * S, W, H); b.fillStyle = '#ffffffaa'; for (let i = 0; i < 18; i++) { b.beginPath(); b.ellipse(rand() * W, crest - 22 * S + rand() * 18 * S, 16 * S, 2.5 * S, 0, 0, TAU); b.fill(); } }
    else { b.fillStyle = name === 'night' ? '#2c3770' : '#a7e58a'; b.beginPath(); b.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) b.lineTo(x, crest - 26 * S - Math.sin(x / W * TAU * 1.3 + 1) * 22 * S); b.lineTo(W, H); b.fill(); }
    return skies[key] = c;
  }
  b.fillStyle = p.base; b.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) wash(b, rand() * W, rand() * H * .62, 180 * S, 68 * S, p.washes[i % p.washes.length], p.alpha);
  if (p.stars) for (let i = 0; i < 90; i++) { b.globalAlpha = .35 + rand() * .6; b.fillStyle = i % 7 ? '#fffbe6' : '#ffe58a'; b.beginPath(); b.arc(rand() * W, rand() * H * .6, (.8 + rand() * 1.8) * S, 0, TAU); b.fill(); }
  b.globalAlpha = 1;
  // far away, behind the hill: soft hills, or the sea on the Ocean side (they stay still, like the sky)
  if (p.sea) {
    const top = crest - 34 * S; b.fillStyle = '#86d2e2'; b.fillRect(0, top, W, H - top);
    for (let i = 0; i < 40; i++) wash(b, rand() * W, top + rand() * 40 * S, 90 * S, 8 * S, i % 2 ? '#4fb3c9' : '#e9fbff', .35, 3);
  } else for (let layer = 0; layer < 2; layer++) {
    b.save(); b.beginPath(); b.moveTo(0, H);
    for (let x = 0; x <= W + 4; x += 4) b.lineTo(x, crest - S * (58 - layer * 30) + S * 22 * Math.sin(x / W * 7 + layer * 2.3) + S * 6 * Math.cos(x * .04));
    b.lineTo(W, H); b.closePath(); b.clip();
    b.globalAlpha = .8; b.fillStyle = p.far[layer]; b.fillRect(0, 0, W, H); b.globalAlpha = 1;
    for (let i = 0; i < 30; i++) wash(b, rand() * W, crest - 50 * S + rand() * 90 * S, 120 * S, 30 * S, p.far[1 - layer], .25, 3);
    b.restore();
  }
  return skies[key] = c;
}

/* camera: the current stop sits a little before the middle, also at the very start and end of the path */
const geomBefore = mapGeom;
mapGeom = function () { const g = geomBefore(); g.maxCam = Math.max(0, (g.n - 1) * g.gap - g.view * .45); return g; };
mapCamTarget = function (g) { const cur = LEVELS.findIndex(l => !progress.done[l.id]); return (cur >= 0 ? cur : g.n - 1) * g.gap - g.view * .45; };

/* the hill: where a spot on the path lands on screen.  s = distance along the path (0 = first stop), l = -1..1 across it */
function hill() {
  const g = mapGeom(); if (mapCam.v === null) mapCam.v = mapCamTarget(g);
  if (g.port) {
    const crest = H * .32, rad = (H - crest) * 1.05;
    return { port: true, g, cam: mapCam.v, crest, rad, bulge: Math.min(W * .07, H * .04), v0: g.lead + g.view * .45 - .93 * rad };
  }
  const crest = H * .34, band = H - crest, rad = Math.max(W * 1.1, band * 3);
  return { port: false, g, cam: mapCam.v, crest, band, rad, cx: W / 2, cy: crest + rad };
}
function spot(G, s, l) {
  const lin = G.g.lead + s - G.cam;
  if (G.port) {
    const a = (lin - G.v0) / G.rad, f = clamp(a, 0, HALF_PI), k = .8 + .2 * Math.sin(f);
    const x = W / 2 + l * W * .5 * k;
    let y;
    if (a < 0) y = G.crest + G.bulge * l * l + a * G.rad * .7; // behind the hill (covered by the sky)
    else y = G.crest + G.rad * (1 - Math.cos(f)) + G.bulge * l * l * Math.cos(f) + Math.max(0, a - HALF_PI) * G.rad;
    return { x, y, a, sc: .5 + .5 * Math.sin(f), squash: .45 + .55 * Math.sin(f), rot: 0, on: a > -.05 && y < H + 120 * S };
  }
  const th = (lin - W / 2) / G.rad, t = clamp(th, -1.3, 1.3), d = G.band * (.1 + .3 * (l + 1)), r = G.rad - d;
  const x = G.cx + r * Math.sin(t) + (th - t) * G.rad, y = G.cy - r * Math.cos(t);
  return { x, y, a: th, sc: .85 + .15 * (l + 1) / 2, squash: .8, rot: t, on: x > -150 * S && x < W + 150 * S };
}
const crestY = (G, x) => { const n = (x - W / 2) / (W / 2); return G.crest + G.bulge * n * n; };
const inSky = (G, x, y) => G.port ? y < crestY(G, x) - 4 * S : Math.hypot(x - G.cx, y - G.cy) > G.rad + 4 * S;

/* stops: same spots on the hill */
const stopLat = i => Math.sin(i * .9 + .4) * .55;
mapStones = function () {
  const G = hill();
  return LEVELS.map((_, i) => { const p = spot(G, i * G.g.gap, stopLat(i)); return { i, x: p.x, y: p.y }; });
};

/* the stretches of path that belong to each world */
function stretches(gap) {
  const out = [];
  for (let i = 0; i < LEVELS.length; i++) {
    const w = worldOf(i), last = out[out.length - 1];
    if (last && last.w === w) last.s1 = (i + .5) * gap;
    else { if (last) last.s1 = (i - .5) * gap; out.push({ w, s0: (i - .5) * gap, s1: (i + .5) * gap }); }
  }
  if (out.length) { out[0].s0 = -1e6; out[out.length - 1].s1 = 1e6; }
  return out;
}
const worldAt = (st, s) => (st.find(r => s >= r.s0 && s < r.s1) || st[0]).w;
// how much of each world is around s (soft edges, one stop wide)
function worldMix(st, s, gap) {
  const mix = {}; let tot = 0;
  for (const r of st) { const k = smooth((Math.min(s - r.s0, r.s1 - s) + gap * .5) / gap); if (k > 0) { mix[r.w] = (mix[r.w] || 0) + k; tot += k; } }
  for (const w in mix) mix[w] /= tot || 1;
  return mix;
}

/* scenery along the path, laid out once per screen size */
let scene = null;
function lay(G) {
  const gap = G.g.gap, key = W + 'x' + H + ':' + gap + ':' + LEVELS.length + ':' + LEVELS.map(l => l.world || 'g').join('');
  if (scene && scene.key === key) return scene;
  const st = stretches(gap), end = (LEVELS.length - 1) * gap;
  let seed = 4242; const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const pathL = s => { const u = clamp(s / gap, 0, LEVELS.length - 1), i = Math.min(Math.floor(u), LEVELS.length - 2), f = u - i; return i < 0 ? stopLat(0) : stopLat(i) + (stopLat(i + 1) - stopLat(i)) * f; };
  const away = (s, min) => { const p = pathL(s); let l, n = 0; do { l = rand() * 2 - 1; n++; } while (Math.abs(l - p) < min && n < 20); return l; };
  const dabs = [], items = [], glows = [];
  for (let s = -3 * gap; s < end + 3 * gap; s += gap / 7) {
    for (let k = 0; k < 3; k++) {
      const w = worldAt(st, s + rand() * gap / 7), pal = GROUND[w].dabs;
      dabs.push({ s: s + rand() * gap / 7, l: rand() * 3.2 - 1.2, c: pal[Math.floor(rand() * pal.length)], w: .6 + rand() * 1.2, h: .6 + rand() * .9, pool: GROUND[w].pools && rand() < .12 });
    }
  }
  for (let s = -3 * gap; s < end + 3 * gap; s += gap / 2.4) {
    const ss = s + (rand() - .5) * gap * .25, w = worldAt(st, ss), list = GROUND[w].items, it = list[Math.floor(rand() * list.length)];
    const nearStop = Math.abs(ss / gap - Math.round(ss / gap)) < .22 && ss > -gap * .3 && ss < end + gap * .3;
    items.push({ s: ss, l: away(ss, nearStop ? .7 : .45), art: it[0], emoji: it[1], size: it[2] * (.85 + rand() * .3), flip: rand() < .5 });
    if (GROUND[w].glow) for (let k = 0; k < 3; k++) glows.push({ s: ss + rand() * gap * .4, l: rand() * 2 - 1, ph: rand() * TAU, up: 18 + rand() * 40 });
  }
  items.sort((a, b) => a.l - b.l); // landscape: far side of the hill first
  // where one world meets the next, the two grounds run into each other; a little stream comes before the Ocean
  const edges = [];
  for (let k = 0; k < st.length - 1; k++) {
    const sb = st[k].s1, A = st[k].w, B = st[k + 1].w, wet = A === 'ocean' || B === 'ocean';
    for (let l = -1.4; l <= 2.1; l += .16) { // past 1 reaches the bottom of the hill in landscape
      edges.push({ s: sb - rand() * gap * .2, l: l + rand() * .05, c: GROUND[A].base, w: .7 + rand() * .6, h: .8 + rand() * .6, a: .9 });
      edges.push({ s: sb + rand() * gap * .2, l: l + rand() * .05, c: GROUND[B].base, w: .7 + rand() * .6, h: .8 + rand() * .6, a: .9 });
      if (!wet) continue;
      edges.push({ s: sb + (rand() - .5) * gap * .05, l, c: '#7fd0df', w: .9, h: .75, a: .85 });
      edges.push({ s: sb + (rand() - .5) * gap * .04, l, c: '#4fb3c9', w: .6, h: .45, a: .5 });
      edges.push({ s: sb + (rand() < .5 ? -1 : 1) * gap * .055, l, c: '#ffffff', w: .5, h: .25, a: .7, foam: rand() * TAU });
    }
  }
  const tufts = [];
  for (let s = -3 * gap; s < end + 3 * gap; s += gap / 9) {
    const w = worldAt(st, s); if (w === 'ocean') continue;
    tufts.push({ s: s + rand() * gap / 9, l: away(s, .25), c: w === 'night' ? '#8494c8aa' : '#52845499' }); // drawn '#4fa83f' in the Cartoon look
  }
  return scene = { key, st, dabs, items, glows, edges, tufts };
}

/* drawing (kept light for old phones: anything that never moves is painted once and stamped) */
const cache = {};
function cached(key, draw) {
  const full = key + ':' + W + 'x' + H + ':' + S; if (cache[key] && cache[key].k === full) return cache[key].c;
  const c = document.createElement('canvas'); c.width = Math.ceil(W); c.height = Math.ceil(H);
  const saved = cx; cx = c.getContext('2d');
  try { draw(); } finally { cx = saved; }
  cache[key] = { k: full, c }; return c;
}
function groundShape(G) { // the hill's outline as the current path
  cx.beginPath();
  if (G.port) { cx.moveTo(0, H); for (let i = 0; i <= 24; i++) { const x = W * i / 24; cx.lineTo(x, crestY(G, x)); } cx.lineTo(W, H); cx.closePath(); }
  else cx.arc(G.cx, G.cy, G.rad, 0, TAU);
}
function crestLine(G) { cx.beginPath(); for (let i = 0; i <= 24; i++) { const x = W * i / 24; i ? cx.lineTo(x, crestY(G, x)) : cx.moveTo(x, crestY(G, x)); } }
// light along the top of the hill: soft bands just inside its edge (strokes, not a full-screen layer: cheaper on old phones)
function drawLight(G) {
  const band = (off, w, a) => {
    cx.lineWidth = w; cx.strokeStyle = 'rgba(255,252,230,' + a + ')';
    if (G.port) { cx.beginPath(); for (let i = 0; i <= 24; i++) { const x = W * i / 24; i ? cx.lineTo(x, crestY(G, x) + off) : cx.moveTo(x, crestY(G, x) + off); } }
    else { cx.beginPath(); cx.arc(G.cx, G.cy, G.rad - off, Math.PI, TAU); }
    cx.stroke();
  };
  band(26 * S, 30 * S, .14); band(10 * S, 16 * S, .2); band(3 * S, 5 * S, .4);
}
// portrait: the sky with the hill cut out, laid over everything so what is past the top is hidden
// How the top of the hill meets the sky in portrait (owner: the hard curved line was jarring, 2026-12-17).
//  line: a clean edge; haze: the hill fades into a soft haze just like faraway things do; hedge: a row of bushes
//  and grass along the top for things to slip behind; both: haze and hedge. ?edge=line|haze|hedge|both to compare.
const EDGE = (location.search.match(/edge=(\w+)/) || [])[1] || 'hedge';
const HAZY = EDGE === 'haze' || EDGE === 'both', HEDGE = EDGE === 'hedge' || EDGE === 'both';
const HAZE_A = CLASSIC ? .8 : .9;
const HAZE = CLASSIC ? { garden: '#e4f7fc', ocean: '#dcf6fd', night: '#3a4688' } : { garden: '#eef2e3', ocean: '#e9f6f1', night: '#47528c' };
// a band of haze following the arched top of the hill: from dy0 to dy1 below the top (negative is above), clear to solid
function hazeBand(color, dy0, dy1, a0, a1) {
  const G = G0, h = Math.abs(dy1 - dy0), y0 = Math.min(dy0, dy1);
  const strip = document.createElement('canvas'); strip.width = 2; strip.height = Math.max(1, Math.ceil(h));
  const sc = strip.getContext('2d'), g = sc.createLinearGradient(0, dy0 - y0, 0, dy1 - y0);
  g.addColorStop(0, rgba(color, a0)); g.addColorStop(1, rgba(color, a1)); sc.fillStyle = g; sc.fillRect(0, 0, 2, strip.height);
  for (let x = 0; x < W; x += 2) cx.drawImage(strip, x, crestY(G, x + 1) + y0); // 2 px columns: follows the arch with no seams
}
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
const hazeBelow = (w, G) => cached('hazeB' + w, () => hazeBand(HAZE[w], 0, 95 * S, HAZE_A, 0));
const skyTop = (w, G) => cached('top' + w + EDGE, () => {
  cx.drawImage(sky(w, G.crest), 0, 0, W, H);
  if (HAZY) hazeBand(HAZE[w], -70 * S, 2, 0, HAZE_A);
  cx.globalCompositeOperation = 'destination-out'; groundShape(G); cx.fill(); cx.globalCompositeOperation = 'source-over';
});
function drawSky(G, mix) {
  let first = true;
  for (const w of ['garden', 'ocean', 'night']) {
    const k = mix[w] || 0; if (k < .01) continue;
    cx.globalAlpha = first ? 1 : k; cx.drawImage(G.port ? skyTop(w, G) : sky(w, G.crest), 0, 0, W, H); first = false;
  }
  cx.globalAlpha = 1;
}
function toonSun(x, y) { if (!window.drawToonSun) return; cx.save(); cx.translate(x, y); drawToonSun(); cx.restore(); } // the Cartoon look's smiling sun (sky-tap.js)
function toonMoon(x, y) { // a sleepy moon to match
  circle(x, y, 38 * S, '#fff3b0'); circle(x + 12 * S, y - 10 * S, 7 * S, '#f3e08a'); circle(x - 14 * S, y + 14 * S, 5 * S, '#f3e08a');
  cx.strokeStyle = '#7a6a20'; cx.lineWidth = 3 * S; cx.lineCap = 'round';
  for (const dx of [-12, 12]) { cx.beginPath(); cx.arc(x + dx * S, y - 4 * S, 5 * S, .2, Math.PI - .2); cx.stroke(); }
  cx.beginPath(); cx.arc(x, y + 8 * S, 8 * S, .3, Math.PI - .3); cx.stroke();
}
function drawSunMoon(G, mix) {
  const x = G.port ? W * .22 : W * .5, y = Math.max(80 * S, H * .1), night = mix.night || 0;
  if (night < .99) { cx.globalAlpha = 1 - night; cx.save(); cx.translate(x, y); if (window.sunPose) sunPose(x, y, 1 - night); cx.translate(-x, -y); if (CLASSIC) toonSun(x, y); else if (!paintedPiece('sun', x - 65 * S, y - 63 * S, 130 * S, 126 * S)) circle(x, y, 42 * S, '#ffd23f'); cx.restore(); }
  if (night > .01) { cx.globalAlpha = night; if (CLASSIC) toonMoon(x, y); else if (!paintedPiece('moon', x - 52 * S, y - 52 * S, 104 * S, 104 * S)) circle(x, y, 36 * S, '#fff3c4'); }
  cx.globalAlpha = 1;
}
function drawClouds(mix) {
  cx.globalAlpha = 1 - (mix.night || 0) * (CLASSIC ? 1 : .75); // Cartoon clouds are overlapping circles: see-through they look lumpy, so they leave at night
  skyLook.clouds = cx.globalAlpha > .4;
  for (const c of decor.clouds) {
    const s = c.s * (1 + c.puff * .25); cx.save(); if (window.cloudSquish) cloudSquish(c);
    if (CLASSIC) { cx.fillStyle = '#fff'; [[-40, 8, 26], [-12, -10, 34], [22, -4, 30], [46, 10, 22], [0, 14, 28]].forEach(([dx, dy, r]) => { cx.beginPath(); cx.arc(c.x + dx * s, c.y + dy * s, r * s, 0, TAU); cx.fill(); }); }
    else cx.drawImage(cloudPaint, c.x - 100 * s, c.y - 60 * s, 200 * s, 120 * s);
    cx.restore();
  }
  cx.globalAlpha = 1;
}
// is a spot s along the path anywhere near the screen? (checked before the sums in spot())
function near(G, s) {
  const lin = G.g.lead + s - G.cam;
  return G.port ? lin > G.v0 - .06 * G.rad && lin < G.v0 + 1.9 * G.rad : Math.abs(lin - W / 2) < W / 2 + 160 * S;
}
function drawGround(G, sc) {
  // base colour of each stretch
  for (const r of sc.st) {
    const col = GROUND[r.w].base;
    if (G.port) {
      const ya = r.s0 < -1e5 ? G.crest - 2 : Math.max(G.crest - 2, spot(G, r.s0, 0).y), yb = r.s1 > 1e5 ? H + 9 : Math.max(G.crest - 2, spot(G, r.s1, 0).y);
      if (Math.abs(ya - yb) < 1) continue;
      cx.fillStyle = col; cx.fillRect(0, Math.min(ya, yb), W, Math.abs(ya - yb) + 1);
    } else {
      const ta = r.s0 < -1e5 ? -2 : clamp((G.g.lead + r.s0 - G.cam - W / 2) / G.rad, -2, 2), tb = r.s1 > 1e5 ? 2 : clamp((G.g.lead + r.s1 - G.cam - W / 2) / G.rad, -2, 2);
      if (tb - ta < .001) continue;
      cx.beginPath(); cx.moveTo(G.cx, G.cy); cx.arc(G.cx, G.cy, G.rad + 1, -HALF_PI + ta, -HALF_PI + tb); cx.closePath(); cx.fillStyle = col; cx.fill();
    }
  }
  // soft paint dabs that roll with the ground
  const stamp = (d, color, alpha, grow) => {
    if (!near(G, d.s)) return;
    const p = spot(G, d.s, d.l); if (!p.on || p.a < -.02 || p.y > H + 60 * S) return;
    const w = grow * d.w * 70 * S * (G.port ? .6 + .4 * p.sc : 1), h = grow * d.h * 30 * S * p.squash;
    cx.globalAlpha = alpha; cx.drawImage(blob(color), p.x - w, p.y - h, w * 2, h * 2);
  };
  for (const d of sc.edges) if (d.foam === undefined && d.c !== '#7fd0df' && d.c !== '#4fb3c9') stamp(d, d.c, d.a, 1.6);
  for (const d of sc.dabs) stamp(d, d.pool ? '#7fd0df' : d.c, d.pool ? .6 : .42, d.pool ? 1.5 : 1);
  for (const d of sc.edges) if (d.foam === undefined && (d.c === '#7fd0df' || d.c === '#4fb3c9')) stamp(d, d.c, d.a, 1.6);
  for (const d of sc.edges) if (d.foam !== undefined) stamp(d, d.c, d.a * (.5 + .5 * Math.sin(time * 2 + d.foam)), 1.6);
  cx.globalAlpha = 1;
  // grass tufts that sway (Garden and Night): one stroke per colour
  cx.lineCap = 'round'; cx.lineWidth = 2 * S;
  for (const col of ['#52845499', '#8494c8aa']) {
    cx.beginPath(); let any = false;
    for (const t of sc.tufts) {
      if (t.c !== col || !near(G, t.s)) continue;
      const p = spot(G, t.s, t.l); if (!p.on || p.a < 0 || p.y > H + 20) continue;
      const k = 12 * S * p.sc, sway = Math.sin(time * 2 + t.s) * .1 + p.rot; any = true;
      for (const a of [-.5, 0, .5]) { cx.moveTo(p.x, p.y); cx.lineTo(p.x + Math.sin(a + sway) * k, p.y - Math.cos(a + sway) * k); }
    }
    if (any) { cx.strokeStyle = CLASSIC ? (col === '#52845499' ? '#4fa83f' : '#7f8fd0') : col; if (CLASSIC) cx.lineWidth = 3 * S; cx.stroke(); }
  }
  drawLight(G);
  if (!G.port) { cx.lineWidth = 2.5 * S; cx.strokeStyle = GROUND[worldAt(sc.st, G.cam + G.g.view * .45)].rim; cx.globalAlpha = .7; groundShape(G); cx.stroke(); cx.globalAlpha = 1; }
  // a sandy trail under the dotted path
  const stops = mapStones(); if (stops.length > 1) {
    cx.save(); cx.lineCap = cx.lineJoin = 'round'; cx.lineWidth = 30 * S; cx.globalAlpha = .55;
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i];
      if ((a.x < -50 && b.x < -50) || (a.x > W + 50 && b.x > W + 50) || (a.y > H + 50 && b.y > H + 50) || (a.y < -50 && b.y < -50)) continue;
      cx.strokeStyle = GROUND[worldOf(i)].path; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
    }
    cx.restore();
  }
}
const TOON_FLOWER = { pink: '#ff5fa2', buttercup: '#ffb000', purple: '#a66bff', flower: '#ff6b4a', blue: '#4ab8ff' };
function drawItem(G, it, p) {
  const sz = Math.max(34, 58 * S) * it.size * p.sc;
  cx.save(); cx.translate(p.x, p.y); if (p.rot) cx.rotate(p.rot); if (it.flip) cx.scale(-1, 1);
  shadow(0, 0, sz * .42, sz * .13, 0);
  const y = -sz * .42;
  let ok = false;
  const toonPetal = CLASSIC && TOON_FLOWER[it.art];
  if (toonPetal) { // the Cartoon look's own flower, like the ones in its garden
    const r = sz / 58; cx.rotate(time * .3 + it.s);
    for (let i = 0; i < 6; i++) { cx.rotate(TAU / 6); cx.beginPath(); cx.ellipse(15 * r, 0, 12 * r, 8 * r, 0, 0, TAU); cx.fillStyle = toonPetal; cx.fill(); }
    circle(0, 0, 9 * r, '#ffe45c'); circle(-3 * r, -3 * r, 3 * r, 'rgba(255,255,255,.7)'); ok = true;
  } else if (it.art[0] === '@') ok = drawIcon(it.art.slice(1), 0, y, sz);
  else ok = mapArt(it.art, 0, y, sz);
  if (!ok) { cx.globalAlpha = 1; cx.fillStyle = '#000'; cx.font = `${sz * .7}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(it.emoji, 0, y); }
  cx.restore();
}
function drawGlows(G, sc) {
  for (const f of sc.glows) {
    if (!near(G, f.s)) continue;
    const p = spot(G, f.s, f.l); if (!p.on || p.a < .05) continue;
    const bob = Math.sin(time * 1.7 + f.ph) * 8 * S, a = .45 + .45 * Math.sin(time * 2.3 + f.ph * 2);
    const x = p.x + Math.sin(time * .8 + f.ph) * 10 * S, y = p.y - f.up * S * p.sc + bob;
    cx.globalAlpha = a * .3; circle(x, y, 14 * S * p.sc, '#fff2a0'); cx.globalAlpha = a; circle(x, y, 4.5 * S * p.sc, '#fffbe0');
  }
  cx.globalAlpha = 1;
}
// a row of low bushes, grass and flowers along the top of the hill (it stays put; the ground rolls under it)
function drawHedge(G, sc) {
  const w = worldAt(sc.st, G.cam + G.g.view * .45), step = 30 * S, night = w === 'night', sea = w === 'ocean';
  const kinds = sea ? ['kelp', 'rock', 'shell'] : night ? ['bush', 'blue', 'purple'] : ['bush', 'flower', 'buttercup', 'pink'];
  const dark = CLASSIC ? (night ? '#34407a' : sea ? '#e8c27a' : '#5fbf4e') : (night ? '#3a4670' : sea ? '#e0c48c' : '#8fb86a');
  // soft mound of grass first, so the line itself is never seen
  // a bumpy top in the ground's own colour, fading out below, so the hill ends in grass instead of a ruled line
  const base = GROUND[w].base, top = crestY(G, W / 2) - 12 * S, fade = cx.createLinearGradient(0, top, 0, crestY(G, 0) + 22 * S);
  fade.addColorStop(0, rgba(base, 1)); fade.addColorStop(.55, rgba(base, 1)); fade.addColorStop(1, rgba(base, 0));
  cx.fillStyle = fade; cx.beginPath(); cx.moveTo(0, crestY(G, 0) + 22 * S);
  for (let x = 0; x <= W + step; x += step / 3) { const k = Math.round(x / (step / 3)); cx.lineTo(x, crestY(G, x) - (5 + 4 * Math.sin(k * 1.9) + 3 * Math.sin(k * .7)) * S); }
  cx.lineTo(W, crestY(G, W) + 22 * S); cx.closePath(); cx.fill();
  void dark;
  let k = 0;
  for (let x = step * .4; x < W; x += step * (1.3 + .5 * Math.sin(k * 2.1)), k++) {
    if (k % 3 === 1) continue;
    const art = kinds[k % kinds.length], sz = (art === 'bush' ? 46 : 30) * S * (.85 + .2 * Math.sin(k * 3.3)), y = crestY(G, x) + 6 * S;
    if (CLASSIC && TOON_FLOWER[art]) { const r = sz / 58; cx.save(); cx.translate(x, y - 6 * S); for (let i = 0; i < 6; i++) { cx.rotate(TAU / 6); cx.beginPath(); cx.ellipse(15 * r, 0, 12 * r, 8 * r, 0, 0, TAU); cx.fillStyle = TOON_FLOWER[art]; cx.fill(); } cx.restore(); circle(x, y - 6 * S, 9 * r, '#ffe45c'); continue; }
    if (!mapArt(art, x, y - sz * .4, sz) && CLASSIC) { cx.globalAlpha = 1; cx.fillStyle = '#000'; cx.font = sz * .7 + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(art === 'bush' ? '🌳' : art === 'rock' ? '🪨' : '🌿', x, y - sz * .4); }
  }
}
const eachItem = (G, sc, ok) => { for (const it of sc.items) { if (!near(G, it.s)) continue; const p = spot(G, it.s, it.l); if (p.on && p.y < H + 80 * S && ok(p)) drawItem(G, it, p); } };

let G0 = null, MIX = { garden: 1 };
const drawGardenRoll = drawGarden;
drawGarden = function () {
  if (MODE !== 'map') return drawGardenRoll();
  G0 = hill(); const sc = lay(G0);
  MIX = worldMix(sc.st, G0.cam + G0.g.view * .45, G0.g.gap);
  if (!G0.port) { drawSky(G0, MIX); drawSunMoon(G0, MIX); drawClouds(MIX); } // portrait: the sky goes on last, over the top of the hill
  drawGround(G0, sc);
};
const drawFlowersRoll = drawFlowers;
drawFlowers = function () {
  if (MODE !== 'map') return drawFlowersRoll();
  if (decor.flowers.length) decor.flowers.length = 0; // the old fixed flowers: the hill brings its own
  const G = G0 || hill(), sc = lay(G);
  eachItem(G, sc, p => p.a >= -.02);
  drawGlows(G, sc);
};
// Portrait: the sky is laid over the top of the hill, so stops and the path roll out of sight behind it.
// Bushes just in front of the top are painted again, so they stand up against the sky instead of being cut.
const drawMapRoll = drawMap;
drawMap = function () {
  // the Ocean's little wave between two stops is now a stream painted across the ground: skip the old icon
  const iconBefore = drawIcon; drawIcon = function (name) { return MODE === 'map' && name === 'water' ? true : iconBefore.apply(this, arguments); };
  try { drawMapRoll(); } finally { drawIcon = iconBefore; }
  if (MODE !== 'map' || !G0 || !G0.port) return;
  const G = G0, sc = lay(G);
  if (HAZY) { // finished stops fade into the haze before the hill hides them
    let first = true;
    for (const w of ['garden', 'ocean', 'night']) { const k = MIX[w] || 0; if (k < .01) continue; cx.globalAlpha = first ? 1 : k; cx.drawImage(hazeBelow(w, G), 0, 0, W, H); first = false; }
    cx.globalAlpha = 1;
  }
  drawSky(G, MIX);
  if (!HAZY) eachItem(G, sc, p => p.a >= 0 && p.a < .6);
  if (HEDGE) drawHedge(G, sc);
  else if (!HAZY) { cx.lineWidth = 2.5 * S; cx.strokeStyle = GROUND[worldAt(sc.st, G.cam + G.g.view * .45)].rim; cx.globalAlpha = .7; crestLine(G); cx.stroke(); cx.globalAlpha = 1; }
  drawSunMoon(G, MIX); drawClouds(MIX);
};
// A tap on the sky is never a tap on a stop hidden behind the hill.
const mapTapRoll = mapTap;
mapTap = function (x, y) { const G = G0 || hill(); if (G.port && inSky(G, x, y)) { decorTap(x, y); return; } mapTapRoll(x, y); };
})();
