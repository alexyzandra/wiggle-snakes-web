/* ---- Intro: when the game opens, the child's own snake pops up big, says hello, then shrinks onto the map ----
   Lines live in dialogue.js (intro1, intro2) and play through narrate(), so snake-intro1.wav / snake-intro2.wav
   drop in next to the other clips. Until those exist, narrate() falls back to the device voice.
   Tap anywhere to skip. Waits while the voice question or voice help is on screen.
   First launch (no saved snake): "meet the friends" on its own painted meadow (meet-land.jpg / meet-port.jpg), not the map.
   One at a time, each friend pops up in the middle and says its name in its own voice (Pip also says hello first), then
   steps aside to wait. When all four have spoken they line up, "Who will you play with?" plays, and a tap on one makes
   it the child's snake: it comes to the middle, says "Let's play together!" in its own voice and flies onto the map.
   A tap during a friend's turn moves on to the next friend. */
const INTRO_PICKS = [{ a: '#2ec4ff', b: '#ffffff' }, { a: '#5ccf3a', b: '#ffd23f' }, { a: '#ff4f6d', b: '#ffd23f' }, { a: '#ffd23f', b: '#ff8a3d' }]; // Pip (the default greeter), Moss, Clover, Noodle
const INTRO_LINES = ['intro1', 'intro2'];
const MEET_NAMES = ['pip', 'moss', 'clover', 'noodle']; // same order as INTRO_PICKS
const intro = { on: false, phase: '', t: 0, k: 0, line: -1, text: '', said: false, snake: null, veil: 0, meet: -1, friends: null, voice: null };

function introWaiting() { return intro.on && intro.phase !== 'out'; }
function introSize() { return Math.min(W, H) * .105 / baseR; } // head about a fifth of the short side
function introHome() { const R = baseR * introSize(); return { x: W / 2 - R * .4, y: Math.max(H * .3, H - R * 8.4) }; } // room below for the raised neck and coil

