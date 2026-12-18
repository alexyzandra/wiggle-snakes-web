/* ---------- Snake maker, layout B: tap the snake (owner's pick, 2026-12-17) ----------
   Watercolor look only (the Original look keeps the row panel in index.html).
   The big snake stands still and wiggles; glowing rings sit on its head, its body and one stripe, and a talk bubble
   sits by its mouth. Tapping a ring (or that part of the snake) opens a bubble of choices for that part only:
     head   -> eyes, then things to wear      body -> body colour, then size
     stripe -> pattern, then stripe colour     talk -> the four friends' voices
   Every choice button is drawn by the game itself (drawSnake / snakeFace), so it looks exactly like the result.
   "My snakes": each player (shelf entry) keeps a list of snakes. The maker starts a NEW snake from a copy of the
   current one; the check mark adds it to the list and plays with it. Tapping a snake in the list edits that one.
   Design notes and mockups: design/snake-maker-options/. */
(function () {
if (CLASSIC) return;

const MY_MAX = 12;
const MK = { snap: null, edit: -1, part: null, fit: null, fitKey: '', t: 0, open: false, cache: new Map() };

/* ----- My snakes, kept inside the player's shelf entry: { snakes: [design...], snakeCur } ----- */
function mine() {
  const e = shelf.list[shelf.cur] || (shelf.list[shelf.cur] = {});
  if (!Array.isArray(e.snakes) || !e.snakes.length) { e.snakes = [copyOf(design)]; e.snakeCur = 0; }
  e.snakeCur = Math.max(0, Math.min(e.snakes.length - 1, e.snakeCur | 0));
  return e;
}
{ // the list follows the snake being played; while the maker is open the half-made snake is never saved
  const syncNow = syncShelf;
  syncShelf = function () {
    if (MK.open && MK.snap) {
      const work = copyOf(design); restoreDesign(MK.snap);
      syncNow(); const e = mine(); e.snakes[e.snakeCur] = copyOf(design);
      restoreDesign(work);
    } else { syncNow(); const e = mine(); e.snakes[e.snakeCur] = copyOf(design); }
    try { localStorage.setItem(SHELF_KEY, JSON.stringify(shelf)); } catch (e) {}
  };

}
function stripLocked(d) { // a snake from My snakes may wear a prize this player no longer has (after Reset progress)
  if (d.hat && d.hat !== 'none' && !unlocked(d.hat)) d.hat = 'none';
  if (d.eyes && d.eyes !== 'normal' && !unlocked(d.eyes)) d.eyes = 'normal';
  for (const k in PRIZE_GATE) { const r = PRIZE_GATE[k][d[k]]; if (r && !unlocked(r)) d[k] = k === 'size' ? 1 : 0; }
  for (const k of ['a', 'b']) { const r = COLOR_GATE[d[k]]; if (r && !unlocked(r)) d[k] = k === 'a' ? PIP.a : PIP.b; }
  return d;
}
function restoreDesign(d) { Object.keys(design).forEach(k => delete design[k]); Object.assign(design, PIP, copyOf(d)); }
const sameLook = (a, b) => ['a', 'b', 'pattern', 'eyes', 'hat', 'size', 'voice'].every(k => (a[k] == null ? '' : a[k]) === (b[k] == null ? '' : b[k]));

/* ----- the big snake's pose: a gentle S that sways, fitted into the stage ----- */
function curve(n, t) {
  const pts = [{ x: 0, y: 0 }]; let x = 0, y = 0; const f = TAU / (n * .62), sway = .22 * Math.sin(t * 1.3);
  for (let i = 1; i < n; i++) { const th = -.3 + .85 * Math.sin(i * f - .9 + sway); x += Math.cos(th); y += Math.sin(th); pts.push({ x, y }); }
  return pts;
}
const portrait = () => H > W * 1.05;
function stage() {
  if (portrait()) return { x: 0, y: 84, w: W, h: Math.max(160, H * .53 - 84) };
  return { x: 0, y: 84, w: W * .58, h: H - 110 };
}
function bbox(pts) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); } return { x0, y0, x1, y1 }; }
function fitFor() { // measure the pose at scale 1, then scale it to fill the stage
  const key = W + 'x' + H + 'x' + design.size;
  if (MK.fitKey === key) return MK.fit;
  const z = SIZES[design.size] || SIZES[1], st = stage();
  const t = { x: 0, y: 0, z: 0, size: z.size, len: z.len, preview: true, segs: [] }, step = baseR * z.size * .3;
  t.trail = curve(z.len * 2 + 6, 0).map(p => ({ x: p.x * step, y: p.y * step, z: 0 })); sampleSegs(t);
  const b = bbox(t.segs), r = baseR * z.size;
  const K = clamp(Math.min(st.w * .84 / (b.x1 - b.x0 + r * 3), st.h * .78 / (b.y1 - b.y0 + r * 3.6)), .6, 12);
  MK.fit = { K, ox: st.x + st.w / 2 - (b.x0 + b.x1) / 2 * K + r * K * .7, oy: st.y + st.h / 2 - (b.y0 + b.y1) / 2 * K + r * K * .3 };
  MK.fitKey = key; return MK.fit;
}
function pose(s, t) {
  const z = SIZES[design.size] || SIZES[1], f = fitFor();
  s.size = z.size * f.K; s.len = z.len;
  const step = baseR * s.size * .3;
  s.trail = curve(s.len * 2 + 6, t).map(p => ({ x: f.ox + p.x * step, y: f.oy + p.y * step, z: 0 }));
  s.x = s.trail[0].x; s.y = s.trail[0].y; s.z = 0; s.ang = Math.PI;
  sampleSegs(s);
}

/* ----- game-drawn thumbnails ----- */
const artReady = () => !paintStudy || (studyArt && studyArt.blue && studyArt.blue.complete && studyArt.blue.naturalWidth);
function bodyThumb(d, px = 132, sizeIdx) {
  const key = 'b' + JSON.stringify(d) + px + '/' + sizeIdx;
  if (MK.cache.has(key)) return MK.cache.get(key);
  const keep = SNID, z = SIZES[sizeIdx != null ? sizeIdx : 0];
  const s = makeSnake(0, 0, { preview: true, ang: 0, pal: palFrom(d), pattern: d.pattern | 0, eyes: d.eyes || 'normal', hat: d.hat || 'none', size: z.size, len: 9 });
  SNID = keep; s.id = 0;
  if (paintStudy) useStudioPaint(s);
  const step = baseR * s.size * .3;
  s.trail = curve(s.len * 2 + 6, 0).map(p => ({ x: p.x * step, y: p.y * step, z: 0 }));
  s.x = 0; s.y = 0; sampleSegs(s); s.look = { x: -200, y: 120 };
  try { tickFace(s, 0); } catch (e) {}
  // fit: a fixed frame for size thumbnails (so sizes differ), else the snake's own box
  const ref = sizeIdx != null ? SIZES[2].size : s.size, r = baseR * ref;
  const b = bbox(s.segs), cxm = (b.x0 + b.x1) / 2, cym = (b.y0 + b.y1) / 2;
  const span = sizeIdx != null ? baseR * ref * 6.6 : Math.max(b.x1 - b.x0, b.y1 - b.y0) + r * 3.2;
  const c = document.createElement('canvas'); c.width = c.height = px * 2;
  const k = c.width / span;
  const saved = cx; cx = c.getContext('2d');
  try { cx.setTransform(k, 0, 0, k, c.width / 2 - cxm * k, c.height / 2 - cym * k + r * .25 * k); drawSnake(s); } catch (e) {} finally { cx = saved; }
  const url = c.toDataURL();
  if (artReady()) MK.cache.set(key, url);
  return url;
}
function faceThumb(d) {
  const key = 'f' + JSON.stringify(d);
  if (MK.cache.has(key)) return MK.cache.get(key);
  const url = snakeFace({ pal: palFrom(Object.assign({}, PIP, d)), pattern: d.pattern | 0, hat: d.hat || 'none', eyes: d.eyes || 'normal', id: 0 }, 160);
  if (artReady()) MK.cache.set(key, url);
  return url;
}
const HEAD_FACE = { none: 1, crown: 1, party: 1, flower: 1, sailor: 1, shellclip: 1 }; // drawn well on the close-up face