function introSnake(d) {
  const home = introHome();
  const s = makeSnake(home.x, home.y, { preview: true, ang: Math.PI / 2, pal: palFrom(d), pattern: d.pattern || 0,
    eyes: d.eyes || 'normal', hat: d.hat || 'none', size: 1, len: 22 });
  SNID--; s.smooth = true;
  if (paintStudy) useStudioPaint(s);
  return s;
}
function hasSavedSnake() { try { return !!localStorage.getItem('wiggleSnakes.design'); } catch (e) { return true; } }
function startIntro() {
  const fresh = design.pendingMeet || !hasSavedSnake();
  Object.assign(intro, { on: true, phase: 'wait', t: 0, k: 0, line: -1, text: '', said: false, veil: 0, from: null,
    picks: null, meet: -1, friends: null, voice: null, lines: INTRO_LINES, snake: null });
  document.body.classList.toggle("meeting-friends", !!fresh);
  if (fresh) { // meet the friends: everyone is made now, then they come up one at a time
    intro.friends = INTRO_PICKS.map(c => Object.assign(introSnake(Object.assign({}, design, c)), { pick: c }));
    meetFriend(0);
  } else intro.snake = introSnake(design);
}
function meetFriend(i) { // friend i comes up in the middle and says its name (Pip says hello first)
  const f = intro.friends[i];
  intro.meet = i; intro.snake = f; intro.from = null; intro.voice = MEET_NAMES[i];
  intro.lines = i === 0 ? ['intro1', 'iam-pip'] : ['iam-' + MEET_NAMES[i]];
  if (intro.phase !== 'wait') introPhase('in');
}
function offerPicks() { // everyone has said hello: line up and choose
  intro.meet = -1; intro.text = ''; intro.voice = null;
  intro.picks = intro.friends || INTRO_PICKS.map(c => Object.assign(introSnake(Object.assign({}, design, c)), { pick: c }));
  intro.picks.forEach(p => { p.fromX = p.x; p.fromY = p.y; p.fromSize = p.size; });
  introPhase('pick');
  narrate('whoPlay', null, 'pip');
}
function meetPortrait() { return H > W * 1.05; }
// The friend who is talking: big, in the middle, standing on the meadow.
function meetSize() { return Math.min(H * (meetPortrait() ? .062 : .082), W * .11) / baseR; } // tall screens: keep the head and its bubble on screen
function meetHome() { const R = baseR * meetSize(); return { x: W / 2 - R * .4, y: (meetPortrait() ? H * .72 : H * .93) - R * 8.2 }; }
// Friends who already spoke wait small in the bottom-left corner.
function asideSize() { return pickSize() * .75; }
function asideSpot(i) { const R = baseR * asideSize(); return { x: W * .05 + R + i * R * 3.9, y: H * .95 - R * 7.4 }; }
// The line-up to choose from: a row of four when wide, two by two when tall.
function pickSpot(i) {
  const wide = W > H * 1.1, col = wide ? i : i % 2, row = wide ? 0 : Math.floor(i / 2), cols = wide ? 4 : 2;
  const R = baseR * pickSize(); return { x: W * (col + .5) / cols - R * .4, y: H * (wide ? .86 : .56 + row * .34) - R * 7.5 };
}
function pickSize() { // two rows on tall screens: cap by height too, so a top snake's coil never meets the head below it (4:3 tablets)
  return (W > H * 1.1 ? Math.min(W / 4, H / 1.6) * .13 : Math.min(W / 2 * .14, H * .04)) / baseR;
}
function choosePick(s, quiet) {
  Object.assign(design, s.pick); delete design.voice; delete design.pendingMeet; saveDesign(); syncShelf();
  if (typeof refreshAvatar === 'function') refreshAvatar();
  stopVoice();
  intro.from = { x: s.x, y: s.y, size: s.size }; intro.snake = s; intro.picks = null; intro.voice = null;
  intro.lines = quiet ? [] : ['intro2']; // "Let's play together!" in the chosen friend's own voice
  s.giggle = 1; s.tongue = 1; if (!quiet) SFX.party(); introPhase('in');
}
function skipIntro(x, y) {
  if (!intro.on || intro.phase === 'wait') return false;
  if (intro.phase === 'pick') {
    if (x == null) return true;
    let best = null, bd = Infinity;
    for (const s of intro.picks) { const R = baseR * s.size, d = Math.hypot((x - (s.x + R * .4)) * 1.4, y - (s.y + R * 4.5)); if (d < bd) { bd = d; best = s; } }
    if (best && bd < baseR * best.size * 6.5) choosePick(best);
    else for (const s of intro.picks) { s.giggle = .6; s.tongue = 1; }
    return true;
  }
  if (intro.phase === 'in' || intro.phase === 'aside' || (intro.phase === 'talk' && intro.line === 0 && intro.t < 1)) return true; // a double tap on the pick must not skip the hello
  if (intro.phase !== 'out') { stopVoice(); intro.text = ''; if (intro.meet >= 0) introPhase('aside'); else introPhase('out'); }
  return true;
}
function introArtReady() {
  if (!paintStudy || CLASSIC) return true;
  const sk = intro.snake && intro.snake.skin;
  return !!(sk && sk.pixels && sk.head.naturalWidth && (!intro.snake.customPaint || (studyArt.ink && studyArt[sk.color])));
}
function introPhase(p) { intro.phase = p; intro.t = 0; if (p === 'out') intro.text = ''; }
function sayIntro(i) {
  const id = intro.lines[i], s = intro.snake;
  intro.line = i; intro.text = snakeDialogue[id] || ''; intro.said = false; introPhase('talk');
  s.giggle = .5; s.tongue = 1;
  narrate(id, () => { if (intro.line === i) intro.said = true; }, intro.voice);
}
// How long a line stays up when there is no "finished" signal (voice off, or the Android device voice).
function introLineTime() {
  const words = intro.text.split(/\s+/).length, est = .9 + .42 * words;
  if (!voiceEnabled()) return est + .5;
  if (preference === 'local' || (!window.GameVoice && window.speechSynthesis)) return est + 1.5; // safety net; normally ends on the clip's own "ended"
  return est + .4;
}
function introVoiceBusy() { // a clip or web voice is still talking: let it finish
  return (recording && !recording.paused && !recording.ended) || (!window.GameVoice && !!window.speechSynthesis && speechSynthesis.speaking);
}
const easeBack = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