/* ----- locks: prizes not won yet are faded, with the picture of the level that gives them ----- */
const LOCK_PIC = { '🍓': 'berry-icon', '🪺': 'ic-burrow', '🪨': 'rock-icon', '🪵': 'log-icon', '🥚': 'egg-icon', '🕳️': 'hole-icon' };
function lockOf(kind, v) {
  let k = null;
  if (kind === 'hat' || kind === 'eyes') k = v === 'none' || v === 'normal' ? null : v;
  else if ((kind === 'pattern' || kind === 'size') && typeof PRIZE_GATE !== 'undefined') k = PRIZE_GATE[kind][v] || null;
  else if ((kind === 'a' || kind === 'b') && typeof COLOR_GATE !== 'undefined') k = COLOR_GATE[v] || null;
  if (!k || unlocked(k)) return '';
  const l = LEVELS.find(q => q.reward === k), f = l && (LOCK_PIC[l.icon] || (MAP_ICON[l.icon] && 'ic-' + MAP_ICON[l.icon]));
  return f ? `<img class="mk-lock" src="${f}.png" alt="">` : '<span class="mk-lock"></span>';
}

/* ----- the overlay ----- */
const ui = document.createElement('div');
ui.innerHTML = `<style>
#mk{position:fixed;top:0;right:0;bottom:0;left:0;z-index:6;-webkit-user-select:none;user-select:none}
#mk[hidden]{display:none}
#mk button{border:none;padding:0;cursor:pointer;font:inherit;-webkit-tap-highlight-color:transparent}
#mk .mk-top{position:absolute;top:14px;left:14px;right:14px;display:flex;align-items:center;gap:10px}
#mk .mk-ic{flex:none;width:54px;height:54px;border-radius:50%;background:var(--ws-white) center/62% auto no-repeat;box-shadow:0 3px 8px var(--ws-shade-a20)}
#mk .mk-mine{flex:1;min-width:0;display:flex;gap:8px;overflow-x:auto;padding:6px 8px;border-radius:40px;background:var(--ws-white-a93);box-shadow:0 3px 8px var(--ws-shade-a13);-webkit-overflow-scrolling:touch;scrollbar-width:none}
#mk .mk-mine::-webkit-scrollbar{display:none}
#mk .mk-mine button{flex:none;width:44px;height:44px;border-radius:50%;background:var(--ws-white);box-shadow:0 2px 5px var(--ws-shade-a13);overflow:hidden}
#mk .mk-mine button img{width:100%;height:100%;display:block}
#mk .mk-mine button.on{box-shadow:0 0 0 3px var(--ws-ink,#3b3346)}
#mk .mk-mine button.new{border:3px dashed var(--ws-sun);box-sizing:border-box;background:var(--ws-butter-2,#fff6cf)}
#mk .mk-mine button.new.on{box-shadow:0 0 0 3px var(--ws-ink,#3b3346)}
#mk .mk-ring{position:absolute;border-radius:50%;background:transparent;border:4px dashed var(--ws-white);box-sizing:border-box;box-shadow:0 0 0 5px rgba(255,210,63,.55);animation:mkGlow 1.6s ease-in-out infinite}
#mk .mk-ring.on{border:4px solid var(--ws-ink,#3b3346);box-shadow:0 0 0 6px rgba(255,210,63,.85);animation:none}
#mk .mk-talk{position:absolute;width:62px;height:52px;background:url(ic-talk.png) center/contain no-repeat;animation:mkGlow 1.6s ease-in-out infinite .4s}
#mk .mk-talk.on{animation:none;filter:drop-shadow(0 0 0 var(--ws-ink,#3b3346)) drop-shadow(0 0 6px rgba(255,210,63,.95))}
@keyframes mkGlow{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
@media (prefers-reduced-motion:reduce){#mk .mk-ring,#mk .mk-talk{animation:none}}
#mk .mk-bub{position:absolute;background:var(--ws-white-a93);box-shadow:0 6px 22px var(--ws-shade-a20);padding:16px 14px;box-sizing:border-box;overflow-y:auto;-webkit-overflow-scrolling:touch}
#mk .mk-bub[hidden]{display:none}
#mk .mk-bub.sheet{left:0;right:0;bottom:0;border-radius:28px 28px 0 0;max-height:47vh}
#mk .mk-bub.side{border-radius:28px;max-height:calc(100vh - 110px)}
#mk .mk-notch{position:absolute;width:0;height:0}
#mk .mk-sec{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
#mk .mk-sec+.mk-sec{margin-top:12px;padding-top:12px;border-top:2px dashed var(--ws-shade-a13)}
#mk .mk-ch{position:relative;flex:none;width:var(--mk,64px);height:var(--mk,64px);border-radius:18px;background:var(--ws-white);box-shadow:0 3px 8px var(--ws-shade-a13)}
#mk .mk-ch.round{border-radius:50%}
#mk .mk-ch>img:first-child{width:100%;height:100%;display:block;border-radius:inherit}
#mk .mk-ch.on{box-shadow:0 0 0 4px var(--ws-ink,#3b3346),0 3px 8px var(--ws-shade-a13)}
#mk .mk-ch.locked{opacity:.45;pointer-events:none}
#mk .mk-ch>.mk-talkb{position:absolute;right:-8px;top:-8px;width:44%;height:auto;border-radius:0}
#mk .mk-ch>.mk-lock{position:absolute;right:-5px;bottom:-5px;width:24px;height:24px;object-fit:contain;background:var(--ws-white);border-radius:50%;padding:2px;box-shadow:0 1px 3px var(--ws-shade-a20)}
body.mk-on #snd,body.mk-on #voice,body.mk-on #themeBtn,body.mk-on #studio{display:none!important}
</style>
<div id="mk" class="ty-row" hidden>
  <div class="mk-top">
    <button class="mk-ic" data-do="close" aria-label="${t('close')}" style="background-image:url(ic-cross.png)"></button>
    <div class="mk-mine" aria-label="${t('pickSnake')}"></div>
    <button class="mk-ic" data-do="dice" aria-label="Surprise me" style="background-image:url(ic-dice.png)"></button>
    <button class="mk-ic" data-do="done" aria-label="Done" style="background-image:url(ic-check.png);width:62px;height:62px"></button>
  </div>
  <button class="mk-ring" data-part="body" aria-label="Body colour"></button>
  <button class="mk-ring" data-part="stripe" aria-label="Stripes"></button>
  <button class="mk-ring" data-part="head" aria-label="Face and things to wear"></button>
  <button class="mk-talk" data-part="voice" aria-label="Voice"></button>
  <div class="mk-bub" hidden><div class="mk-notch"></div><div class="mk-in"></div></div>
</div>`;
document.body.appendChild(ui);
const root = ui.querySelector('#mk'), bub = root.querySelector('.mk-bub'), bubIn = root.querySelector('.mk-in'), notch = root.querySelector('.mk-notch');
const ring = p => root.querySelector(`[data-part="${p}"]`);
['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown'].forEach(t => root.addEventListener(t, e => e.stopPropagation()));