function updateIntro(dt) {
  const s = intro.snake; intro.t += dt;
  if (intro.phase === 'wait') {
    // Wait for the watercolor paint too, or the snake shows its plain look, then the wrong colour, before the paint lands.
    if (ask.hidden && help.hidden && (introArtReady() || intro.t > 5) && (!intro.friends || meetBackdrop() || intro.t > 5)) introPhase('in');
    return;
  }
  if (intro.phase === 'pick') {
    intro.veil = 1;
    intro.picks.forEach((p, i) => {
      const at = pickSpot(i), m = Math.min(1, Math.max(0, intro.t - i * .1) / .7), e = m * m * (3 - 2 * m);
      if (p.fromX == null) { p.fromX = at.x; p.fromY = at.y; p.fromSize = pickSize() * .05; }
      p.size = p.fromSize + (pickSize() - p.fromSize) * e;
      p.x = p.fromX + (at.x - p.fromX) * e; p.y = p.fromY + (at.y - p.fromY) * e - Math.sin(m * Math.PI) * baseR * p.size * 2 + Math.sin(time * 2.4 + i * 1.7) * baseR * p.size * .1;
      if (Math.sin(time * .9 + i * 1.6) > .995) { p.giggle = .5; p.tongue = 1; }
      introCoil(p, dt, i);
    });
    return;
  }
  if (intro.phase === 'in') {
    intro.k = easeBack(Math.min(1, intro.t / .7)); intro.veil = Math.min(1, intro.t / .4);
    if (intro.from) intro.veil = 1;
    if (intro.t > .9) { if (intro.lines.length) sayIntro(0); else introPhase('out'); }
  } else if (intro.phase === 'talk') {
    const minT = 1.1, talking = !intro.said && intro.t < introLineTime() - .3;
    // lipsync.js moves the mouth with the voice (tickFace); ?lipsync=off keeps the old open-close flap for comparisons
    s.chomp = Mouth.off && talking && voiceEnabled() ? .22 + .2 * Math.sin(intro.t * 15) : Math.max(0, s.chomp - dt * 3);
    const timedOut = intro.t > introLineTime() && (!introVoiceBusy() || intro.t > 8);
    if (intro.t > minT && (intro.said || timedOut)) {
      if (intro.line + 1 < intro.lines.length) { intro.text = ''; introPhase('gap'); }
      else if (intro.meet >= 0) { intro.text = ''; introPhase('aside'); }
      else introPhase('out');
    }
  } else if (intro.phase === 'gap') {
    s.chomp = 0;
    if (intro.t > .25) sayIntro(intro.line + 1);
  } else if (intro.phase === 'aside') { // the friend who just spoke hops to the corner to wait
    s.chomp = 0;
    const m = Math.min(1, intro.t / .6), e = m * m * (3 - 2 * m), at = asideSpot(intro.meet), home = meetHome();
    s.size = meetSize() + (asideSize() - meetSize()) * e;
    s.x = home.x + (at.x - home.x) * e; s.y = home.y + (at.y - home.y) * e - Math.sin(m * Math.PI) * baseR * s.size * 2;
    introCoil(s, dt, intro.meet); meetIdle(dt);
    if (m >= 1) { s.atRest = true; if (intro.meet + 1 < intro.friends.length) meetFriend(intro.meet + 1); else offerPicks(); }
    return;
  } else if (intro.phase === 'out') {
    const u = Math.min(1, intro.t / .75);
    intro.k = 1 - u * u * .85; intro.veil = 1 - u;
    if (u >= 1) { document.body.classList.remove("meeting-friends"); intro.on = false; intro.snake = null; return; }
  }
  // Body: a loose coil that curls up and around beside the head and sways, so the face looks straight at the child.
  const home = intro.friends ? meetHome() : introHome(), out = intro.phase === 'out' ? Math.min(1, intro.t / .75) : 0;
  const goal = typeof mapStones === 'function' ? mapStones()[Math.max(0, LEVELS.findIndex(l => !progress.done[l.id]))] : home;
  const homeSize = intro.friends ? meetSize() : introSize();
  s.size = homeSize * Math.max(.05, intro.k);
  const R = baseR * s.size, bob = Math.sin(time * 2.4) * R * .08;
  s.x = home.x + (goal.x - home.x) * out * out; s.y = home.y + bob + (goal.y - Math.max(30, 40 * S) - home.y) * out * out;
  if (intro.from && intro.phase === 'in') { // the picked snake glides from its spot to the middle as it grows
    const m = Math.min(1, intro.t / .7), e = m * m * (3 - 2 * m), f = intro.from;
    s.x = f.x + (s.x - f.x) * e; s.y = f.y + (s.y - f.y) * e; s.size = f.size + (homeSize - f.size) * e;
  }
  introCoil(s, dt, 0);
  if (intro.meet >= 0) meetIdle(dt);
}
function meetIdle(dt) { // friends who already spoke sway in their corner while they wait
  for (let i = 0; i < intro.meet; i++) {
    const f = intro.friends[i], at = asideSpot(i);
    f.size = asideSize(); f.x = at.x; f.y = at.y + Math.sin(time * 2.4 + i * 1.7) * baseR * f.size * .1;
    if (Math.sin(time * .9 + i * 1.6) > .995) { f.giggle = .5; f.tongue = 1; }
    introCoil(f, dt, i + 1);
  }
}
// Cobra pose: the head rears up facing the child, the neck drops straight down with a gentle S-sway,
// and the rest of the body rests in a flattened coil on the ground behind it.
function introCoil(s, dt, k) {
  const R = baseR * s.size, sp = R * .3, n = s.len * 2 + 6, neck = Math.round(n * .34);
  const sway = Math.sin(time * 1.6 + k);
  s.trail.length = 0;
  let x = s.x, y = s.y;
  for (let i = 0; i <= neck; i++) {
    const u = i / neck;
    s.trail.push({ x: x + Math.sin(u * Math.PI * 1.25 + time * 1.8 + k) * R * .55 * u, y, z: 0 });
    y += sp;
  }
  const cx0 = x + R * .9, cy0 = y, rest = n - neck;
  s.coilBase = { x: cx0, y: cy0, r: R * 2.9 };
  for (let i = 1; i <= rest; i++) {
    const u = i / rest, ang = Math.PI - u * Math.PI * 2.3 + sway * .05, rad = R * (2.7 - 1.4 * u);
    s.trail.push({ x: cx0 + Math.cos(ang) * rad, y: cy0 + Math.sin(ang) * rad * .45, z: 0 });
  }
  s.phase += dt * 3; sampleSegs(s); tickFace(s, dt);
  s.look = { x: s.x, y: s.y + 400 };
}