/* ----- My snakes strip ----- */
function renderMine() {
  const e = mine(), strip = root.querySelector('.mk-mine');
  strip.innerHTML = e.snakes.map((d, i) => `<button data-mine="${i}" class="${MK.edit === i ? 'on' : ''}" aria-label="${t('snakeN', { n: i + 1 })}"><img src="${faceThumb(i === MK.edit ? design : d)}" alt=""></button>`).join('')
    + `<button data-mine="new" class="new${MK.edit < 0 ? ' on' : ''}" aria-label="New snake"><img src="${faceThumb(MK.edit < 0 ? design : MK.snap)}" alt=""></button>`;
}

/* ----- the choices for each part ----- */
function choice(act, v, on, img, o = {}) {
  const lock = lockOf(act, v);
  return `<button class="mk-ch${o.round ? ' round' : ''}${on ? ' on' : ''}${lock ? ' locked' : ''}" data-act="${act}" data-v="${v}" aria-label="${act} ${v}"><img src="${img}" alt="">${o.talk ? '<img class="mk-talkb" src="ic-talk.png" alt="">' : ''}${lock}</button>`;
}
const withD = o => Object.assign({}, design, o);
function bubbleHTML(part) {
  const sec = a => `<div class="mk-sec">${a.join('')}</div>`;
  if (part === 'body') return sec(COLORS.map(c => choice('a', c, design.a === c, bodyThumb(withD({ a: c, b: design.b === c ? (c === '#ffffff' ? '#ffd23f' : '#ffffff') : design.b, hat: 'none' })))))
    + sec(SIZES.map((z, i) => choice('size', i, design.size === i, bodyThumb(withD({ hat: 'none' }), 132, i))));
  if (part === 'stripe') return sec([0, 1, 2, 3].map(k => choice('pattern', k, design.pattern === k, bodyThumb(withD({ pattern: k, hat: 'none' })))))
    + sec(COLORS.filter(c => c !== design.a).map(c => choice('b', c, design.b === c, bodyThumb(withD({ b: c, pattern: design.pattern === 3 ? 0 : design.pattern, hat: 'none' })))));
  if (part === 'head') return sec(EYES.map(([k]) => choice('eyes', k, design.eyes === k, faceThumb(withD({ eyes: k })), { round: true })))
    + sec(HATS.map(([k]) => choice('hat', k, design.hat === k, HEAD_FACE[k] ? faceThumb(withD({ hat: k })) : bodyThumb(withD({ hat: k })), { round: !!HEAD_FACE[k] })));
  if (part === 'voice') return sec(SNAKE_VOICES.map(v => { const p = INTRO_PICKS[MEET_NAMES.indexOf(v)] || {}; return choice('voice', v, snakeVoice() === v, faceThumb(Object.assign({}, PIP, p)), { round: true, talk: true }); }));
  return '';
}
function openPart(part) {
  MK.part = part;
  root.querySelectorAll('[data-part]').forEach(b => b.classList.toggle('on', b.dataset.part === part));
  if (!part) { bub.hidden = true; return; }
  const p = portrait(), side = Math.min(440, W * .4);
  bub.className = 'mk-bub ' + (p ? 'sheet' : 'side');
  const m = p ? clamp(Math.floor((W - 28) / 5) - 10, 48, 76) : clamp(Math.floor((side - 28) / 4) - 10, 52, 84);
  bub.style.setProperty('--mk', m + 'px');
  if (!p) { bub.style.left = (W - side - 16) + 'px'; bub.style.width = side + 'px'; } else { bub.style.left = ''; bub.style.width = ''; }
  bubIn.innerHTML = bubbleHTML(part);
  bub.hidden = false; bub.scrollTop = 0;
  placeBubble();
}
function partPoint(part) {
  const s = preview; if (!s || !s.segs.length) return null;
  const G = s.segs, n = G.length, r = baseR * s.size;
  if (part === 'head') return { x: G[0].x, y: G[0].y - G[0].z, r: r * 1.35 };
  if (part === 'body') { // a body-coloured spot near the tail end
    let j = Math.floor(n * .72);
    for (let i = Math.floor(n * .82); i > Math.floor(n * .6); i--) if (s.pattern === 3 || patternColor(s, i, s.pattern) === s.pal.a) { j = i; break; }
    const g = G[j]; return { x: g.x, y: g.y - g.z, r: r * 1.1 };
  }
  if (part === 'stripe') {
    let j = Math.floor(n * .33);
    j = Math.floor(n * .42);
    for (let i = Math.floor(n * .3); i < Math.floor(n * .58); i++) if (patternColor(s, i, s.pattern) === s.pal.b) { j = i; break; }
    const g = G[j]; return { x: g.x, y: g.y - g.z, r: r * .95 };
  }
  if (part === 'voice') { const h = G[0], dx = h.x - G[2].x >= 0 ? 1 : -1; return { x: h.x + dx * r * 1.25, y: h.y + r * 1.25, r: r * .6 }; }
}
function placeRings() {
  for (const part of ['head', 'body', 'stripe', 'voice']) {
    const p = partPoint(part), el = ring(part); if (!p) continue;
    if (part === 'voice') { el.style.left = clamp(p.x - 31, 4, W - 66) + 'px'; el.style.top = clamp(p.y - 26, 70, H - 56) + 'px'; continue; }
    const d = Math.max(56, p.r * 2);
    el.style.width = el.style.height = d + 'px'; el.style.left = (p.x - d / 2) + 'px'; el.style.top = (p.y - d / 2) + 'px';
    el.style.display = part === 'stripe' && preview.pattern === 3 ? 'none' : '';
  }
  if (!bub.hidden) placeBubble();
}
function placeBubble() {
  const p = partPoint(MK.part); if (!p) return;
  if (portrait()) {
    notch.style.cssText = `left:${clamp(p.x - 16, 24, W - 56)}px;top:-15px;border-left:16px solid transparent;border-right:16px solid transparent;border-bottom:16px solid var(--ws-white-a93)`;
  } else {
    const h = bub.offsetHeight, top = clamp(p.y - h / 2, 84, Math.max(84, H - h - 16));
    bub.style.top = top + 'px';
    notch.style.cssText = `left:-17px;top:${clamp(p.y - top - 18, 20, h - 56)}px;border-top:18px solid transparent;border-bottom:18px solid transparent;border-right:18px solid var(--ws-white-a93)`;
  }
}
function partAt(x, y) { // a tap on the snake itself picks the nearest part
  const s = preview; if (!s) return null;
  const r = baseR * s.size; let best = -1, bd = 1e9;
  s.segs.forEach((g, j) => { const d = Math.hypot(x - g.x, y - (g.y - g.z)); if (d < bd) { bd = d; best = j; } });
  if (best < 0 || bd > r * 1.6) return null;
  if (best <= 1) return 'head';
  return s.pattern !== 3 && patternColor(s, best, s.pattern) === s.pal.b ? 'stripe' : 'body';
}