function drawIntro() {
  if (!intro.on || intro.phase === 'wait') { meetChrome(false); return; }
  const s = intro.snake;
  if (intro.friends) { // first launch: the painted meadow, fading away as the chosen snake flies to the map
    const bg = meetBackdrop(), a = intro.phase === 'out' ? intro.veil : 1;
    cx.save(); cx.globalAlpha = a;
    if (bg) cx.drawImage(bg, 0, 0, W, H); else { cx.fillStyle = '#fffaf0'; cx.fillRect(0, 0, W, H); }
    cx.restore();
    meetChrome(intro.phase !== 'out');
  } else { cx.fillStyle = `rgba(255,251,237,${.6 * intro.veil})`; cx.fillRect(0, 0, W, H); }
  if (intro.phase === 'pick') {
    intro.picks.forEach((p, i) => { meetRing(p, Math.min(1, intro.t / .9)); introShadow(p); drawSnake(p); });
    if (intro.t > .8) drawMeetLine(snakeDialogue.whoPlay || 'Who will you play with?');
    if (intro.t > 3) { const p = intro.picks[Math.floor((intro.t - 3) / 1.6) % intro.picks.length]; meetPointer(p); }
    return;
  }
  if (intro.meet >= 0) {
    for (let i = 0; i < intro.meet; i++) { introShadow(intro.friends[i]); drawSnake(intro.friends[i]); }
    if (intro.phase !== 'aside') meetRing(s, Math.min(1, intro.t / .4));
  }
  introShadow(s); drawSnake(s);
  if (intro.text) drawIntroBubble(intro.text, s);
  if (intro.meet >= 0) meetDots();
}
// ---- Meet-the-friends backdrop: a painted meadow (cover-fit) with the game's own painted bushes, flowers and sun
// at the corners, so it reads well both ways round. Painted once per screen size. ----
const meetArt = {};
function meetImg(name) { let im = meetArt[name]; if (!im) { im = meetArt[name] = new Image(); im.src = name; } return im; }
const meetCanvas = document.createElement('canvas'); let meetKey = '';
function meetBackdrop() {
  const port = meetPortrait(), key = W + 'x' + H + (port ? 'p' : 'l');
  if (meetKey === key) return meetCanvas;
  const base = meetImg(port ? 'meet-port.jpg' : 'meet-land.jpg'), bush = meetImg('bush-wc.png'), flower = meetImg('flower-wc.png'),
    cup = meetImg('buttercup-wc.png'), sun = meetImg('sun-wc.png');
  if (![base, bush, flower, cup, sun].every(im => im.complete && (im.naturalWidth || im.failed))) return null;
  meetCanvas.width = Math.round(W * DPR); meetCanvas.height = Math.round(H * DPR);
  const g = meetCanvas.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (base.naturalWidth) { const k = Math.max(W / base.naturalWidth, H / base.naturalHeight), w = base.naturalWidth * k, h = base.naturalHeight * k;
    g.drawImage(base, (W - w) / 2, (H - h) / 2, w, h); } else { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); }
  const U = Math.min(W, H);
  const put = (im, x, y, w, flip) => { if (!im.naturalWidth) return; const h = w * im.naturalHeight / im.naturalWidth;
    g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(im, -w / 2, -h, w, h); g.restore(); };
  put(sun, W - U * .14, U * .26, U * .2);
  for (const side of [0, 1]) { // a bush with flowers tucked against each bottom corner, mirrored
    const X = v => side ? W - v : v;
    put(bush, X(U * .02), H + U * .05, U * .36, side);
    put(bush, X(U * .17), H + U * .06, U * .22, !side);
    put(flower, X(U * .22), H - U * .005, U * .09, side);
    put(cup, X(U * .08), H - U * .09, U * .075, !side);
    put(flower, X(U * .3), H + U * .01, U * .065, !side);
    if (!port) put(cup, X(U * .36), H - U * .02, U * .055, side);
  }
  meetKey = key; return meetCanvas;
}
// Hide the map's buttons while the friends say hello, so the screen is only the meadow and the snakes.
let meetHidden = false;
function meetChrome(on) {
  if (on === meetHidden) return; meetHidden = on;
  let st = document.getElementById('meetStyle');
  if (!st) { st = document.createElement('style'); st.id = 'meetStyle'; st.textContent = 'body.meeting > :not(canvas):not(script){visibility:hidden}'; document.head.appendChild(st); }
  document.body.classList.toggle('meeting', on);
}
function meetRgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function meetRing(p, a) { // a dashed ring of the friend's colour on the grass under its coil
  const b = p.coilBase; if (!b) return; const rx = b.r * 1.12;
  cx.save(); cx.strokeStyle = meetRgba(p.pick.a, .5 * a); cx.lineWidth = Math.max(3, rx * .06); cx.setLineDash([rx * .12, rx * .1]);
  cx.lineDashOffset = -time * rx * .15;
  cx.beginPath(); cx.ellipse(b.x, b.y + b.r * .2, rx, rx * .36, 0, 0, Math.PI * 2); cx.stroke(); cx.restore();
}
function meetDots() { // who has said hello so far
  const r = Math.max(5, Math.min(W, H) * .009);
  intro.friends.forEach((f, i) => { cx.fillStyle = i <= intro.meet ? f.pick.a : 'rgba(40,60,50,.15)';
    cx.beginPath(); cx.arc(W / 2 + (i - 1.5) * r * 4, H - r * 3, i === intro.meet ? r * 1.4 : r, 0, Math.PI * 2); cx.fill(); });
}
function meetPointer(p) { // the painted finger taps beside a friend now and then
  const im = typeof iconImage === 'function' && iconImage('hand'); if (!im || !im.naturalWidth) return;
  const R = baseR * p.size, w = Math.min(W, H) * .08, h = w * im.naturalHeight / im.naturalWidth, bob = Math.abs(Math.sin(time * 4)) * w * .18;
  cx.save(); cx.translate(p.x + R * 2.3, p.y + R * .6 + bob); cx.rotate(-.35); cx.drawImage(im, -w / 2, 0, w, h); cx.restore();
}
function drawMeetLine(text) { // the narrator's question, in a paper bubble at the top
  const fs = Math.round(clamp(Math.min(W, H) * .055, 22, 46)); cx.font = typeFont('heavy', fs);
  const w = Math.min(W - 24, cx.measureText(text).width + fs * 1.6), h = fs * 1.9, x = W / 2, y = Math.max(h * .5 + 12, H * .07);
  const pop = Math.min(1, (intro.t - .8) / .25), sc = .6 + .4 * easeBack(pop);
  cx.save(); cx.translate(x, y); cx.scale(sc, sc); cx.globalAlpha = pop;
  cx.shadowColor = 'rgba(24,55,46,.22)'; cx.shadowBlur = 18; cx.shadowOffsetY = 6; cx.fillStyle = '#fffbed';
  cx.beginPath(); roundedRect(-w / 2, -h / 2, w, h, h * .48); cx.fill(); cx.shadowColor = 'transparent';
  cx.fillStyle = '#203f3c'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(text, 0, fs * .06, w - fs); cx.restore();
}
// The normal shadow traces every body circle on the ground, which shows as scalloped rings beside an upright neck.
// A sitting cobra casts one soft pool under its coil instead.
function introShadow(s) {
  const b = s.coilBase; if (!b) return;
  const g = cx.createRadialGradient(b.x, b.y + b.r * .2, 0, b.x, b.y + b.r * .2, b.r);
  g.addColorStop(0, 'rgba(40,60,40,.22)'); g.addColorStop(1, 'rgba(40,60,40,0)');
  cx.save(); cx.translate(0, b.y + b.r * .2); cx.scale(1, .4); cx.translate(0, -(b.y + b.r * .2));
  cx.fillStyle = g; cx.beginPath(); cx.arc(b.x, b.y + b.r * .2, b.r, 0, Math.PI * 2); cx.fill(); cx.restore();
}
function drawIntroBubble(text, s) {
  const R = baseR * s.size, fs = Math.round(clamp(Math.min(W, H) * .075, 24, 54));
  cx.font = typeFont('heavy', fs);
  const pop = Math.min(1, intro.t / .25), sc = .6 + .4 * easeBack(pop);
  const w = cx.measureText(text).width + fs * 1.3, h = fs * 1.9;
  const maxW = W - 24, k = Math.min(1, maxW / w);
  const bx = clamp(s.x, w * k / 2 + 12, W - w * k / 2 - 12), by = Math.max(h * k / 2 + 12, s.y - R * 2.3 - h * .5);
  cx.save(); cx.translate(bx, by); cx.scale(sc * k, sc * k); cx.globalAlpha = pop;
  cx.shadowColor = 'rgba(24,55,46,.22)'; cx.shadowBlur = 18; cx.shadowOffsetY = 6;
  cx.fillStyle = '#fffbed';
  cx.beginPath(); roundedRect(-w / 2, -h / 2, w, h, h * .48); cx.fill();
  cx.beginPath(); const tx = clamp((s.x - bx) / (sc * k), -w / 2 + h * .5, w / 2 - h * .5);
  cx.moveTo(tx - fs * .45, h / 2 - 2); cx.quadraticCurveTo(tx, h / 2 + fs * .9, tx + fs * .1, h / 2 + fs * .95);
  cx.quadraticCurveTo(tx + fs * .2, h / 2 + fs * .4, tx + fs * .5, h / 2 - 2); cx.fill();
  cx.shadowColor = 'transparent';
  cx.fillStyle = '#203f3c'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.fillText(text, 0, fs * .06);
  cx.restore();
}