/* ----- open, choose, finish ----- */
function refresh(giggle) {
  applyDesign(); MK.fitKey = '';
  if (MK.part) { const top = bub.scrollTop; bubIn.innerHTML = bubbleHTML(MK.part); bub.scrollTop = top; }
  renderMine();
  if (giggle && preview) { preview.giggle = .7; preview.tongue = 1; }
}
function startNew() { restoreDesign(MK.snap); delete design.voice; MK.edit = -1; }
openStudio = (function (openOld) {
  return function () {
    openOld();
    MK.open = true; MK.snap = copyOf(design); MK.part = null; MK.t = 0; MK.fitKey = '';
    mine(); MK.edit = -1; // Only an explicit saved-snake tap enters edit mode.
    document.getElementById('studio').hidden = true;
    document.body.classList.add('mk-on'); root.hidden = false;
    openPart(null); renderMine(); applyDesign(); placeRings();
  };
})(openStudio);
closeStudio = (function (closeOld) {
  return function () { MK.open = false; MK.part = null; root.hidden = true; bub.hidden = true; document.body.classList.remove('mk-on'); closeOld(); };
})(closeStudio);
updateStudio = function (dt) {
  if (!preview) return;
  MK.t += dt; pose(preview, MK.t);
  preview.phase += dt * 6; tickFace(preview, dt);
  const h = preview.segs[0]; preview.look = { x: h.x - 240 * S, y: h.y + 90 * S + Math.sin(MK.t) * 40 * S };
  placeRings();
};
function finish() {
  const e = mine(), made = copyOf(design);
  if (MK.edit >= 0) { e.snakes[MK.edit] = made; e.snakeCur = MK.edit; }
  else if (!sameLook(made, MK.snap)) {
    e.snakes[e.snakeCur] = copyOf(MK.snap);
    if (e.snakes.length >= MY_MAX) { const old = e.snakes.findIndex((d, i) => i !== e.snakeCur); e.snakes.splice(old, 1); if (old < e.snakeCur) e.snakeCur--; }
    e.snakes.push(made); e.snakeCur = e.snakes.length - 1;
  }
  restoreDesign(made); MK.snap = null; MK.open = false;
  saveDesign(); syncShelf(); refreshAvatar();
  const B = bounds(), z = SIZES[design.size], y = rnd(B.y0 + 40 * S, B.y1 - 20 * S);
  const s = addSnake(W * .5, y, y - 10, { pal: palFrom(design), pattern: design.pattern, eyes: design.eyes, hat: design.hat, size: z.size, len: z.len });
  closeStudio(); SFX.party(); s.giggle = 1.5;
}
root.addEventListener('click', ev => {
  ev.stopPropagation();
  const b = ev.target.closest('button');
  if (!b) { // empty space: a tap on the snake opens that part, anywhere else folds the bubble away
    if (bub.contains(ev.target)) return;
    const part = partAt(ev.clientX, ev.clientY); openPart(part === MK.part ? null : part); if (part) SFX.tok(); return;
  }
  if (b.dataset.part) { const p = b.dataset.part; openPart(MK.part === p ? null : p); SFX.tok(); return; }
  if (b.dataset.do === 'close') { restoreDesign(MK.snap); MK.snap = null; applyDesign(); closeStudio(); SFX.tok(); return; }
  if (b.dataset.do === 'done') { finish(); return; }
  if (b.dataset.do === 'dice') {
    design.a = pick(COLORS.filter(c => !COLOR_GATE[c] || unlocked(COLOR_GATE[c]))); do design.b = pick(COLORS); while (design.b === design.a);
    delete design.voice; design.pattern = pick([0, 1, 2, 3].filter(k => !lockOf('pattern', k)));
    design.eyes = pick(EYES.filter(x => unlocked(x[0])))[0]; design.hat = pick(HATS.filter(h => unlocked(h[0])))[0];
    design.size = pick([0, 1, 2].filter(k => !lockOf('size', k)));
    SFX.boing(); refresh(true); return;
  }
  if (b.dataset.mine != null) {
    const v = b.dataset.mine;
    if (v === 'new') { if (MK.edit >= 0) startNew(); }
    else { const i = +v; if (MK.edit !== i) { restoreDesign(stripLocked(copyOf(mine().snakes[i]))); MK.edit = i; } }
    SFX.note(3); refresh(true); return;
  }
  const act = b.dataset.act, v = b.dataset.v; if (!act) return;
  if (act === 'voice') { design.voice = v; previewVoice(v); }
  else {
    design[act] = (act === 'pattern' || act === 'size') ? +v : v;
    if (act === 'a' && design.b === design.a) design.b = design.a === '#ffffff' ? '#ffd23f' : '#ffffff';
    SFX.pop();
  }
  refresh(true);
});
})();
