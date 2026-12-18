/* ---- Thinking help: grown out of the educational review, problem solving first ----
   1. A gentler hint ladder. When the child is stuck, the snake first lets a sparkle twinkle where the answer is,
      then wonders aloud with a clue (clueN), and only then says the old hint (hintN) and shows the pointing hand.
      Help waits longer as the child progresses (levels finished, levels solved without the hand), never by age.
   2. "Oops!" on a miss. A marching snake that goes past its nest says "Oops! What could we change?"
      Nothing is lost; whatever the child built stays where it is.
   3. Level 6, "plan, then go". The snake naps while the child lays a log over the stream where the snake will cross,
      then a tap wakes it and it marches straight ahead. If the bridge is off its path, the snake turns back at the water,
      says "Oops!" and pops back to bed with the log still in place, so the child moves it and tries again.
   4. No free wins on levels 3 and 4, and finished levels come back a little different (nest moves, wider stream).
   5. The map shows only real levels (no extra free-play stop at the end of the path).
   6. Level 7, "choose": rock or log? Rocks sink in the stream; only the log makes a bridge.
   7. Level 8, "two steps": lay the bridge, then lead the lazy snake over it with strawberries.
   8. Plan-then-go (level 6) moves to the end of the path, as the hardest stop.
   9. Win lines that say what the child did, and the strawberry level counting up to 5, then asking "How many?".
   10. Settings for grown-ups: a "Play together" card and an optional sleepy-snake rest stop (off unless switched on).
   12. One set of rules on every level (see that section), then level 9 (colour nests) and level 10 (round a rock wall).
   15. Lazy and homesick snakes look and sound different.  16. A prize for every level, flying onto the snake.
   17. The snake maker opens from the map.
   Loaded after the main game script, so it can add to LEVELS and wrap a few game functions without editing them.
   New lines fall back to the device voice until recorded clips (voices/<snake>/<id>.wav) exist. */
Object.assign(snakeDialogue, { // short lines: the players are 2.5 and 4
  clue1: "Where are the strawberries?",
  clue2: "Make me a strawberry path!",
  clue3: "What can I bump into?",
  clue4: "When should I turn?",
  clue5: "How can I cross the water?",
  goal6: "Make a bridge on my path. Then tap me!",
  clue6: "Where will I cross?",
  hint6: "Put the log on my path.",
  wake6: "Ready? Tap me!",
  oops: "Oops! What can we change?",
  oops6: "Oops! Let's try again."
});

/* ---------- 1. hint ladder ---------- */
// Seconds without a touch before each rung. Early, for a 2.5-year-old; level 4's timing hint and level 6 (for the
// 4-year-old) have their own. Replays of a finished level wait a little longer, so he gets a go at working it out.
const LADDERS = { all: { sparkle: 4, clue: 8, hand: 13 }, 4: { sparkle: 2, clue: 6, hand: 10 }, 6: { sparkle: 7, clue: 13, hand: 21 } };
LADDERS[7] = LADDERS[8] = { sparkle: 5, clue: 10, hand: 16 }; // the later levels are for the 4-year-old
// The ladder stretches as he grows, from what he has done rather than his age: each finished level, and each time
// he has solved this level before without the pointing hand, gives him a little longer to think before help comes.
function hintPace() {
  const done = LEVELS.filter(l => progress.done[l.id]).length, solo = (progress.solo || {})[LEVEL.id] || 0;
  return (1 + Math.min(.5, done * .07)) * (1 + Math.min(.6, solo * .2)) * (progress.done[LEVEL.id] ? 1.25 : 1);
}
function ladderAt(step) {
  if (!LEVEL) return Infinity;
  return (LADDERS[LEVEL.id] || LADDERS.all)[step] * hintPace();
}
function lineFor(kind) { // a level may pick its line on the fly (level 6 says "tap me" once the bridge is on its path)
  const id = LEVEL.line ? LEVEL.line(kind) : kind + LEVEL.id;
  return snakeDialogue[id] ? id : null;
}
// Replaces voice.js's single "say the hint once" with clue first, hint later. Called every frame from updateLevel.
guideIfIdle = function () {
  if (ls.won || !LEVEL.hint) return;
  if (ls.idle < (ls.ladderIdle || 0)) ls.clued = ls.hinted = false; // he touched something: a fresh ladder next time
  ls.ladderIdle = ls.idle;
  if (!ls.clued && ls.idle > ladderAt('clue') && LEVEL.hint()) { ls.clued = true; const id = lineFor('clue'); if (id) narrate(id); }
  else if (!ls.hinted && ls.idle > ladderAt('hand') && LEVEL.hint()) { ls.hinted = true; const id = lineFor('hint'); if (id) narrate(id); }
};
const drawHandNow = drawHand;
// drawLevelOverlay asks for the hand early; show only a sparkle on the answer until the last rung.
drawHand = function (h) {
  if (ls.idle > ladderAt('hand')) { ls.handShown = true; return drawHandNow(h); }
  if (ls.idle > ladderAt('sparkle')) drawSparkle(h.kind === 'drag' ? h.tx : h.x, h.kind === 'drag' ? h.ty : h.y);
};
function drawSparkle(x, y) {
  const q = (time * .8) % 1;
  cx.save();
  cx.strokeStyle = `rgba(255,236,120,${.75 * (1 - q)})`; cx.lineWidth = 4 * S;
  cx.beginPath(); cx.arc(x, y, 10 * S + q * 30 * S, 0, TAU); cx.stroke();
  for (let i = 0; i < 4; i++) { // four little twinkles turning around the spot
    const a = time * 1.5 + i * TAU / 4, r = 24 * S, k = .5 + .5 * Math.sin(time * 5 + i * 2);
    cx.save(); cx.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); cx.rotate(a);
    cx.fillStyle = `rgba(255,250,200,${.4 + .6 * k})`; cx.beginPath();
    for (let j = 0; j < 8; j++) { const rr = (j % 2 ? 2 : 6) * S * (.7 + .5 * k), b = j * Math.PI / 4; cx.lineTo(Math.cos(b) * rr, Math.sin(b) * rr); }
    cx.fill(); cx.restore();
  }
  cx.restore();
}

/* ---------- 2. "Oops!" when a marching snake goes past its nest ---------- */
// On levels 3 and 4 the snake bounces off the screen's edges long before it reaches them, so a miss is
// "it just went past the nest and is heading away": the moment a rock or a tap could have sent it home.
function missedNest(s) {
  const n = ls.nest; if (!n) return false;
  const dx = s.x - n.x, away = Math.sign(dx) === Math.sign(Math.cos(s.ang)) && Math.abs(Math.cos(s.ang)) > .3;
  return away && Math.abs(dx) > n.r * 1.6 && Math.abs(dx) < n.r * 2.6;
}
// Level 6 marches along a straight line, so there a miss is reaching the left or right edge.
function missedEdge(s) {
  const B = bounds(), m = 34 * S, n = ls.nest;
  if (n && Math.hypot(s.x - n.x, s.y - n.y) < n.r * 2) return false;
  return s.x < B.x0 + m || s.x > B.x1 - m;
}
const updateLevelNow = updateLevel;
updateLevel = function (dt) {
  updateLevelNow(dt);
  if (!LEVEL || ls.won) return;
  const s = snakes[0];
  if (LEVEL.id === 6) return planCheck(s);
  if (!s || !s.march || s.sleep || ls.t < 4) return;
  if (missedNest(s) && ls.t - (ls.oopsT || -99) > 14) { // at most one "Oops" every 14 s
    ls.oopsT = ls.t; s.giggle = .4;
    narrate('oops');
  }
};

/* ---------- 3. Level 6: plan, then go ---------- */
function planReset(said) { // back to bed at the start; the child's bridge stays put
  const old = snakes[0];
  if (old) { poof(old.x, old.y - old.z); snakes.splice(snakes.indexOf(old), 1); }
  napper();
  ls.plan = 'set'; ls.idle = 0; showTray(true);
  if (said) narrate(said);
}
function napper() { // the snake asleep at the start, facing right, its body curled up behind it
  const s = playerSnake(ls.start.x, ls.start.y), sp = baseR * s.size * .3;
  s.ang = s.marchAng = 0; s.sleep = true; s.sleepT = 2;
  let x = s.x, y = s.y, a = Math.PI; // walk backward from the head, bending round into a loose coil
  s.trail = s.trail.map((_, i) => { if (i) { x += Math.cos(a) * sp; y += Math.sin(a) * sp; a += i < 6 ? 0 : .11; } return { x, y, z: 0 }; });
  sampleSegs(s);
  return s;
}
// While it naps, a little dotted arrow off its nose shows "I always go straight this way".
const drawLevelOverlayNow = drawLevelOverlay;
drawLevelOverlay = function () {
  const s = snakes[0];
  if (LEVEL && LEVEL.id === 6 && ls.plan === 'set' && s && s.sleep) {
    const R = baseR * s.size, x0 = s.x + R * 1.6, y = s.y - s.z, len = 70 * S, k = (time * .8) % 1;
    cx.save(); cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.fillStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = 5 * S; cx.lineCap = 'round';
    cx.setLineDash([2, 13 * S]); cx.lineDashOffset = -k * 15 * S;
    cx.beginPath(); cx.moveTo(x0, y); cx.lineTo(x0 + len, y); cx.stroke(); cx.setLineDash([]);
    cx.beginPath(); cx.moveTo(x0 + len + 14 * S, y); cx.lineTo(x0 + len, y - 9 * S); cx.lineTo(x0 + len, y + 9 * S); cx.fill();
    cx.restore();
  }
  drawLevelOverlayNow();
  // drawLevelOverlay only asks for a hint after 7 s (3 s on level 4); the sparkle may start before that.
  const early = LEVEL.id === 4 ? 3 : 7;
  if (LEVEL && !ls.won && LEVEL.hint && ls.idle > ladderAt('sparkle') && ls.idle <= early) { const h = LEVEL.hint(); if (h) drawHand(h); }
};
function wakeToGo(s) {
  if (ls.plan !== 'set' || !s.sleep) return;
  s.sleep = false; s.march = true; s.ang = s.marchAng = 0; s.vz = 300 * S; s.giggle = .6;
  ls.plan = 'go'; ls.goT = ls.t; showTray(false); SFX.boing();
  burst(s.x, s.y - s.z - baseR, 7, { c: ['#fff', s.pal.b], shape: 'star', size: 7, g: 0, life: .6 });
}
function planCheck(s) {
  if (ls.plan !== 'go' || !s || s.sleep) return;
  const ran = ls.t - ls.goT;
  if ((ran > 1.5 && missedEdge(s)) || ran > 20) { SFX.thud(); setTimeout(() => { if (LEVEL && LEVEL.id === 6 && !ls.won) planReset('oops6'); }, 500); ls.plan = 'oops'; }
}
function showTray(on) { const t = document.getElementById('tray'); if (t) t.style.visibility = on ? '' : 'hidden'; }
const childLog = () => props.find(p => p.kind === 'log' && p.bridge && !p.held);
// A bridge dropped close to the snake's line settles onto it, so a near miss by a small finger still counts.
const snapLogNow = snapLog;
snapLog = function (p) {
  snapLogNow(p);
  if (LEVEL && LEVEL.id === 6 && p && p.bridge && Math.abs(p.y - ls.start.y) < 40 * S) p.y = ls.start.y;
};
// Marches along its line (so a shallow phone screen's edges don't push it off); once the water turns it back, it heads home left.
function planBrain(s) {
  if (!s.march) return null;
  const back = Math.cos(s.marchAng) < 0, st = ls.stream;
  s.wp = !back && s.x > st.x0 - 170 * S && s.x < st.x1 + 60 * S ? 1 : 0; // stop wiggling and line up before the water
  return { x: s.x + (back ? -300 : 300) * S, y: ls.start.y, spd: .95, turnK: 2.6 };
}
LEVELS.push({ id: 6, icon: '💤', reward: null, tools: ['log'], maxOf: { log: 1 }, bubble: 'nest', onTapSnake: wakeToGo,
  setup(B, c) { // the snake naps on the left and will march straight right, across the stream, into its nest
    ls.stream = { x0: c.x - 48 * S, x1: c.x + 48 * S };
    // The line moves a little each time, but stays clear of the top and bottom, where the edge would steer it off course.
    const m = 70 * S + 28 * S, y = (B.y1 - B.y0) > 2 * m ? rnd(B.y0 + m, B.y1 - m) : c.y;
    ls.nest = place('nest', B.x1 - 90 * S, y, { r: 54 * S });
    ls.start = { x: B.x0 + 90 * S, y };
    napper();
    ls.plan = 'set';
  },
  brain: planBrain, goal: nestGoal,
  line(kind) { const l = childLog(); return l && Math.abs(l.y - ls.start.y) < 1 ? 'wake6' : kind + '6'; },
  hint() {
    const s = snakes[0]; if (!s || ls.plan !== 'set') return null;
    const l = childLog();
    if (l && Math.abs(l.y - ls.start.y) < 1) return { kind: 'tap', x: s.x, y: s.y - s.z };
    const r = trayRect('log'); if (!r) return null;
    return { kind: 'drag', x: r.x, y: r.y, tx: (ls.stream.x0 + ls.stream.x1) / 2, ty: ls.start.y };
  } });

const setUINow = setUI;
setUI = function () { setUINow(); if (!LEVEL || LEVEL.id !== 6 || ls.plan !== 'go') showTray(true); };
const showWinNow = showWin;
showWin = function () { if (LEVEL && !LEVEL.reward) ls.newReward = false; showWinNow(); };

/* ---------- 4. No free wins, and replays that grow ---------- */
// On levels 3 and 4 the marching snake used to bounce around until it landed in the nest by itself, which teaches
// that waiting works. Now the nest only counts once the child has done the level's move: put out a rock, or tap to turn.
const lv = id => LEVELS.find(l => l.id === id);
for (const id of [3, 4]) {
  const L = lv(id), goalNow = L.goal;
  L.goal = () => (ls.acted || (id === 3 && props.some(p => p.kind === 'rock' && !p.fixed))) && goalNow();
}
{ const L = lv(4), tapNow = L.onTapSnake; L.onTapSnake = s => { ls.acted = true; tapNow(s); }; }

// A finished level comes back a little different each time: the nest moves, and the stream gets wider.
const BAND = (B, k) => [B.y0 + (B.y1 - B.y0) * (.5 - k), B.y0 + (B.y1 - B.y0) * (.5 + k)];
const REPLAY = {
  2(B, c) { // the nest hides in another corner, farther from where the snake naps
    const spots = [[B.x1 - 100 * S, B.y0 + 40 * S], [c.x + 60 * S, B.y1 - 30 * S], [B.x1 - 100 * S, B.y1 - 30 * S]];
    return pick(spots);
  },
  3(B, c) { const [y0, y1] = BAND(B, .22); return [c.x + rnd(-60, 220) * S, rnd(y0, y1)]; },
  4(B, c) { const [y0, y1] = BAND(B, .22); return [c.x + rnd(-80, 220) * S, Math.min(rnd(y0, y1), B.y1 - 140 * S)]; },
  5(B, c) { ls.stream = { x0: c.x - 85 * S, x1: c.x + 85 * S }; const [y0, y1] = BAND(B, .25); return [B.x1 - 90 * S, rnd(y0, y1)]; }
};
for (const id in REPLAY) {
  const L = lv(+id), setupNow = L.setup;
  L.setup = (B, c) => {
    setupNow(B, c);
    if (!progress.done[L.id] || !ls.nest) return;
    const [x, y] = REPLAY[id](B, c);
    ls.nest.x = clamp(x, B.x0 + 70 * S, B.x1 - 70 * S); ls.nest.y = clamp(y, B.y0 + 30 * S, B.y1 - 30 * S);
  };
}

/* ---------- 5. The map shows only real levels ---------- */
// The path used to end in an extra, always-open stop that opened free play, which looked like a level not yet earned.
// Free play keeps its own button in the corner.
const mapStonesNow = mapStones;
mapStones = function () { return mapStonesNow().filter(p => LEVELS[p.i]); };

/* ---------- 6. Level 7, Choose: rock or log? ---------- */
// The tray offers both. A rock dropped in the stream sinks with a splash; only the log makes a bridge.
Object.assign(snakeDialogue, {
  goal7: "Help me cross! Rock or log?",
  clue7: "Which one makes a bridge?",
  hint7: "Try the log!",
  sink7: "Splash! Rocks sink. Try another!",
  win7: "The log! Good choice!"
});
function sinkRocks() { // any rock let go over the water sinks: the answer to "will a rock work?"
  const st = ls.stream; if (!st) return;
  for (const p of props.slice()) if (p.kind === 'rock' && !p.fixed && !p.held && p.z < 3 && p.x > st.x0 - 10 * S && p.x < st.x1 + 10 * S) {
    props.splice(props.indexOf(p), 1);
    burst(p.x, p.y, 18, { c: ['#fff', '#bfe6ff', '#3fa9e8'], size: 7, up: -160, g: 420, min: 60, max: 200, life: .8 });
    SFX.gulp();
    if (ls.t - (ls.sinkT || -99) > 6) { ls.sinkT = ls.t; narrate('sink7'); }
  }
}
LEVELS.push({ id: 7, icon: '🤔', reward: null, tools: ['rock', 'log'], maxOf: { rock: 2, log: 1 }, bubble: 'nest',
  setup(B, c) {
    ls.stream = { x0: c.x - 55 * S, x1: c.x + 55 * S };
    const [y0, y1] = BAND(B, .2);
    ls.nest = place('nest', B.x1 - 90 * S, rnd(y0, y1), { r: 54 * S });
    playerSnake(B.x0 + 90 * S, c.y + 20 * S).ang = 0;
  },
  brain: bridgeBrain, goal: nestGoal,
  hint() { if (props.some(p => p.bridge && !p.held)) return null; const r = trayRect('log'); return r && { kind: 'drag', x: r.x, y: r.y, tx: (ls.stream.x0 + ls.stream.x1) / 2, ty: snakes[0] ? snakes[0].y : H / 2 }; } });

/* ---------- 7. Level 8, Two steps: a bridge, then a strawberry path ---------- */
// The lazy snake from level 2 lives across a stream from its nest. It only goes where strawberries lead it,
// and it can't swim, so he has to lay the log first and then lead it over with strawberries.
Object.assign(snakeDialogue, {
  goal8: "Make a bridge. Then a strawberry path!",
  clue8: "What comes first?",
  hint8: "First, the log over the water.",
  hint8b: "Now strawberries over the bridge!",
  win8: "Two steps! You did it!"
});
LEVELS.push({ id: 8, icon: '🌉', reward: null, tools: ['log', 'food'], maxOf: { log: 1 }, tapFood: true, foodRange: 290, bubble: 'nest',
  setup(B, c) {
    ls.stream = { x0: c.x - 48 * S, x1: c.x + 48 * S };
    const [y0, y1] = BAND(B, .25);
    ls.nest = place('nest', B.x1 - 90 * S, y1, { r: 54 * S });
    const s = playerSnake(B.x0 + 100 * S, y0); s.leash = { x: s.x, y: s.y };
  },
  brain: leashBrain, goal: nestGoal,
  line(kind) { return kind === 'hint' && childBridge() ? 'hint8b' : kind + '8'; },
  hint() {
    const s = snakes[0], n = ls.nest, st = ls.stream; if (!s) return null;
    const b = childBridge();
    if (!b) { const r = trayRect('log'); return r && { kind: 'drag', x: r.x, y: r.y, tx: (st.x0 + st.x1) / 2, ty: s.y }; }
    // the next strawberry: toward the bridge's near end, then its far end, then the nest
    const goal = s.x < st.x0 - 20 * S ? { x: st.x0 - 55 * S, y: b.y } : s.x < st.x1 + 30 * S ? { x: st.x1 + 70 * S, y: b.y } : n;
    const d = Math.hypot(goal.x - s.x, goal.y - s.y) || 1, k = Math.min(1, 150 * S / d);
    return { kind: 'tap', x: s.x + (goal.x - s.x) * k, y: s.y + (goal.y - s.y) * k };
  } });
const childBridge = () => props.find(p => p.kind === 'log' && p.bridge && !p.held);
{ // the water check runs for levels 7 and 8 alongside the other per-frame checks
  const upd = updateLevel;
  updateLevel = function (dt) { upd(dt); if (LEVEL && (LEVEL.id === 7) && !ls.won) sinkRocks(); };
}

/* ---------- 8. Plan-then-go comes last ---------- */
// Planning before acting is the hardest skill on the path, so level 6 now sits after levels 7 and 8.
// Ids stay the same, so finished levels keep their stars.
{ const i = LEVELS.findIndex(l => l.id === 6); if (i >= 0) LEVELS.push(LEVELS.splice(i, 1)[0]); }

/* ---------- 9. Win lines that say what he did ---------- */
// win1 to win5 live in dialogue.js; these are the levels added here.
Object.assign(snakeDialogue, {
  win6: "You put the bridge right on my path!",
  win7: "You picked the log! It made a bridge!",
  win8: "Bridge first, then strawberries! You did it!"
});
// Remember when he solved a level without the pointing hand, so next time help waits a little longer.
{
  const winNow = win;
  win = function () {
    const id = LEVEL && LEVEL.id;
    progress.solo = progress.solo || {};
    if (id) progress.solo[id] = ls.handShown ? Math.max(0, (progress.solo[id] || 0) - 1) : (progress.solo[id] || 0) + 1;
    if (id === 1) progress.count1 = Math.min(5, Math.max(3, (progress.count1 || 3) + 1)); // next time, one more strawberry
    winNow(); // saves progress
    sessionWins++;
  };
}

/* ---------- 10. Counting up to 5, then "How many?" ---------- */
// The strawberry level asks for 3 the first time, then 4, then 5. When the snake has eaten them all it asks
// "How many did I eat?" and offers three answers, each a numeral with that many dots. The right answer gets
// "Yes! Four!"; any other answer gets "Let's count together!" and the snake counts them out, lighting each one.
Object.assign(snakeDialogue, {
  three: "Three!", four: "Four!", five: "Five!",
  goal1b: "Feed me four strawberries! Tap the bush.",
  goal1c: "Feed me five strawberries! Tap the bush.",
  more3: "Three more!", more4: "Four more!",
  howmany: "How many did I eat?",
  right3: "Yes! Three!", right4: "Yes! Four!", right5: "Yes! Five!",
  letscount: "Let's count together!"
});
const NUM_LINE = ['', 'one', 'two', 'three', 'four', 'five'];
const L1 = LEVELS.find(l => l.id === 1);
{
  const setupNow = L1.setup, hintNow = L1.hint;
  L1.setup = (B, c) => {
    setupNow(B, c);
    ls.target = Math.min(5, Math.max(3, progress.count1 || 3)); ls.counted = false; ls.seen = 0; ls.lit = -1;
    if (ls.target !== 3) ls.bubbleT = 0; // the thought bubble always pictures three
  };
  L1.goal = () => !!ls.counted;
  L1.hint = () => ls.eaten >= ls.target ? null : hintNow();
  L1.hud = function () {
    const n = ls.target || 3, gap = 50 * S, x0 = W / 2 - (n - 1) / 2 * gap, y = 48 * S;
    drawNumber(n, x0 - gap - 6 * S, y, 46 * S);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * gap, lit = ls.lit === i;
      circle(x, y, (lit ? 26 : 22) * S, lit ? '#fff3a8' : 'rgba(255,255,255,.9)');
      if (Math.min(ls.eaten, n) > i) drawApple(x, y + 2 * S, 13 * S);
      else { cx.strokeStyle = 'rgba(255,59,92,.45)'; cx.lineWidth = 3 * S; cx.setLineDash([4 * S, 4 * S]); cx.beginPath(); cx.arc(x, y, 14 * S, 0, TAU); cx.stroke(); cx.setLineDash([]); }
    }
  };
}
// The game only counts aloud up to 3 itself; counting is done here instead, for any target.
countBerry = function () {};
readGoal = function () {
  if (!LEVEL || ls.won) return;
  ls.idle = 0;
  if (LEVEL.id !== 1) return narrate('goal' + LEVEL.id);
  const left = ls.target - ls.eaten;
  if (ls.eaten >= ls.target) return narrate('howmany');
  narrate(ls.eaten > 0 ? 'more' + left : { 3: 'goal1', 4: 'goal1b', 5: 'goal1c' }[ls.target]);
};
function countTick() { // called every frame on level 1
  if (ls.won || ls.seen === undefined) return;
  if (Math.min(ls.eaten, ls.target) > ls.seen && ls.t - (ls.countT || -9) > .8) { // one number at a time, even if two land together
    const n = ++ls.seen; ls.countT = ls.t; ls.idle = 0;
    if (n < ls.target) narrate(NUM_LINE[n]);
    else { narrate(NUM_LINE[n]); setTimeout(() => { if (LEVEL && LEVEL.id === 1 && !ls.won) askHowMany(); }, 1400); }
  }
}
const howUI = document.createElement('div');
howUI.innerHTML = `<style>
#howMany{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:6;display:flex;gap:14px}
#howMany[hidden]{display:none}
#howMany button{border:none;border-radius:26px 22px 27px 21px;background:var(--ws-cream);box-shadow:0 4px 0 var(--ws-shade-a13),inset 0 0 0 3px var(--ws-white-a69);
 padding:8px 14px;min-width:84px;font:900 44px/1 'Arial Rounded MT Bold','Nunito',system-ui,sans-serif;color:var(--ws-berry-red);cursor:pointer}
#howMany i{display:block;font:14px/1 system-ui;letter-spacing:2px;color:var(--ws-berry-red);margin-top:4px}
</style><div id="howMany" hidden role="group" aria-label="${t('howMany')}"></div>`;
document.body.appendChild(howUI);
const howBox = howUI.querySelector('#howMany');
function askHowMany(again) { // again: after counting together, when "Let's try again!" was just said
  const n = ls.target, opts = [n - 1, n, n + 1].filter(v => v >= 1);
  opts.sort(() => Math.random() - .5);
  howBox.innerHTML = opts.map(v => `<button data-n="${v}" aria-label="${v}">${v}<i>${'●'.repeat(v)}</i></button>`).join('');
  howBox.hidden = false; showTray(false);
  if (!again) narrate('howmany');
}
howBox.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !LEVEL || LEVEL.id !== 1 || ls.explaining) return;
  e.stopPropagation();
  const n = ls.target;
  if (+b.dataset.n === n) { howBox.hidden = true; narrate('right' + n); SFX.note(8); setTimeout(() => { ls.counted = true; }, 900); return; }
  // not that one, and no win: "Nice try! Not four." Count them together, then he tries again (section 23)
  explainCount(b);
});
['pointerdown', 'pointerup', 'touchstart'].forEach(t => howBox.addEventListener(t, e => e.stopPropagation()));
{
  const upd = updateLevel;
  updateLevel = function (dt) { upd(dt); if (LEVEL && LEVEL.id === 1) countTick(); };
  const clearNow = clearScene;
  clearScene = function () { howBox.hidden = true; clearNow(); };
}

/* ---------- 11. Grown-up settings: "Play together" and screen breaks (the sleepy snake) ---------- */
// Rows in the "For grown-ups" page (theme.js): Play together ideas in #gsTogether, the sleepy snake in #gsBreaks.
// Sleepy snake (redesigned 2026-12-17, owner): when switched on, after 3 finished levels or 15 minutes, the next win
// ends in a nap. The child's own snake sleeps on screen with a countdown (1, 2, 5 or 10 minutes, grown-up's choice).
// A tap on the sleeping snake: "Shh... I'm sleeping. Come back in 2 minutes." When the time is up it wakes and says
// so. The nap survives closing and reopening the app. A grown-up can hold the button for 2 seconds to keep playing.
let sleepyOn = false, sessionWins = 0, napAt = Date.now(), napMin = 2;
const sleepyKey = 'wiggleSnakes.sleepy', napMinKey = 'wiggleSnakes.napMin', napUntilKey = 'wiggleSnakes.napUntil';
const NAP_CHOICES = [1, 2, 5, 10];
try { sleepyOn = localStorage.getItem(sleepyKey) === 'on'; napMin = NAP_CHOICES.indexOf(+localStorage.getItem(napMinKey)) >= 0 ? +localStorage.getItem(napMinKey) : 2; } catch (e) {}
Object.assign(snakeDialogue, {
  sleepy: "I'm so sleepy. Time for a nap. Bye bye!",
  shh1: "Shh... I'm sleeping. Come back in 1 minute.",
  shh2: "Shh... I'm sleeping. Come back in 2 minutes.",
  shh5: "Shh... I'm sleeping. Come back in 5 minutes.",
  shh10: "Shh... I'm sleeping. Come back in 10 minutes.",
  shhSoon: "Shh... I'm sleeping. Come back soon.",
  napAwake: "I'm awake! Let's play!"
});
// Painted icon in a button (watercolor look), the emoji in the Cartoon look.
const panelPic = (name, emoji) => CLASSIC ? emoji : `<img src="ic-${name}.png" alt="" style="height:1.5em;vertical-align:middle">`;
const growUI = document.createElement('div');
growUI.innerHTML = `<style>
#together,#nap{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9;overflow:auto}
#together[hidden],#nap[hidden]{display:none}
#together{background:var(--ws-scrim-a36);touch-action:pan-y;display:flex;align-items:center;justify-content:center}
#together section{box-sizing:border-box;width:92vw;max-width:460px;max-height:90vh;overflow:auto;font-family:var(--font-body);font-size:var(--type-body);line-height:var(--type-lh-body);color:var(--ws-pond-ink);border-radius:30px 26px 32px 24px;padding:18px 20px;background:var(--ws-cream);box-shadow:0 8px 25px var(--ws-shadow-green-a22);position:relative}
#together h2{font-size:var(--type-heading);font-weight:var(--type-w-heavy);line-height:var(--type-lh-tight);margin:10px 44px 6px;text-align:center}
#together h3{font-size:var(--type-body);font-weight:var(--type-w-heavy);line-height:var(--type-lh-ui);margin:14px 0 4px}
#together ul{margin:0;padding-left:20px}
#together li{margin:4px 0}
#together .gsX{position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;border:none;background:var(--ws-white-a82);font-size:20px;font-weight:var(--type-w-bold);line-height:1;font-family:inherit;color:var(--ws-pond-ink);cursor:pointer}
#looks .napLen{display:flex;align-items:center;padding:4px 12px 12px 16px;font-size:var(--type-body);font-weight:var(--type-w-bold);line-height:var(--type-lh-ui);color:var(--ws-pond-ink)}
#looks .napLen[hidden]{display:none}
#looks .napLen span{flex:1;min-width:0;padding-right:8px}
#looks .napLen .gsSeg{margin:0;flex:none}
#looks .napLen .gsSeg button{min-width:46px}
#nap{background:radial-gradient(circle at 70% 20%,var(--ws-dusk),var(--ws-night) 70%);color:var(--ws-parchment);text-align:center;font-family:var(--font-body);font-size:var(--type-body);line-height:var(--type-lh-body);touch-action:none;display:flex;align-items:center;justify-content:center;-webkit-user-select:none;user-select:none}
#nap .napIn{padding:16px;max-width:520px;width:100%;box-sizing:border-box}
#nap .napSnake{position:relative;width:46vmin;max-width:260px;height:46vmin;max-height:260px;margin:0 auto}
#nap .napSnake img.face{width:100%;height:100%;animation:napBreathe 3.6s ease-in-out infinite}
#nap .napSnake.awake img.face{animation:none}
#nap .zz{position:absolute;right:-8%;top:-6%;width:34%;animation:napZz 3.6s ease-in-out infinite}
#nap .napSnake.awake .zz{display:none}
#nap .say{display:inline-block;margin:6px 16px 4px;padding:12px 18px;border-radius:24px;background:var(--ws-cream);color:var(--ws-pond-ink);font-weight:var(--type-w-heavy);font-size:var(--type-bubble);line-height:var(--type-lh-ui);max-width:90%;box-sizing:border-box}
#nap .say[hidden]{display:none}
#nap .clock{font-size:var(--type-number);font-weight:var(--type-w-heavy);line-height:var(--type-lh-tight);margin:8px 0 2px}
#nap .bar{height:12px;border-radius:6px;background:var(--ws-white-a13);margin:6px auto 0;max-width:280px;overflow:hidden}
#nap .bar i{display:block;height:100%;width:0;border-radius:6px;background:var(--ws-sun)}
#nap p{margin:8px 20px}
#nap .wake{margin-top:22px;font-size:var(--type-body);font-weight:var(--type-w-bold);line-height:var(--type-lh-ui);font-family:inherit;border:none;padding:12px 18px;border-radius:22px;background:var(--ws-white-a13);color:var(--ws-parchment);position:relative;overflow:hidden;touch-action:none;min-height:48px}
#nap .wake i{position:absolute;top:0;right:0;bottom:0;left:0;width:0;background:var(--ws-white-a25)}
#nap .wake b{position:relative}
@keyframes napBreathe{0%,100%{transform:scale(1)}50%{transform:scale(1.04,.97)}}
@keyframes napZz{0%,100%{transform:translateY(0);opacity:.7}50%{transform:translateY(-10%);opacity:1}}
@media (prefers-reduced-motion:reduce){#nap .napSnake img.face,#nap .zz{animation:none}}
</style>
<div id="together" hidden role="dialog" aria-modal="true" aria-labelledby="togetherTitle"><section>
<button class="gsX" id="togetherClose" aria-label="${t('close')}">✕</button>
<h2 id="togetherTitle">${t('togetherTitle')}</h2>
${t('togetherBody')}</section></div>
<div id="nap" hidden role="dialog" aria-modal="true" aria-label="${t('napAria')}"><div class="napIn">
<div class="napSnake" id="napSnake"><img class="face" id="napFace" alt=""><img class="zz" src="ic-zzz.png" alt="" onerror="this.remove()"></div>
<div class="say" id="napSay" hidden></div>
<div class="clock" id="napClock" aria-live="polite"></div><div class="bar"><i id="napBar"></i></div>
<p><b>${t('napBreak2')}</b></p>
<button class="wake" id="napWake"><i></i><b>${t('napHold')}</b></button></div></div>`;
document.body.appendChild(growUI);
const togetherCard = growUI.querySelector('#together'), napScreen = growUI.querySelector('#nap');
{ // rows in the grown-up page
  const tog = themeUI.querySelector('#gsTogether'), brk = themeUI.querySelector('#gsBreaks');
  tog.insertAdjacentHTML('beforeend', gsRow({ label: t('playTogether'), right: gsChev, id: 'gsIdeas' }));
  const zz = CLASSIC ? '' : '<img class="gsIc" src="ic-zzz.png" alt="">';
  brk.innerHTML = gsRow({ label: t('sleepy'), sub: t('sleepySub'), id: 'gsSleepy', right: gsSwitch(sleepyOn) }).replace('<span class="gsLbl">', zz + '<span class="gsLbl">') +
    `<div class="napLen" id="gsNapLen"><span>${t('napLength')}</span><div class="gsSeg">${NAP_CHOICES.map(n => `<button data-min="${n}" aria-label="${t('minutesN', { n })}">${n}</button>`).join('')}</div></div>`;
  const sw = brk.querySelector('#gsSleepy .gsSw'), len = brk.querySelector('#gsNapLen');
  const show = () => { sw.classList.toggle('on', sleepyOn); brk.querySelector('#gsSleepy').setAttribute('aria-pressed', sleepyOn); len.hidden = !sleepyOn;
    len.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.min === napMin)); };
  show();
  tog.querySelector('#gsIdeas').addEventListener('click', e => { e.stopPropagation(); themeUI.querySelector('#looks').hidden = true; togetherCard.hidden = false; });
  brk.addEventListener('click', e => {
    e.stopPropagation();
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'gsSleepy') { sleepyOn = !sleepyOn; try { localStorage.setItem(sleepyKey, sleepyOn ? 'on' : 'off'); } catch (er) {} }
    else if (b.dataset.min) { napMin = +b.dataset.min; try { localStorage.setItem(napMinKey, napMin); } catch (er) {} }
    show();
  });
}
togetherCard.addEventListener('click', e => { e.stopPropagation(); if (e.target === togetherCard || e.target.closest('#togetherClose')) togetherCard.hidden = true; });
['pointerdown', 'pointerup', 'touchstart'].forEach(t => { togetherCard.addEventListener(t, e => e.stopPropagation()); napScreen.addEventListener(t, e => e.stopPropagation()); });

function sleepyTime() { return sleepyOn && (sessionWins >= 3 || Date.now() - napAt > 15 * 60e3); }
let napUntil = 0, napTick = null, napLen = 0, napSayT = null;
const napEl = id => napScreen.querySelector('#' + id);
function napFaceArt(asleep) {
  try { return snakeFace(Object.assign({ pal: palFrom(design), pattern: design.pattern | 0, hat: design.hat || 'none', eyes: design.eyes || 'normal', id: 0 }, asleep ? { sleep: true } : {}), 256); } catch (e) { return ''; }
}
function napSay(text, ms) {
  const say = napEl('napSay'); say.textContent = text; say.hidden = false;
  clearTimeout(napSayT); if (ms) napSayT = setTimeout(() => { say.hidden = true; }, ms);
}
function startNap(until) {
  napUntil = until; napLen = Math.max(60e3, until - Date.now());
  try { localStorage.setItem(napUntilKey, String(until)); } catch (e) {}
  napEl('napFace').src = napFaceArt(true); napEl('napSnake').classList.remove('awake'); napEl('napSay').hidden = true;
  napScreen.hidden = false; drawNapClock();
  clearInterval(napTick); napTick = setInterval(drawNapClock, 250);
}
function drawNapClock() {
  const left = Math.max(0, napUntil - Date.now()), sec = Math.ceil(left / 1000);
  napEl('napClock').textContent = Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + sec % 60;
  napEl('napBar').style.width = (100 * (1 - left / napLen)) + '%';
  if (left <= 0) napWakeUp();
}
function napWakeUp() { // time is up: the snake opens its eyes, says so, and the map comes back
  clearInterval(napTick); napTick = null;
  try { localStorage.removeItem(napUntilKey); } catch (e) {}
  napEl('napFace').src = napFaceArt(false); napEl('napSnake').classList.add('awake');
  napSay(snakeDialogue.napAwake); narrate('napAwake');
  setTimeout(endNap, 2600);
}
function endNap() {
  clearInterval(napTick); napTick = null; clearTimeout(napSayT);
  try { localStorage.removeItem(napUntilKey); } catch (e) {}
  napScreen.hidden = true; sessionWins = 0; napAt = Date.now(); goMap();
}
// A tap anywhere but the grown-up button: "Shh..." with the minutes left, rounded up.
napScreen.addEventListener('click', e => {
  if (e.target.closest('.wake') || !napTick) return;
  const mins = Math.ceil((napUntil - Date.now()) / 60e3), id = [1, 2, 5, 10].indexOf(mins) >= 0 ? 'shh' + mins : mins > 1 ? null : 'shh1';
  const text = id ? snakeDialogue[id] : t('shhN', { n: mins });
  napSay(text, 4500); if (id) narrate(id); else narrate('shhSoon');
  const f = napEl('napFace'); f.style.transform = 'scale(.94)'; setTimeout(() => { f.style.transform = ''; }, 160); SFX.tok();
});
{
  const showWinNap = showWin;
  showWin = function () {
    showWinNap();
    if (!sleepyTime()) return;
    closeWin(); narrate('sleepy');
    setTimeout(() => startNap(Date.now() + napMin * 60e3), 2200);
  };
  // A grown-up can hold the button for 2 seconds to carry on; the count starts over.
  const wake = napScreen.querySelector('.wake'), fill = wake.querySelector('i');
  let hold = null;
  const stop = () => { clearTimeout(hold); hold = null; fill.style.transition = 'none'; fill.style.width = '0'; };
  wake.addEventListener('pointerdown', () => {
    fill.style.transition = 'width 2s linear'; fill.style.width = '100%';
    hold = setTimeout(() => { stop(); endNap(); }, 2000);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => wake.addEventListener(t, stop));
  // A nap that was still going when the app closed carries on when it opens again.
  let left = 0; try { left = +localStorage.getItem(napUntilKey) - Date.now(); } catch (e) {}
  if (left > 0 && left <= 10 * 60e3 + 5e3) setTimeout(() => startNap(Date.now() + left), 300);
  else try { localStorage.removeItem(napUntilKey); } catch (e) {}
}

/* ---------- 12. One set of rules everywhere ---------- */
// What a child learns on one level should still be true on the next. Rules that used to change between levels:
// - Strawberries: tapping the grass made one on some levels but only a sparkle on the counting level. Now tapping
//   the grass drops a strawberry on every strawberry level (1, 2, 8, 9, 10); the bush still works on level 1.
// - Tapping a marching snake: it turned toward its nest on level 4, a random way on level 3, and woke it on level 6.
//   Now tapping any marching snake turns it toward its nest, on every level, and that counts as his move.
// - Sleeping: everywhere else a sleeping snake means "home, you won", but on plan-then-go it slept at the start.
//   Now it waits there awake, looking where it will go, until he taps it.
// - Marching snakes always go straight: a little dotted arrow off their nose now shows that on every marching level,
//   not only on plan-then-go, so the bridge-on-my-path rule isn't a surprise.
lv(1).tapFood = true;
function tapTurn(s) { // the one tap rule for a marching snake
  if (!s.march) return turnSnake(s);
  ls.acted = true; tapTurnToNest(s);
}
lv(3).onTapSnake = tapTurn;
lv(4).onTapSnake = tapTurn;
{ const L3 = lv(3); L3.goal = () => (ls.acted || props.some(p => p.kind === 'rock' && !p.fixed)) && nestGoal(); }
lv(6).onTapSnake = s => (ls.plan === 'set' && !s.march ? wakeToGo(s) : tapTurn(s));
lv(6).icon = '🏁';
// plan-then-go: awake and waiting instead of asleep
napper = function () {
  const s = playerSnake(ls.start.x, ls.start.y), sp = baseR * s.size * .3;
  s.ang = s.marchAng = 0; s.waiting = true;
  let x = s.x, y = s.y, a = Math.PI;
  s.trail = s.trail.map((_, i) => { if (i) { x += Math.cos(a) * sp; y += Math.sin(a) * sp; a += i < 6 ? 0 : .11; } return { x, y, z: 0 }; });
  sampleSegs(s);
  return s;
};
wakeToGo = function (s) {
  if (ls.plan !== 'set' || s.march) return;
  s.waiting = false; s.march = true; s.ang = s.marchAng = 0; s.vz = 300 * S; s.giggle = .6;
  ls.plan = 'go'; ls.goT = ls.t; showTray(false); SFX.boing();
  burst(s.x, s.y - s.z - baseR, 7, { c: ['#fff', s.pal.b], shape: 'star', size: 7, g: 0, life: .6 });
};
lv(6).brain = function (s, dt) {
  if (s.waiting) return { x: s.x + 300 * S, y: s.y, spd: .001, turnK: 6 }; // stays put, facing its way
  return planBrain(s, dt);
};
lv(6).hint = function () {
  const s = snakes[0]; if (!s || ls.plan !== 'set') return null;
  const l = childLog();
  if (l && Math.abs(l.y - ls.start.y) < 1) return { kind: 'tap', x: s.x, y: s.y - s.z };
  const r = trayRect('log'); if (!r) return null;
  return { kind: 'drag', x: r.x, y: r.y, tx: (ls.stream.x0 + ls.stream.x1) / 2, ty: ls.start.y };
};
function drawWayArrow(s) { // dotted arrow off the nose: "I go straight this way"
  const R = baseR * s.size, a = s.ang, y = s.y - s.z, len = 70 * S, k = (time * .8) % 1;
  const x0 = s.x + Math.cos(a) * R * 1.6, y0 = y + Math.sin(a) * R * 1.6, x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
  cx.save(); cx.strokeStyle = cx.fillStyle = 'rgba(255,255,255,.8)'; cx.lineWidth = 5 * S; cx.lineCap = 'round';
  cx.setLineDash([2, 13 * S]); cx.lineDashOffset = -k * 15 * S;
  cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke(); cx.setLineDash([]);
  cx.translate(x1, y1); cx.rotate(a);
  cx.beginPath(); cx.moveTo(14 * S, 0); cx.lineTo(0, -9 * S); cx.lineTo(0, 9 * S); cx.fill();
  cx.restore();
}
drawLevelOverlay = function () { // replaces the plan-then-go-only arrow with one rule for every marching snake
  const s = snakes[0];
  if (LEVEL && s && !ls.won && !s.sleep && ((LEVEL.id === 6 && ls.plan === 'set') || ([3, 4].includes(LEVEL.id) && s.march))) drawWayArrow(s);
  drawLevelOverlayNow();
  const early = LEVEL && LEVEL.id === 4 ? 3 : 7;
  if (LEVEL && !ls.won && LEVEL.hint && ls.idle > ladderAt('sparkle') && ls.idle <= early) { const h = LEVEL.hint(); if (h) drawHand(h); }
};

/* ---------- 13. Level 9, Colors: each snake to its own nest ---------- */
// Two lazy snakes and two nests, each nest ringed in one snake's colour. He leads each snake home with strawberries.
// Matching colours is a 2-year-old skill; leading two snakes without mixing them up stretches a 4-year-old.
Object.assign(snakeDialogue, {
  goal9: "Lead each of us to our color nest!",
  clue9: "Which nest is mine?",
  hint9: "Strawberries to my color nest!",
  win9: "Everyone's home! Colors match!"
});
{ // a coloured rim on a nest that belongs to one snake
  const drawNestNow = drawNest;
  drawNest = function (x, y, k = 1, glow = false) {
    drawNestNow(x, y, k, glow);
    const p = props.find(q => q.kind === 'nest' && q.tint && q.x === x && q.y === y); if (!p) return;
    cx.save(); cx.strokeStyle = p.tint; cx.lineWidth = 7 * S * k;
    cx.beginPath(); cx.ellipse(x, y, 60 * S * k, 35 * S * k, 0, 0, TAU); cx.stroke(); cx.restore();
  };
}
function colorGoal() {
  for (const s of snakes) {
    const n = s.home; if (!n || s.sleep) continue;
    if (Math.hypot(s.x - n.x, s.y - n.y) < n.r * .75) { s.sleep = true; s.sleepT = 0; SFX.note(6); }
  }
  return snakes.length > 1 && snakes.every(s => s.sleep);
}
LEVELS.push({ id: 9, icon: '🎨', reward: null, tools: ['food'], tapFood: true, foodRange: 230, bubble: 'nest',
  setup(B, c) {
    const [y0, y1] = BAND(B, .3);
    const a = playerSnake(B.x0 + 100 * S, y0); a.leash = { x: a.x, y: a.y };
    let b = addSnake(B.x0 + 100 * S, y1, 0);
    if (b.pal.a === a.pal.a) { snakes.splice(snakes.indexOf(b), 1); b = addSnake(B.x0 + 100 * S, y1, 0); }
    b.ang = 0; b.leash = { x: b.x, y: b.y };
    const top = Math.random() < .5; // which nest is on top changes, so he has to look at the colours
    a.home = place('nest', B.x1 - 90 * S, top ? y1 : y0, { r: 54 * S, tint: a.pal.a });
    b.home = place('nest', B.x1 - 90 * S, top ? y0 : y1, { r: 54 * S, tint: b.pal.a });
    ls.nest = a.home;
  },
  brain: leashBrain, goal: colorGoal,
  hint() {
    const s = snakes.find(q => !q.sleep && q.home); if (!s) return null;
    const n = s.home, d = Math.hypot(n.x - s.x, n.y - s.y) || 1, k = Math.min(1, 150 * S / d);
    return { kind: 'tap', x: s.x + (n.x - s.x) * k, y: s.y + (n.y - s.y) * k };
  } });

/* ---------- 14. Level 10, Around: lead the snake round a wall of rocks ---------- */
// A row of rocks stands between the snake and its nest, with a way round at one end. Strawberries straight at the
// wall don't get it home; he has to plan a path that goes round.
Object.assign(snakeDialogue, {
  goal10: "Rocks in the way! Lead me around!",
  clue10: "How can I get around?",
  hint10: "Strawberries around the end!",
  win10: "You found the way around!"
});
LEVELS.push({ id: 10, icon: '🧱', reward: null, tools: ['food'], tapFood: true, foodRange: 230, bubble: 'nest',
  setup(B, c) {
    const up = Math.random() < .5, x = c.x, gapY = up ? B.y0 : B.y1, h = B.y1 - B.y0;
    // rocks from the far edge to about 3/4 of the way, leaving a gap at the chosen end
    const n = Math.max(3, Math.floor(h * .7 / (40 * S)) + 1);
    for (let i = 0; i < n; i++) place('rock', x + rnd(-6, 6) * S, (up ? B.y1 - i * 40 * S : B.y0 + i * 40 * S), { r: 24 * S });
    ls.gap = { x, y: up ? B.y0 + 10 * S : B.y1 - 10 * S };
    ls.nest = place('nest', B.x1 - 100 * S, c.y + (up ? 1 : -1) * h * .2, { r: 54 * S });
    const s = playerSnake(B.x0 + 100 * S, c.y + (up ? 1 : -1) * h * .2); s.leash = { x: s.x, y: s.y };
  },
  brain: leashBrain, goal: nestGoal,
  hint() {
    const s = snakes[0], n = ls.nest, g = ls.gap; if (!s) return null;
    const goal = s.x < g.x - 40 * S && Math.abs(s.y - g.y) > 50 * S ? { x: g.x - 50 * S, y: g.y } : s.x < g.x + 40 * S ? { x: g.x + 60 * S, y: g.y } : n;
    const d = Math.hypot(goal.x - s.x, goal.y - s.y) || 1, k = Math.min(1, 150 * S / d);
    return { kind: 'tap', x: s.x + (goal.x - s.x) * k, y: s.y + (goal.y - s.y) * k };
  } });
// keep plan-then-go as the last stop on the path
{ const i = LEVELS.findIndex(l => l.id === 6); LEVELS.push(LEVELS.splice(i, 1)[0]); }

/* ---------- 15. Lazy snakes and homesick snakes look different ---------- */
// Two kinds of snake play by two habits: a homesick snake heads home and uses any bridge it finds (bridge, choose);
// a lazy snake only moves to chase a strawberry (trail, two steps, colors, around). Now the difference shows:
// the lazy snake's thought bubble pictures a strawberry leading to its nest, it yawns while it waits,
// and the first time he pauses it says "I only move for strawberries!"
Object.assign(snakeDialogue, { lazy: "I only move for strawberries!" });
const LAZY = [2, 8, 9, 10];
function drawLazyBubble(s) {
  const k = clamp(Math.min(ls.lazyT, (4 - ls.lazyT) * 3), 0, 1); if (k <= 0) return;
  cx.save(); cx.globalAlpha = k;
  const hy = s.y - s.z, bx = clamp(s.x + 70 * S, 90 * S, W - 90 * S), by = Math.max(60 * S, hy - 100 * S);
  circle(s.x + 16 * S, hy - 36 * S, 5 * S, '#fff'); circle(s.x + 30 * S, hy - 54 * S, 8 * S, '#fff');
  ell(bx, by, 86 * S, 42 * S, '#fff');
  drawApple(bx - 46 * S, by + 2 * S, 13 * S);
  cx.strokeStyle = '#c9a26b'; cx.lineWidth = 3 * S; cx.setLineDash([3 * S, 6 * S]);
  cx.beginPath(); cx.moveTo(bx - 28 * S, by + 2 * S); cx.lineTo(bx + 4 * S, by + 2 * S); cx.stroke(); cx.setLineDash([]);
  drawNest(bx + 40 * S, by + 4 * S, .5, false);
  cx.restore();
}
{
  const overlay = drawLevelOverlay;
  drawLevelOverlay = function () {
    overlay();
    if (LEVEL && LAZY.includes(LEVEL.id) && !ls.won && ls.lazyT > 0) for (const s of snakes) if (s.leash && !s.sleep) { drawLazyBubble(s); break; }
  };
  const upd = updateLevel;
  updateLevel = function (dt) {
    upd(dt);
    if (!LEVEL || !LAZY.includes(LEVEL.id) || ls.won) return;
    if (ls.lazyT === undefined) { ls.lazyT = 4; ls.bubbleT = 0; } // our own bubble replaces the nest-only one
    ls.lazyT -= dt;
    if (!treats.length) for (const s of snakes) if (s.leash && !s.sleep && Math.random() < dt / 5) { s.chomp = .6; s.yawnT = .9; } // a big yawn now and then
    for (const s of snakes) if (s.yawnT > 0) { s.yawnT -= dt; s.chomp = Math.max(s.chomp, .5); }
    if (!ls.saidLazy && ls.idle > ladderAt('sparkle') && !treats.length) { ls.saidLazy = true; ls.lazyT = 4; narrate('lazy'); }
  };
}

/* ---------- 16. A prize for every level, and it flies onto your snake ---------- */
// Levels 1-5 gave hats and cool eyes. Now every level gives something, all of it for the child's own snake:
// choose -> stripes, two steps -> lashes, colors -> rainbow, around -> big size, plan-then-go -> the garden trophy.
// On a first win the prize pops out of a big star and flies onto the snake, which puts it on and asks
// "Do I look good?". Then the win card shows. In the snake maker, prizes not won yet show faded with the picture
// of the level that gives them, so it's clear where they come from.
lv(7).reward = 'tri'; lv(8).reward = 'lashes'; lv(9).reward = 'rainbow'; lv(10).reward = 'big'; lv(6).reward = 'trophy';
Object.assign(REWARD_ICON, { tri: '〰️', lashes: '🥰', rainbow: '🌈', big: '🐍', trophy: '🏆' });
Object.assign(snakeDialogue, {
  prizeHat: "A new hat! Do I look good?",
  prizeEyes: "New eyes! Do I look good?",
  prizePattern: "New stripes! Do I look good?",
  prizeRainbow: "Rainbow colors! Do I look good?",
  prizeBig: "Wow! I can be big now!",
  prizeTrophy: "A trophy! You finished the whole garden!"
});
const PRIZE = { // what each prize does to the snake, and what it says
  bow: { hat: 'bow', line: 'prizeHat', pic: 'bow' }, flower: { hat: 'flower', line: 'prizeHat', pic: 'ic-flower' },
  party: { hat: 'party', line: 'prizeHat', pic: 'ic-party' }, crown: { hat: 'crown', line: 'prizeHat', pic: 'ic-crown' },
  cool: { eyes: 'cool', line: 'prizeEyes', pic: 'ic-glasses' }, lashes: { eyes: 'lashes', line: 'prizeEyes', pic: 'ic-lashes' },
  tri: { pattern: 2, line: 'prizePattern', pic: 'ic-stripes' }, rainbow: { pattern: 3, line: 'prizeRainbow', pic: 'ic-rainbow' },
  big: { size: 2, line: 'prizeBig', pic: 'ic-big' }, trophy: { line: 'prizeTrophy', pic: 'ic-trophy' }
};
const PRIZE_GATE = { pattern: { 2: 'tri', 3: 'rainbow' }, size: { 2: 'big' } }; // studio swatches that are prizes
const flyUI = document.createElement('div');
flyUI.innerHTML = `<style>
#prizeStar,#prizeFly{position:fixed;z-index:7;pointer-events:none;display:grid;place-items:center;left:0;top:0}
#prizeStar[hidden],#prizeFly[hidden]{display:none}
#prizeStar{font-size:110px;transform:translate(-50%,-50%) scale(0);transition:transform .45s cubic-bezier(.3,1.6,.5,1),opacity .4s}
#prizeFly{width:70px;height:70px;border-radius:50%;background:var(--ws-white);box-shadow:0 0 0 5px var(--ws-sun),0 6px 18px var(--ws-shade-a20);font-size:44px;
 transform:translate(-50%,-50%);transition:left .9s cubic-bezier(.5,0,.4,1),top .9s cubic-bezier(.4,-.4,.6,1),transform .9s}
#prizeFly img{width:76%;height:76%;object-fit:contain}
.lockmark{position:absolute;right:-4px;bottom:-4px;font-size:15px;line-height:1;background:var(--ws-white);border-radius:50%;padding:2px;box-shadow:0 1px 3px var(--ws-shade-a20)}
</style><div id="prizeStar" hidden>⭐</div><div id="prizeFly" hidden></div>`;
document.body.appendChild(flyUI);
const prizeStar = flyUI.querySelector('#prizeStar'), prizeFly = flyUI.querySelector('#prizeFly');
function wearPrize(key, s) {
  const p = PRIZE[key]; if (!p) return;
  if (p.hat) design.hat = p.hat; if (p.eyes) design.eyes = p.eyes;
  if (p.pattern != null) design.pattern = p.pattern; if (p.size != null) design.size = p.size;
  saveDesign();
  if (s) {
    Object.assign(s, { hat: design.hat, eyes: design.eyes, pattern: design.pattern });
    if (paintStudy) useStudioPaint(s);
    s.giggle = 1.6; s.tongue = 1; s.vz = 320 * S;
    burst(s.x, s.y - s.z - baseR * s.size, 16, { c: ['#fff', '#ffd23f', s.pal.b], shape: 'star', size: 8, g: 0, life: .9 });
  }
  narrate(p.line); SFX.party();
}
function flyPrize(key, done) {
  const s = snakes.find(q => !q.baby && q.pal && q.pal.a === design.a) || snakes.find(q => !q.baby) || snakes[0], p = PRIZE[key] || {};
  const sx = W / 2, sy = H * .32;
  prizeStar.style.left = sx + 'px'; prizeStar.style.top = sy + 'px'; prizeStar.hidden = false;
  requestAnimationFrame(() => { prizeStar.style.transform = 'translate(-50%,-50%) scale(1)'; });
  SFX.note(8);
  setTimeout(() => { // the prize pops out of the star...
    prizeFly.innerHTML = p.pic && !CLASSIC ? `<img src="${p.pic}.png" alt="" onerror="this.replaceWith('${REWARD_ICON[key] || '⭐'}')">` : (REWARD_ICON[key] || '⭐');
    Object.assign(prizeFly.style, { transition: 'none', left: sx + 'px', top: sy + 'px', transform: 'translate(-50%,-50%) scale(.3)' });
    prizeFly.hidden = false; prizeStar.style.opacity = '.4';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      prizeFly.style.transition = '';
      prizeFly.style.transform = 'translate(-50%,-50%) scale(1.15)';
    }));
  }, 600);
  setTimeout(() => { // ...and flies onto the snake's head
    const tx = s ? s.x : W / 2, ty = s ? s.y - s.z - baseR * s.size * 1.2 : H / 2;
    prizeFly.style.left = tx + 'px'; prizeFly.style.top = ty + 'px'; prizeFly.style.transform = 'translate(-50%,-50%) scale(.35)';
    prizeStar.style.transform = 'translate(-50%,-50%) scale(0)';
  }, 1300);
  setTimeout(() => { prizeFly.hidden = prizeStar.hidden = true; prizeStar.style.opacity = ''; wearPrize(key, s); }, 2250);
  setTimeout(done, 4300);
}
{
  const showWinPrize = showWin;
  showWin = function () {
    if (LEVEL && LEVEL.reward && ls.newReward && !ls.flown && PRIZE[LEVEL.reward]) {
      ls.flown = true; ls.shown = true; // hold the card while the prize flies
      const lvAt = LEVEL;
      flyPrize(LEVEL.reward, () => { if (LEVEL === lvAt && MODE === 'level') { showWinPrize(); refreshAvatar(); } });
      return;
    }
    showWinPrize();
  };
  // Snake maker: prizes not won yet are faded and wear the picture of the level that gives them.
  const levelOf = k => LEVELS.find(l => l.reward === k);
  // the level's map picture on the badge: painted in the watercolor look (map icons, or the piece icons the map draws), emoji in the Original look
  const LOCK_PIC = { '🍓': 'berry-icon', '🪺': 'ic-burrow', '🪨': 'rock-icon', '🪵': 'log-icon', '🥚': 'egg-icon', '🕳️': 'hole-icon' };
  const lockPic = e => { const f = LOCK_PIC[e] || (MAP_ICON[e] && 'ic-' + MAP_ICON[e]); return CLASSIC || !f ? e : `<img src="${f}.png" alt="" style="width:1.25em;height:1.25em;object-fit:contain;display:block">`; };
  const renderNow = renderStudio;
  renderStudio = function () {
    renderNow();
    const mark = (b, k) => {
      if (unlocked(k)) return;
      b.style.opacity = '.45'; b.style.pointerEvents = 'none'; b.style.position = 'relative';
      const l = levelOf(k); if (l) b.insertAdjacentHTML('beforeend', `<span class="lockmark">${lockPic(l.icon)}</span>`);
    };
    for (const [row, act] of [['rowPat', 'pattern'], ['rowSize', 'size']])
      document.querySelectorAll(`#${row} button`).forEach(b => { const k = PRIZE_GATE[act][b.dataset.v]; if (k) mark(b, k); });
    document.querySelectorAll('#rowEyes button, #rowHat button').forEach(b => mark(b, b.dataset.v));
  };
}

/* ---------- 17. The snake maker opens from the map ---------- */
// A palette button sits beside the toy box on the map, so the child's snake can be changed any time, not only in free play.
const makerBtn = document.createElement('button');
makerBtn.className = 'btn'; makerBtn.id = 'makerBtn'; makerBtn.setAttribute('aria-label', t('makeYourSnake'));
makerBtn.innerHTML = CLASSIC ? '🎨' : '';
makerBtn.style.cssText = 'position:fixed;left:112px;bottom:22px;width:72px;height:72px;font-size:38px;z-index:2;background:#fff9dd' +
  (CLASSIC ? '' : ';background-image:url(ic-palette.png);background-size:72% auto;background-position:center;background-repeat:no-repeat');
document.body.appendChild(makerBtn);
makerBtn.addEventListener('click', e => { e.stopPropagation(); ac(); openStudio(); });
['pointerdown', 'pointerup', 'touchstart'].forEach(t => makerBtn.addEventListener(t, e => e.stopPropagation()));
{
  const setUIMaker = setUI;
  setUI = function () { setUIMaker(); makerBtn.style.display = MODE === 'map' ? '' : 'none'; };
  const closeNow = closeStudio;
  closeStudio = function () { // made on the map: no stray snake left behind, and the map shows the new look
    closeNow();
    if (MODE === 'map') { snakes.length = 0; refreshAvatar(); makerBtn.style.display = ''; }
  };
  const openNow = openStudio;
  openStudio = function () { openNow(); makerBtn.style.display = 'none'; };
  makerBtn.style.display = MODE === 'map' ? '' : 'none';
}

/* ---------- 18. The snake shelf: one snake per child ---------- */
// Up to 4 snakes. Each keeps its own look, voice, stars and prizes. The snake being played lives in the usual
// design and progress keys; the shelf (wiggleSnakes.shelf) holds a copy of every snake, written when switching.
// Grown-ups add and remove snakes in the ⚙ panel. On the map, tapping your snake opens the shelf so a child can
// pick theirs (only when there is more than one).
const SHELF_KEY = 'wiggleSnakes.shelf', SHELF_MAX = 4;
const PIP = { a: '#2ec4ff', b: '#ffffff', pattern: 0, eyes: 'normal', hat: 'none', size: 1 };
const copyOf = o => JSON.parse(JSON.stringify(o));
let shelf = null;
try { shelf = JSON.parse(localStorage.getItem(SHELF_KEY)); } catch (e) {}
if (!shelf || !Array.isArray(shelf.list) || !shelf.list.length) shelf = { cur: 0, list: [{}] };
shelf.cur = Math.max(0, Math.min(shelf.list.length - 1, shelf.cur | 0));
function syncShelf() { // the playing snake's copy is always fresh
  // keep any other fields of the entry (maker.js keeps the player's "My snakes" there)
  shelf.list[shelf.cur] = Object.assign({}, shelf.list[shelf.cur], { design: copyOf(design), progress: copyOf(progress) });
  try { localStorage.setItem(SHELF_KEY, JSON.stringify(shelf)); } catch (e) {}
}
syncShelf();
document.addEventListener('visibilitychange', () => { if (document.hidden) syncShelf(); });
const shelfFace = d => snakeFace({ pal: palFrom(Object.assign({}, PIP, d)), pattern: d.pattern | 0, hat: d.hat || 'none', eyes: d.eyes || 'normal', id: 0 });
const shelfStars = e => Object.keys((e.progress && e.progress.done) || {}).filter(id => LEVELS.some(l => String(l.id) === id)).length;
function useSnake(i) {
  if (!shelf.list[i]) return;
  syncShelf(); shelf.cur = i;
  const e = shelf.list[i];
  Object.keys(design).forEach(k => delete design[k]);
  Object.assign(design, PIP, copyOf(e.design || {}));
  progress = copyOf(e.progress || { done: {} }); if (!progress.done) progress.done = {};
  saveDesign(); saveProgress(); syncShelf(); refreshAvatar();
  if (MODE === 'map') goMap();
}
function addShelfSnake() {
  if (shelf.list.length >= SHELF_MAX) return false;
  syncShelf();
  shelf.list.push({ design: { ...PIP, pendingMeet: true }, progress: { done: {} } });
  useSnake(shelf.list.length - 1);
  return true;
}
function removeSnake() { // the playing snake goes; the one before it takes over
  if (shelf.list.length < 2) return;
  shelf.list.splice(shelf.cur, 1);
  const next = Math.max(0, shelf.cur - 1);
  shelf.cur = next; // load it without first saving the removed one over it
  const e = shelf.list[next];
  Object.keys(design).forEach(k => delete design[k]);
  Object.assign(design, PIP, copyOf(e.design || {}));
  progress = copyOf(e.progress || { done: {} }); if (!progress.done) progress.done = {};
  saveDesign(); saveProgress(); syncShelf(); refreshAvatar();
  if (MODE === 'map') goMap();
}
Object.assign(snakeDialogue, { shelfHi: "Hi, it's me! Let's play!" });
const shelfUI = document.createElement('div');
shelfUI.innerHTML = `<style>
#shelf{position:fixed;left:0;right:0;bottom:0;z-index:8;display:flex;justify-content:center;gap:14px;padding:14px 12px 18px;background:var(--ws-butter-a93);border-radius:34px 30px 0 0;box-shadow:0 -6px 20px var(--ws-shadow-green-a19)}
#shelf[hidden]{display:none}
#shelf button{border:none;background:var(--ws-white);border-radius:50%;padding:4px;cursor:pointer;position:relative;box-shadow:0 3px 8px var(--ws-shade-a13)}
#shelf button{width:20vw;max-width:92px;height:20vw;max-height:92px}
#shelf button.on{outline:5px solid var(--ws-sun)}
#shelf img{width:100%;height:100%}
#shelf span{position:absolute;right:-6px;bottom:-4px;font:700 14px system-ui;background:var(--ws-butter-2);border-radius:12px;padding:1px 6px;color:var(--ws-bark)}
</style><div id="shelf" hidden role="dialog" aria-label="${t('pickSnake')}"></div>`;
document.body.appendChild(shelfUI);
const shelfBar = shelfUI.querySelector('#shelf');
const faceBtn = (e, i) => `<button data-i="${i}" class="${i === shelf.cur ? 'on' : ''}" aria-label="${t('snakeN', { n: i + 1 })}"><img src="${shelfFace(e.design || {})}" alt=""><span>⭐${shelfStars(e)}</span></button>`;
function openShelf() {
  syncShelf();
  shelfBar.innerHTML = shelf.list.map(faceBtn).join('');
  shelfBar.hidden = false; SFX.note(4);
}
shelfBar.addEventListener('click', e => {
  e.stopPropagation();
  const b = e.target.closest('button'); shelfBar.hidden = true;
  if (!b) return;
  const i = +b.dataset.i;
  if (i !== shelf.cur) { useSnake(i); narrate('shelfHi'); } else SFX.tok();
});
['pointerdown', 'pointerup', 'touchstart'].forEach(t => shelfBar.addEventListener(t, e => e.stopPropagation()));
function avatarHit(x, y) { // same spot drawMap paints the child's snake
  const st = mapStones(), cur = LEVELS.findIndex(l => !progress.done[l.id]), c = st[cur >= 0 ? cur : st.length - 1];
  const sz = Math.max(56, 76 * S), top = c.y - Math.max(30, 40 * S) - sz + 8 * S - 10 * S;
  return Math.abs(x - c.x) < sz * .6 && y > top && y < top + sz + 10 * S;
}
{
  const mapTapShelf = mapTap;
  mapTap = function (x, y) {
    if (!shelfBar.hidden) { shelfBar.hidden = true; return; }
    if (shelf.list.length > 1 && avatarHit(x, y)) return openShelf();
    mapTapShelf(x, y);
  };
  const setUIShelf = setUI;
  setUI = function () { setUIShelf(); if (MODE !== 'map') shelfBar.hidden = true; };
  const goMapShelf = goMap;
  goMap = function () { goMapShelf(); syncShelf(); };
  const closeShelfStudio = closeStudio;
  closeStudio = function () { closeShelfStudio(); syncShelf(); };
}
{ // "For grown-ups" > Players: one per child. Tap to switch, add one, reset its progress, or remove it. (2026-12-17)
  const box = themeUI.querySelector('#gsPlayers');
  const css = document.createElement('style');
  css.textContent = `#looks .gsPl{display:flex;align-items:flex-start;overflow-x:auto;padding:12px 10px 4px;-webkit-overflow-scrolling:touch}
#looks .gsPl button{flex:none;width:92px;margin:0 4px;border:none;background:none;padding:0;font:inherit;color:inherit;cursor:pointer;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;align-self:flex-start}
#looks .gsPl .face{display:block;flex:none;width:72px;height:72px;margin:4px auto 0;box-sizing:border-box;border-radius:50%;background:var(--ws-white);box-shadow:0 2px 0 var(--ws-shade-a13);overflow:hidden}
#looks .gsPl .face img{width:100%;height:100%}
#looks .gsPl .on .face{box-shadow:0 0 0 4px var(--ws-sun),0 2px 0 var(--ws-shade-a13)}
#looks .gsPl .nm{display:block;width:100%;font-size:var(--type-body);font-weight:var(--type-w-heavy);line-height:var(--type-lh-ui);margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#looks .gsPl .st{display:block;font-size:var(--type-sub);line-height:var(--type-lh-ui);color:var(--ws-moss-grey)}
#looks .gsPl .add .face{background:none;box-shadow:none;border:3px dashed var(--ws-pebble-a35);box-sizing:border-box;font-size:34px;line-height:66px;color:var(--ws-leaf-deep)}
#looks .gsPl .add .nm{white-space:normal}
#looks .gsNote{font-size:var(--type-sub);line-height:var(--type-lh-ui);color:var(--ws-moss-grey);padding:0 16px 10px;text-align:center}`;
  themeUI.appendChild(css);
  const name = i => t('playerN', { n: i + 1 });
  const render = () => {
    const cur = name(shelf.cur);
    box.innerHTML = `<div class="gsPl">${shelf.list.map((e, i) =>
      `<button data-i="${i}" class="${i === shelf.cur ? 'on' : ''}" aria-pressed="${i === shelf.cur}"><span class="face"><img src="${shelfFace(e.design || {})}" alt=""></span><span class="nm">${gsEsc(name(i))}</span><span class="st">⭐ ${shelfStars(e)}</span></button>`).join('')}` +
      (shelf.list.length < SHELF_MAX ? `<button class="add" data-do="add"><span class="face">+</span><span class="nm">${t('addPlayer')}</span></button>` : '') +
      `</div><div class="gsNote">${t('playersNote')}</div>` +
      gsRow({ label: t('resetPlayer', { name: gsEsc(cur) }), sub: t('resetPlayerSub'), cls: 'gsDanger', id: 'gsReset' }) +
      (shelf.list.length > 1 ? gsRow({ label: t('removePlayer', { name: gsEsc(cur) }), sub: t('removePlayerSub', { name: gsEsc(cur) }), cls: 'gsDanger', id: 'gsRemove' }) : '');
  };
  function resetPlayer() { // stars, prizes and finished levels go back to the start; the snake keeps its look
    progress = { done: {} }; saveProgress();
    if (design.hat && design.hat !== 'none' && !unlocked(design.hat)) design.hat = 'none'; // a prize hat goes back in the box
    for (const k in PRIZE_GATE) { const r = PRIZE_GATE[k][design[k]]; if (r && !unlocked(r)) design[k] = k === 'size' ? 1 : 0; }
    saveDesign(); syncShelf(); refreshAvatar(); render();
    if (MODE === 'map') goMap();
  }
  themeBtn.addEventListener('click', () => { syncShelf(); render(); });
  box.addEventListener('click', e => {
    e.stopPropagation();
    const b = e.target.closest('button'); if (!b) return;
    const cur = name(shelf.cur);
    if (b.dataset.i != null) { if (+b.dataset.i !== shelf.cur) { useSnake(+b.dataset.i); render(); } }
    else if (b.dataset.do === 'add') { if (addShelfSnake()) { looks.hidden = true; stopVoice(); startIntro(); } }
    else if (b.id === 'gsReset') askHold({ title: t('resetAsk', { name: cur }), body: t('resetAskBody', { name: cur }), hold: t('holdReset'), done: resetPlayer });
    else if (b.id === 'gsRemove') askHold({ title: t('removeAsk', { name: cur }), body: t('removeAskBody', { name: cur }), hold: t('holdRemovePlayer'), done: () => { removeSnake(); render(); } });
  });
}

/* ---------- 19. Finishing the Garden: Baby parade, Tunnel, and the Garden trophy ---------- */
// Two more Garden levels use the eggs and holes from free play, so they mean the same thing everywhere:
// eggs crack when tapped and hatch babies that follow their mom; a snake that goes into one hole comes out of another.
// Garden order: 1, 2, 3, 4, 5, 7, 8, 9, 10, 11 (Baby parade), 12 (Tunnel), then 6 (plan-then-go, the trophy).
Object.assign(snakeDialogue, {
  goal11: "My eggs! Tap them to help them hatch!",
  clue11: "Tap the eggs!",
  hint11: "Tap, tap! Crack the eggs!",
  clue11b: "Lead us all home!",
  hint11b: "Strawberries to the nest! My babies will follow!",
  win11: "Everyone's home! One, two, three babies!",
  goal12: "A wall! Can I go under it?",
  clue12: "Where can I come out?",
  hint12: "Put a hole on the other side!",
  win12: "In one hole, out the other! You did it!",
  prizeBaby: "A baby snake! It rides on my head!"
});
// Prizes: a baby snake that rides on your snake's head, and a sun hat. Both are drawn here until painted ones exist
// (ic-baby.png, ic-sunhat.png); the snake maker shows the emoji until then.
HATS.push(['baby', '🐣'], ['sun', '👒']);
Object.assign(REWARD_ICON, { baby: '🐣', sun: '👒' });
Object.assign(PRIZE, { baby: { hat: 'baby', line: 'prizeBaby', pic: 'ic-baby' }, sun: { hat: 'sun', line: 'prizeHat', pic: 'ic-sunhat' } });
const babyTints = {};
function babyArt(col) { // multiply the grey painting by the colour, keep its alpha; cached per colour
  const g = iconImage('baby-grey'); if (!g || !g.naturalWidth) return null;
  if (!babyTints[col]) {
    const c = document.createElement('canvas'); c.width = g.naturalWidth; c.height = g.naturalHeight; const x = c.getContext('2d');
    x.drawImage(g, 0, 0); x.globalCompositeOperation = 'multiply'; x.globalAlpha = .85; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(g, 0, 0); babyTints[col] = c;
  }
  return babyTints[col];
}
{
  const drawHatNow = drawHat;
  drawHat = function (s, x, y, R) {
    if (s.hat !== 'baby' && s.hat !== 'sun') return drawHatNow(s, x, y, R);
    const k = R / 30;
    cx.save(); cx.translate(x, y); cx.scale(k, k); cx.lineJoin = 'round';
    if (s.hat === 'baby' && !CLASSIC) { // painted grey baby (ic-baby-grey.png), tinted to this snake's own colour
      const art = babyArt((s.pal && s.pal.a) || '#4aa8e0');
      if (art) { const w = 44, h = w * art.height / art.width; cx.translate(0, Math.sin(time * 4) * 1.2); cx.drawImage(art, -w / 2, 6 - h, w, h); cx.restore(); return; }
    }
    if (s.hat === 'sun' && drawIcon('sunhat', 0, 6, 54, true)) { cx.restore(); return; }
    if (s.hat === 'sun') { // straw hat with a red band and a flower
      cx.fillStyle = '#f2d27a'; cx.strokeStyle = '#b8913c'; cx.lineWidth = 3;
      cx.beginPath(); cx.ellipse(0, 1, 27, 7, 0, 0, TAU); cx.fill(); cx.stroke();
      cx.beginPath(); cx.ellipse(0, -2, 14, 13, 0, Math.PI, TAU); cx.closePath(); cx.fill(); cx.stroke();
      cx.fillStyle = '#ff4f6d'; cx.fillRect(-14, -6, 28, 5);
      circle(10, -8, 4.5, '#ffffff'); circle(10, -8, 2, '#ffd23f');
    } else { // a little baby snake curled up on top, in the snake's own colours
      const a = (s.pal && s.pal.a) || '#2ec4ff', b = (s.pal && s.pal.b) || '#fff', bob = Math.sin(time * 4) * 1.5;
      cx.fillStyle = a; cx.strokeStyle = (s.pal && s.pal.out) || '#333'; cx.lineWidth = 2.5;
      cx.beginPath(); cx.ellipse(0, 0, 17, 6, 0, 0, TAU); cx.fill(); cx.stroke();
      circle(-6, 0, 2.5, b); circle(5, 1, 2.5, b);
      cx.beginPath(); cx.arc(8, -12 + bob, 9, 0, TAU); cx.fill(); cx.stroke();
      circle(5, -14 + bob, 3, '#fff'); circle(11, -14 + bob, 3, '#fff');
      circle(5.6, -13.6 + bob, 1.5, '#222'); circle(11.6, -13.6 + bob, 1.5, '#222');
    }
    cx.restore();
  };
  // studio: show the emoji for a prize whose painted icon isn't there yet
  const renderHats = renderStudio;
  renderStudio = function () {
    renderHats();
    document.querySelectorAll('#rowHat button img').forEach(im => {
      const k = im.closest('button').dataset.v, e = (HATS.find(h => h[0] === k) || [])[1];
      if (e && (k === 'baby' || k === 'sun')) im.onerror = () => { const sp = document.createElement('span'); sp.textContent = e; sp.style.fontSize = '30px'; im.replaceWith(sp); };
    });
  };
}
// Level 11, Baby parade: tap three eggs to hatch them (counting each baby), then lead mom home and the babies follow.
LADDERS[12] = { sparkle: 5, clue: 10, hand: 16 };
function paradeGoal() {
  const m = ls.mom, n = ls.nest;
  if (!m || props.some(p => p.kind === 'egg')) return false;
  if (!m.sleep && Math.hypot(m.x - n.x, m.y - n.y) < n.r * .75) { m.sleep = true; m.sleepT = 0; SFX.note(6); }
  return m.sleep && snakes.filter(q => q.parade).every(b => b.sleep);
}
LEVELS.push({ id: 11, icon: '🥚', reward: 'baby', tools: ['food'], tapFood: true, foodRange: 260, bubble: 'nest',
  setup(B, c) {
    const [y0, y1] = BAND(B, .28);
    const m = playerSnake(B.x0 + 110 * S, c.y); m.leash = { x: m.x, y: m.y }; ls.mom = m; ls.hatched = 0;
    for (let i = 0; i < 3; i++) {
      const e = addProp('egg', B.x0 + (210 + i * 70) * S, i === 1 ? c.y + 70 * S : c.y - 60 * S, 0);
      Object.assign(e, { hatchT: 4.5, pal: m.pal, pattern: m.pattern, eyes: 'normal', mom: m });
    }
    ls.nest = place('nest', B.x1 - 100 * S, Math.random() < .5 ? y0 : y1, { r: 54 * S });
  },
  brain: (s, dt) => (s.parade ? (s.goHome ? { x: ls.nest.x, y: ls.nest.y, spd: 1.1 } : null) : leashBrain(s, dt)), goal: paradeGoal,
  line: kind => kind + '11' + (props.some(p => p.kind === 'egg') ? '' : 'b'),
  hint() {
    const e = props.find(p => p.kind === 'egg' && !p.held);
    if (e) return { kind: 'tap', x: e.x, y: e.y - e.h * .5 };
    const m = ls.mom, n = ls.nest; if (!m || m.sleep) return null;
    const d = Math.hypot(n.x - m.x, n.y - m.y) || 1, k = Math.min(1, 150 * S / d);
    return { kind: 'tap', x: m.x + (n.x - m.x) * k, y: m.y + (n.y - m.y) * k };
  } });
{
  const hatchNow = hatch;
  hatch = function (p) {
    hatchNow(p);
    if (!LEVEL || LEVEL.id !== 11) return;
    const b = snakes[snakes.length - 1]; b.parade = true; b.mom = ls.mom;
    ls.hatched++; narrate(NUM_LINE[ls.hatched]); ls.idle = 0;
  };
  const upd = updateLevel;
  updateLevel = function (dt) {
    upd(dt);
    if (!LEVEL || LEVEL.id !== 11) return;
    for (const e of props) if (e.kind === 'egg') e.hatchT += dt; // only taps hatch them here
    const n = ls.nest, home = ls.mom && ls.mom.sleep;
    for (const b of snakes) if (b.parade) { // babies stay babies and follow mom; once she is in the nest they climb in too
      b.size = .5; b.ignoreFood = 9;
      if (!home) { b.baby = true; b.mom = ls.mom; continue; }
      b.baby = false; b.mom = null; b.goHome = true;
      if (!b.sleep && Math.hypot(b.x - n.x, b.y - n.y) < n.r * 1.5) { b.sleep = true; b.sleepT = 0; SFX.pop(); }
    }
  };
}
// Level 12, Tunnel: a wall of rocks with no way round. The snake has a hole on its side; he puts a second hole
// on the far side, and the snake goes in one and comes out of the other, then heads home.
function tunnelBrain(s, dt) {
  const w = ls.wallX, A = ls.holeA, n = ls.nest, B = bounds();
  s.holeCD = 99; // no random hole trips; this brain decides
  if (s.x > w + 30 * S) { s.toHole = null; return { x: n.x, y: n.y, spd: 1 }; }
  const out = props.find(p => p.kind === 'hole' && p !== A && !p.held && p.z <= 0);
  if (out && Math.hypot(out.x - s.x, out.y - s.y) > 120 * S) { s.toHole = A; return { x: A.x, y: A.y, spd: 1 }; }
  s.toHole = null; s.bankT = (s.bankT || 0) - dt; // no way through yet: look along the wall
  if (s.bank === undefined || s.bankT < 0 || Math.abs(s.y - s.bank) < 15 * S) { s.bank = rnd(B.y0 + 20 * S, B.y1 - 20 * S); s.bankT = rnd(3, 5); }
  return { x: w - 70 * S, y: s.bank, spd: .7 };
}
LEVELS.push({ id: 12, icon: '🕳️', reward: 'sun', tools: ['hole'], maxOf: { hole: 1 }, bubble: 'nest',
  setup(B, c) {
    const x = c.x; ls.wallX = x;
    for (let y = B.y0 - 30 * S; y <= B.y1 + 30 * S; y += 40 * S) place('rock', x + rnd(-6, 6) * S, y, { r: 24 * S });
    const sy = c.y + rnd(-.2, .2) * (B.y1 - B.y0);
    const s = playerSnake(B.x0 + 100 * S, sy); s.ang = 0;
    ls.holeA = place('hole', x - 110 * S, sy + rnd(-40, 40) * S, { r: 30 * S });
    ls.nest = place('nest', B.x1 - 100 * S, c.y + rnd(-.25, .25) * (B.y1 - B.y0), { r: 54 * S });
  },
  brain: tunnelBrain, goal: nestGoal,
  hint() {
    const s = snakes[0]; if (!s || s.x > ls.wallX || s.tunnel) return null;
    if (props.some(p => p.kind === 'hole' && p !== ls.holeA && p.x > ls.wallX)) return null;
    const r = trayRect('hole'); if (!r) return null;
    return { kind: 'drag', x: r.x, y: r.y, tx: ls.wallX + 120 * S, ty: ls.holeA.y };
  } });
Object.assign(MAP_ART, { '🥚': 'egg', '🕳️': 'hole' }); // painted egg and hole on the map stops
// plan-then-go stays last
{ const i = LEVELS.findIndex(l => l.id === 6); LEVELS.push(LEVELS.splice(i, 1)[0]); }
// The Garden trophy: once plan-then-go is done, a trophy stands on the map at the end of the Garden path.
{
  const drawMapTrophy = drawMap;
  drawMap = function () {
    drawMapTrophy();
    if (!progress.done[6]) return;
    const i = LEVELS.findIndex(l => l.id === 6), p = mapStones()[i]; if (!p) return;
    const r = Math.max(30, 40 * S), bob = Math.sin(time * 2) * 3 * S, x = p.x - r * 1.05, y = p.y - r * 1.15 + bob;
    if (!drawIcon('trophy', x, y, r * 1.1)) { cx.font = `${r * .9}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('🏆', x, y); }
  };
}

/* ---------- 20. A roomy map path that follows your snake ---------- */
// The stops used to be squeezed onto one screen, and every new level squeezed them tighter. Now they sit a steady
// distance apart along a long winding path. The map pans so your snake's stop is near the middle, and after a win
// it glides along to the next stop. Children can drag the map to look back or ahead; it drifts home after a while.
const mapCam = { v: null, drag: null, userT: 0, last: 0, fling: 0 };
function mapGeom() {
  const port = H > W * 1.15, n = LEVELS.length;
  const lead = port ? 150 * S : 90 * S, tail = port ? 110 * S : 90 * S + 64, view = (port ? H : W) - lead - tail;
  // About three stops on screen at once (the one before, yours, the next), whatever the screen size.
  const gap = Math.max(clamp(150 * S, 108, 180), view / 2.3);
  const total = Math.max(0, n - 1) * gap, maxCam = Math.max(0, total - view);
  return { port, gap, n, lead, view, total, maxCam };
}
function mapCamTarget(g) {
  const cur = LEVELS.findIndex(l => !progress.done[l.id]), i = cur >= 0 ? cur : g.n - 1;
  if (g.total <= g.view) return -(g.view - g.total) / 2; // all fits: centre it
  return clamp(i * g.gap - g.view * .45, 0, g.maxCam);
}
mapStones = function () {
  const g = mapGeom(); if (mapCam.v === null) mapCam.v = mapCamTarget(g);
  const cam = mapCam.v;
  return LEVELS.map((_, i) => {
    const t = i * g.gap - cam, wob = Math.sin(i * .9 + .4);
    if (g.port) return { i, x: W / 2 + wob * W * .26, y: g.lead + t };
    const top = 160 * S, bot = H - 70 * S, amp = Math.min(115 * S, (bot - top) * .4);
    return { i, x: g.lead + t, y: (top + bot) / 2 + wob * amp };
  });
};
{
  const drawMapCam = drawMap;
  drawMap = function () {
    const g = mapGeom(), dt = Math.min(.1, Math.max(0, time - mapCam.last)); mapCam.last = time;
    if (mapCam.v === null) mapCam.v = mapCamTarget(g);
    if (!mapCam.drag) {
      mapCam.userT -= dt;
      const lo = Math.min(0, mapCamTarget(g)), hi = Math.max(g.maxCam, lo);
      if (mapCam.fling) { mapCam.v += mapCam.fling * dt; mapCam.fling *= Math.pow(.04, dt); if (Math.abs(mapCam.fling) < 20) mapCam.fling = 0; } // a flick keeps sliding
      if (mapCam.userT <= 0) { mapCam.fling = 0; mapCam.v += (mapCamTarget(g) - mapCam.v) * Math.min(1, dt * 2.2); } // glide to your stop
      else mapCam.v = clamp(mapCam.v, lo - 40 * S, hi + 40 * S) + (clamp(mapCam.v, lo, hi) - mapCam.v) * Math.min(1, dt * 6);
    }
    drawMapCam();
  };
  // Bushes and flowers sit beside the path and slide with it, so dragging or gliding feels like travelling.
  const drawFlowersCam = drawFlowers;
  const TRAIL_ART = ['bush', 'flower', 'buttercup', 'rock', 'bush', 'buttercup', 'flower'], TRAIL_EMOJI = ['🌳', '🌼', '🌷', '🪨', '🌳', '🌷', '🌼'];
  drawFlowers = function () {
    drawFlowersCam();
    if (MODE !== 'map') return;
    const st = mapStones(); if (st.length < 2) return;
    const g = mapGeom(), off = Math.max(58, 78 * S), sz = Math.max(40, 58 * S), pad = sz;
    const at = u => { // a point on the drawn path, carried on past both ends
      const i = clamp(Math.floor(u), 0, st.length - 2), f = u - i, a = st[i], b = st[i + 1];
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, dx: b.x - a.x, dy: b.y - a.y };
    };
    for (let k = -6; k < (st.length + 5) * 3; k++) {
      const u = k / 3; if (k % 3 === 0 && u >= 0 && u <= st.length - 1) continue; // stops stay clear
      const p = at(u), len = Math.hypot(p.dx, p.dy) || 1, side = (k * 7 + 3) % 4 < 2 ? 1 : -1, h = ((k * 13) % TRAIL_ART.length + TRAIL_ART.length) % TRAIL_ART.length;
      const x = p.x - p.dy / len * off * side, y = p.y + p.dx / len * off * side;
      if (x < -pad || x > W + pad || y < -pad || y > H + pad) continue;
      const s = sz * (.8 + ((k * 5 + 60) % 4) * .1);
      if (!mapArt(TRAIL_ART[h], x, y, s)) { cx.font = `${s * .7}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(TRAIL_EMOJI[h], x, y); }
    }
  };
  // On the map, a touch becomes a tap only when it lifts without moving; a moving touch pans the path.
  const onMap = e => e.target === cv && MODE === 'map' && !intro.on && !studioOpen;
  addEventListener('pointerdown', e => {
    if (!onMap(e)) return;
    e.stopImmediatePropagation(); ac(); hint = false;
    mapCam.fling = 0;
    mapCam.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, v0: mapCam.v, moved: false, p: 0, t: performance.now(), vel: 0 };
  }, true);
  addEventListener('pointermove', e => {
    const d = mapCam.drag; if (!d || d.id !== e.pointerId) return;
    const g = mapGeom(), delta = g.port ? e.clientY - d.y0 : e.clientX - d.x0;
    if (!d.moved && Math.abs(delta) < 12) return;
    d.moved = true; mapCam.userT = 9; // time to look around before it drifts back to your stop
    const now = performance.now(), ms = Math.max(1, now - d.t);
    d.vel = d.vel * .5 + ((d.p - delta) * 1000 / ms) * .5; d.p = delta; d.t = now;
    mapCam.v = d.v0 - delta;
  }, true);
  const lift = e => {
    const d = mapCam.drag; if (!d || d.id !== e.pointerId) return;
    mapCam.drag = null;
    if (d.moved && performance.now() - d.t < 90) mapCam.fling = clamp(d.vel, -2500, 2500);
    if (!d.moved && e.type === 'pointerup' && MODE === 'map') mapTap(d.x0, d.y0);
  };
  addEventListener('pointerup', lift, true);
  addEventListener('pointercancel', lift, true);
}

/* ---------- 21. The Ocean: same rules underwater, plus one new idea (the current) ---------- */
// Ocean levels carry world: 'ocean', which store.js uses to keep them behind the grown-up unlock.
// Pearls are the ocean's treat: tap the water to drop one, just as tapping the grass drops a strawberry.
// Slice 1: Pearl count (counting past 5), Big and small (size words), Shell sort (sorting), Current (cause and effect).
const OCEAN = [];
function oceanLevel(def) { // runs the level's setup in the ocean scene, with the ocean's own bounds
  const setupO = def.setup;
  def.world = 'ocean';
  def.setup = function () { world = 1; layoutDecor(); const B = bounds(); setupO(B, { x: (B.x0 + B.x1) / 2, y: (B.y0 + B.y1) / 2 }); };
  LADDERS[def.id] = LADDERS[def.id] || { sparkle: 5, clue: 10, hand: 16 };
  LEVELS.push(def); OCEAN.push(def.id);
  return def;
}
NUM_LINE.push('six', 'seven', 'eight', 'nine', 'ten');
Object.assign(snakeDialogue, { six: 'Six!', seven: 'Seven!', eight: 'Eight!', nine: 'Nine!', ten: 'Ten!' });
const towardHint = (s, n, up = 0) => { // a tap between the snake and its goal, a little way ahead
  const d = Math.hypot(n.x - s.x, n.y - s.y) || 1, k = Math.min(1, 150 * S / d);
  return { kind: 'tap', x: s.x + (n.x - s.x) * k, y: s.y + (n.y - s.y) * k - up };
};
// Ocean prizes: a sailor hat and a starfish to wear, and two new colours for the snake maker.
const SEA_BLUE = '#1f6fd1', CORAL = '#ff7a6b';
COLORS.push(SEA_BLUE, CORAL);
HATS.push(['sailor', '⚓'], ['starfish', '⭐']);
Object.assign(REWARD_ICON, { sailor: '⚓', starfish: '⭐', seablue: '🔵', coral: '🪸' });
Object.assign(snakeDialogue, { prizeColor: "A new color! Do I look good?" });
Object.assign(PRIZE, {
  sailor: { hat: 'sailor', line: 'prizeHat' }, starfish: { hat: 'starfish', line: 'prizeHat' },
  seablue: { a: SEA_BLUE, line: 'prizeColor' }, coral: { a: CORAL, line: 'prizeColor' }
});
// Painted icons are used once the art side has added them (ic-sailor.png, ic-starfish.png, ic-seablue.png, ic-coral.png):
// list them here then. Until then the game draws them and the snake maker shows the emoji, so nothing tries to load a missing file.
const ART_READY = {};
const COLOR_GATE = { [SEA_BLUE]: 'seablue', [CORAL]: 'coral' };
{
  const wearNow = wearPrize; // colour prizes repaint the snake
  wearPrize = function (key, sn) {
    const p = PRIZE[key];
    if (p && p.a) { design.a = p.a; if (design.b === p.a) design.b = '#ffffff'; if (sn) { sn.pal = palFrom(design); if (paintStudy) useStudioPaint(sn); } }
    wearNow(key, sn);
  };
  const drawHatO = drawHat;
  drawHat = function (sn, x, y, R) {
    if (sn.hat !== 'sailor' && sn.hat !== 'starfish') return drawHatO(sn, x, y, R);
    const k = R / 30;
    cx.save(); cx.translate(x, y); cx.scale(k, k); cx.lineJoin = 'round';
    if (ART_READY[sn.hat] && drawIcon(sn.hat, 0, 6, 46, true)) { cx.restore(); return; }
    if (sn.hat === 'sailor') {
      cx.fillStyle = '#ffffff'; cx.strokeStyle = '#2b4a7a'; cx.lineWidth = 3;
      cx.beginPath(); cx.ellipse(0, -6, 17, 10, 0, Math.PI, TAU); cx.closePath(); cx.fill(); cx.stroke();
      cx.beginPath(); cx.ellipse(0, 0, 22, 6, 0, 0, TAU); cx.fill(); cx.stroke();
      cx.fillStyle = '#2b6fd1'; cx.fillRect(-16, -8, 32, 4);
    } else {
      cx.rotate(Math.sin(time * 2) * .15); cx.fillStyle = '#ff9a3d'; cx.strokeStyle = '#c2571a'; cx.lineWidth = 2.5;
      cx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 7 : 17; cx.lineTo(Math.cos(a) * r, -8 + Math.sin(a) * r); }
      cx.closePath(); cx.fill(); cx.stroke();
      circle(0, -8, 2.5, '#ffd9a8');
    }
    cx.restore();
  };
  const renderO = renderStudio; // new colours fade until won, with the level's picture on them
  renderStudio = function () {
    renderO();
    document.querySelectorAll('#rowA button, #rowB button').forEach(b => {
      const k = COLOR_GATE[b.dataset.v]; if (!k || unlocked(k)) return;
      b.style.opacity = '.35'; b.style.pointerEvents = 'none';
    });
    for (const k of ['sailor', 'starfish']) {
      const b = document.querySelector(`#rowHat button[data-v="${k}"]`); if (!b || ART_READY[k]) continue;
      const im = b.querySelector('img'); if (!im) continue;
      const sp = document.createElement('span'); sp.textContent = HATS.find(h => h[0] === k)[1]; sp.style.fontSize = '30px'; im.replaceWith(sp);
    }
  };
}

// Ocean 1 (id 21), Pearl count: drop pearls for the snake and count them, 6 the first time, then 8, then 10.
Object.assign(snakeDialogue, {
  goal21: "I'm so hungry! Count the pearls with me!",
  clue21: "Tap the water for a pearl!",
  hint21: "Tap, tap! More pearls!",
  win21: "We counted all the way! Yum!"
});
oceanLevel({ id: 21, icon: '🦪', reward: 'sailor', tools: [], tapFood: true, bubble: 'berries',
  setup(B, c) {
    ls.target = Math.min(10, Math.max(6, progress.countO || 6)); ls.said = 0; ls.bubbleT = 0;
    const sn = playerSnake(B.x0 + 120 * S, c.y); sn.ang = 0;
  },
  goal: () => ls.said >= ls.target && ls.t > (ls.lastNum || 0) + 1.1,
  hint: () => (ls.eaten < ls.target && !treats.length ? { kind: 'tap', x: snakes[0].x + 90 * S, y: snakes[0].y - 40 * S } : null) });
// Ocean 2 (id 22), Big and small: the big snake goes to the big nest, the little snake to the little nest.
Object.assign(snakeDialogue, {
  goal22: "Big snake, big nest. Little snake, little nest!",
  clue22: "Which nest is big?",
  hint22: "Pearls to the right nest!",
  win22: "Big and little! Both home!"
});
oceanLevel({ id: 22, icon: '🐳', reward: 'starfish', tools: ['food'], tapFood: true, foodRange: 230, bubble: 'nest',
  setup(B, c) {
    const [y0, y1] = BAND(B, .3);
    const big = playerSnake(B.x0 + 110 * S, y0); big.size = SIZES[2].size * 1.05; big.len = SIZES[2].len; big.leash = { x: big.x, y: big.y };
    let pal = pick(PALETTES); if (pal.a === big.pal.a) pal = PALETTES[(PALETTES.indexOf(pal) + 1) % PALETTES.length];
    const small = addSnake(B.x0 + 110 * S, y1, 0, { pal, size: .55, len: 9 }); small.ang = 0; small.leash = { x: small.x, y: small.y };
    const top = Math.random() < .5;
    big.home = place('nest', B.x1 - 100 * S, top ? y1 : y0, { r: 70 * S, scale: 1.3 });
    small.home = place('nest', B.x1 - 100 * S, top ? y0 : y1, { r: 36 * S, scale: .62 });
    ls.nest = big.home;
  },
  brain: leashBrain, goal: colorGoal,
  hint() { const sn = snakes.find(q => !q.sleep && q.home); return sn ? towardHint(sn, sn.home) : null; } });
{ // nests can be big or small
  const drawNestSz = drawNest;
  drawNest = function (x, y, k = 1, glow = false) {
    const p = props.find(q => q.kind === 'nest' && q.scale && q.x === x && q.y === y);
    drawNestSz(x, y, k * (p ? p.scale : 1), glow);
  };
}
// Ocean 3 (id 23), Shell sort: drag each shell into the basket of its colour. The snake cheers each one in.
Object.assign(snakeDialogue, {
  goal23: "Pink shells in the pink basket. Orange shells in the orange basket!",
  clue23: "Where does this shell go?",
  hint23: "Drag it to its color!",
  win23: "All sorted! Pink with pink, orange with orange!"
});
const SHELL_COL = ['#ff8fc4', '#ffa44f'];
oceanLevel({ id: 23, icon: '🐚', reward: 'seablue', tools: [], bubble: 'none',
  setup(B, c) {
    const sn = playerSnake(c.x, B.y0 + 80 * S); sn.leash = { x: sn.x, y: sn.y };
    ls.bubbleT = 0;
    const up = Math.random() < .5;
    ls.baskets = [0, 1].map(k => place('nest', B.x1 - 110 * S, (k === 0) === up ? B.y0 + (B.y1 - B.y0) * .3 : B.y1 - (B.y1 - B.y0) * .25, { r: 58 * S, tint: SHELL_COL[k] }));
    const n = 2 + Math.min(2, (progress.solo || {})[23] || 0); // 4 shells, then 5, then 6 on replays
    ls.shells = [];
    for (let i = 0; i < n * 2; i++) {
      if (ls.shells.length >= n + 2) break;
      ls.shells.push({ x: B.x0 + rnd(60, 240) * S, y: B.y0 + (B.y1 - B.y0) * (.3 + .62 * (i + .5) / (n + 2)), c: i % 2, done: false, wob: 0 });
    }
    ls.shells.forEach(sh => { sh.x0 = sh.x; sh.y0 = sh.y; });
  },
  brain: leashBrain,
  goal: () => ls.shells.every(sh => sh.done),
  hint() {
    const sh = ls.shells.find(q => !q.done && !q.held); if (!sh) return null;
    const b = ls.baskets[sh.c]; return { kind: 'drag', x: sh.x, y: sh.y, tx: b.x, ty: b.y };
  } });
function drawShell(x, y, c, r, wob) {
  cx.save(); cx.translate(x, y); cx.rotate(Math.sin(wob * 20) * wob * .4);
  ell(0, r * .45, r * 1.05, r * .3, 'rgba(0,0,0,.12)');
  cx.beginPath(); cx.moveTo(-r, 0); cx.arc(0, 0, r, Math.PI, TAU); cx.closePath(); cx.fillStyle = SHELL_COL[c]; cx.fill();
  cx.strokeStyle = shade(SHELL_COL[c], .7); cx.lineWidth = 2.5 * S; cx.stroke();
  for (let i = 1; i < 5; i++) { const a = Math.PI + i * Math.PI / 5; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(Math.cos(a) * r * .95, Math.sin(a) * r * .95); cx.stroke(); }
  ell(0, 2 * S, r * .3, r * .16, shade(SHELL_COL[c], .8));
  cx.restore();
}
{
  const overlay = drawLevelOverlay;
  drawLevelOverlay = function () {
    if (LEVEL && LEVEL.id === 23 && ls.shells) for (const sh of [...ls.shells].sort((a, b) => !!a.held - !!b.held)) {
      sh.wob = Math.max(0, sh.wob - 1 / 60);
      drawShell(sh.x, sh.y - (sh.held ? 14 * S : 0), sh.c, (sh.done ? 20 : 26) * S, sh.wob);
    }
    overlay();
  };
  let grab = null;
  addEventListener('pointerdown', e => {
    if (e.target !== cv || MODE !== 'level' || !LEVEL || LEVEL.id !== 23 || ls.won) return;
    const sh = ls.shells.filter(q => !q.done).find(q => Math.hypot(q.x - e.clientX, q.y - e.clientY) < 42 * S); if (!sh) return;
    e.stopImmediatePropagation(); ac(); ls.idle = 0;
    grab = { id: e.pointerId, sh, dx: sh.x - e.clientX, dy: sh.y - e.clientY }; sh.held = true; SFX.pop();
  }, true);
  addEventListener('pointermove', e => { if (!grab || grab.id !== e.pointerId) return; grab.sh.x = e.clientX + grab.dx; grab.sh.y = e.clientY + grab.dy; ls.idle = 0; }, true);
  const drop = e => {
    if (!grab || grab.id !== e.pointerId) return;
    const sh = grab.sh; grab = null; sh.held = false; if (!LEVEL || LEVEL.id !== 23) return;
    const into = ls.baskets.findIndex(b => Math.hypot(b.x - sh.x, b.y - sh.y) < b.r * 1.3);
    if (into === sh.c) { // right basket: it settles in among the others
      const b = ls.baskets[into], k = ls.shells.filter(q => q.done && q.c === sh.c).length;
      sh.done = true; sh.x = b.x + (k - 1) * 22 * S; sh.y = b.y - 4 * S + (k % 2) * 8 * S; SFX.note(5 + k);
      burst(sh.x, sh.y, 10, { c: ['#fff', SHELL_COL[sh.c]], shape: 'star', size: 7, g: 0, life: .7 });
      const sn = snakes[0]; if (sn) { sn.giggle = 1; emote('happy', sn, .5); }
    } else if (into >= 0) { // wrong colour: it hops back out
      sh.wob = 1; SFX.boing(); sh.x = sh.x0; sh.y = sh.y0; explainShell(sh); // section 23: its own basket glows
    }
  };
  addEventListener('pointerup', drop, true); addEventListener('pointercancel', drop, true);
}
// Ocean 4 (id 24), Current: the water flows downward and carries pearls with it. Pearls dropped right next to the
// snake drift away; he has to drop them a little above, "upstream", so the current brings them to the snake.
Object.assign(snakeDialogue, {
  goal24: "The water is pushing my pearls! Help me get home!",
  clue24: "Where will the pearl float to?",
  hint24: "Drop it up high! The water brings it down!",
  win24: "You used the current! Clever!"
});
oceanLevel({ id: 24, icon: '🌊', reward: 'coral', tools: ['food'], tapFood: true, foodRange: 200, bubble: 'nest',
  setup(B, c) {
    const sn = playerSnake(B.x0 + 110 * S, B.y1 - 40 * S); sn.ang = 0; sn.leash = { x: sn.x, y: sn.y };
    ls.nest = place('nest', B.x1 - 110 * S, B.y0 + 70 * S, { r: 54 * S });
    ls.current = 55 * S;
  },
  brain: leashBrain, goal: nestGoal,
  hint() { const sn = snakes[0]; return sn && !sn.sleep ? towardHint(sn, ls.nest, 70 * S) : null; } });
function drawCurrent() { // soft streaks drifting down the screen
  cx.save(); cx.strokeStyle = 'rgba(255,255,255,.28)'; cx.lineWidth = 3 * S; cx.lineCap = 'round';
  const gap = 110 * S, off = (time * ls.current) % gap;
  for (let x = gap * .5; x < W; x += gap) for (let y = -gap + off + (x / gap % 2) * gap * .5; y < H; y += gap) {
    cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x, y + 26 * S); cx.lineTo(x - 7 * S, y + 17 * S); cx.moveTo(x, y + 26 * S); cx.lineTo(x + 7 * S, y + 17 * S); cx.stroke();
  }
  cx.restore();
}
{
  const overlay = drawLevelOverlay;
  drawLevelOverlay = function () { if (LEVEL && LEVEL.id === 24 && ls.current) drawCurrent(); overlay(); };
  const upd = updateLevel;
  updateLevel = function (dt) {
    if (LEVEL && LEVEL.id === 21 && !ls.won) { // count each pearl as it is eaten
      while (ls.said < Math.min(ls.eaten, ls.target) && ls.t > (ls.lastNum || -9) + .8) { ls.said++; ls.lastNum = ls.t; narrate(NUM_LINE[ls.said]); SFX.note(ls.said % 9); }
    }
    if (LEVEL && LEVEL.id === 24 && !ls.won) { const B = bounds(); for (const t of treats) if (!t.held) t.y = Math.min(B.y1, t.y + ls.current * dt); }
    upd(dt);
  };
  const winO = win;
  win = function () { if (LEVEL && LEVEL.id === 21) progress.countO = Math.min(10, Math.max(6, (progress.countO || 6) + 2)); winO(); };
}
// On the map, Ocean stops wear a blue ring and a little wave sits between the Garden and the Ocean.
{
  const drawMapO = drawMap;
  drawMap = function () {
    drawMapO();
    const st = mapStones(), r = Math.max(30, 40 * S);
    for (const p of st) if (LEVELS[p.i] && LEVELS[p.i].world === 'ocean') {
      cx.save(); cx.strokeStyle = '#3aa0e8'; cx.lineWidth = 5 * S; cx.beginPath(); cx.arc(p.x, p.y, r + 5 * S, 0, TAU); cx.stroke(); cx.restore();
    }
    const j = LEVELS.findIndex(l => l.world === 'ocean');
    if (j > 0 && st[j] && st[j - 1]) {
      const x = (st[j].x + st[j - 1].x) / 2, y = (st[j].y + st[j - 1].y) / 2;
      cx.save(); cx.font = `${r * .9}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      if (!drawIcon('water', x, y, r * 1.4)) cx.fillText('🌊', x, y); cx.restore();
    }
  };
}
Object.assign(MAP_ART, { '🦪': 'pearl', '🐚': 'shell' });

/* ---------- 21b. The Ocean, part 2: Kelp maze, Pattern, Under and out, Plan then go, and the Ocean trophy ---------- */
// Prizes: a pearl necklace, a seashell clip, a little fish friend, and the Ocean trophy. Drawn here until painted
// ones exist; accessories.js decides where on the snake each one is worn.
HATS.push(['pearls', '📿'], ['shellclip', '🐚'], ['fish', '🐟']);
Object.assign(REWARD_ICON, { pearls: '📿', shellclip: '🐚', fish: '🐟', oceantrophy: '🏆' });
Object.assign(snakeDialogue, {
  prizePearls: "A pearl necklace! Do I look good?",
  prizeFish: "A little fish friend! Hello, fish!",
  prizeOceanTrophy: "An ocean trophy! You finished the whole ocean!"
});
Object.assign(PRIZE, {
  pearls: { hat: 'pearls', line: 'prizePearls' }, shellclip: { hat: 'shellclip', line: 'prizeHat' },
  fish: { hat: 'fish', line: 'prizeFish' }, oceantrophy: { line: 'prizeOceanTrophy', pic: 'ic-trophy' }
});
{
  const drawHatO2 = drawHat;
  drawHat = function (sn, x, y, R) {
    if (!['pearls', 'shellclip', 'fish'].includes(sn.hat)) return drawHatO2(sn, x, y, R);
    const k = R / 30;
    cx.save(); cx.translate(x, y); cx.scale(k, k); cx.lineJoin = 'round';
    if (ART_READY[sn.hat] && drawIcon(sn.hat, 0, 6, 46, true)) { cx.restore(); return; }
    if (sn.hat === 'pearls') { // a string of pearls draped round the top of the head
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + i * .14); circle(Math.cos(a) * 20, 6 + Math.sin(a) * 9, 4.2, '#fff8f0'); circle(Math.cos(a) * 20 - 1.3, 4.8 + Math.sin(a) * 9, 1.4, '#fff'); }
    } else if (sn.hat === 'shellclip') {
      cx.translate(9, -4); cx.rotate(.3);
      cx.beginPath(); cx.moveTo(-12, 2); cx.arc(0, 2, 12, Math.PI, TAU); cx.closePath(); cx.fillStyle = '#ff9ec7'; cx.fill(); cx.strokeStyle = '#c45a8a'; cx.lineWidth = 2; cx.stroke();
      for (let i = 1; i < 5; i++) { const a = Math.PI + i * Math.PI / 5; cx.beginPath(); cx.moveTo(0, 2); cx.lineTo(Math.cos(a) * 11, 2 + Math.sin(a) * 11); cx.stroke(); }
    } else { // a little orange fish bobbing just above the head
      const bob = Math.sin(time * 3) * 2;
      cx.translate(0, -10 + bob); cx.fillStyle = '#ff9a3d'; cx.strokeStyle = '#c2571a'; cx.lineWidth = 2;
      cx.beginPath(); cx.ellipse(0, 0, 11, 7, 0, 0, TAU); cx.fill(); cx.stroke();
      cx.beginPath(); cx.moveTo(-9, 0); cx.lineTo(-18, -7); cx.lineTo(-18, 7); cx.closePath(); cx.fill(); cx.stroke();
      circle(5, -2, 2.4, '#fff'); circle(5.6, -2, 1.2, '#222');
    }
    cx.restore();
  };
  const renderO2 = renderStudio;
  renderStudio = function () {
    renderO2();
    for (const k of ['pearls', 'shellclip', 'fish']) {
      const b = document.querySelector(`#rowHat button[data-v="${k}"]`); if (!b || ART_READY[k]) continue;
      const im = b.querySelector('img'); if (!im) continue;
      const sp = document.createElement('span'); sp.textContent = HATS.find(h => h[0] === k)[1]; sp.style.fontSize = '30px'; im.replaceWith(sp);
    }
  };
}

// Ocean 5 (id 25), Kelp maze: two rows of kelp, each with one gap, at opposite ends. Pearls lead the lazy snake
// through one gap, then the other: a route with a turn in it.
Object.assign(snakeDialogue, {
  goal25: "So much kelp! Lead me through to my nest!",
  clue25: "Where is the way through?",
  hint25: "Pearls through the gap!",
  win25: "We wiggled through the kelp!"
});
{
  const drawBushK = drawBush;
  drawBush = function (p) {
    if (!p.kelp) return drawBushK(p);
    const h = p.h, sway = Math.sin(time * 1.3 + p.x * .02) * .08 + p.wob * .2;
    cx.save(); cx.translate(p.x, p.y); cx.rotate(sway);
    if (!(pieces.kelp && paintedPiece('kelp', -h * .24, -h, h * .48, h))) {
      cx.strokeStyle = '#2fbf71'; cx.lineWidth = 10 * S; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(0, 0);
      for (let k = 1; k <= 5; k++) cx.lineTo(Math.sin(time * 1.4 + p.x + k * .7) * 8 * S * k / 2.5, -h * k / 5); cx.stroke();
    }
    cx.restore();
  };
}
oceanLevel({ id: 25, icon: '🌿', reward: 'pearls', tools: ['food'], tapFood: true, foodRange: 220, bubble: 'nest',
  setup(B, c) {
    const up = Math.random() < .5, h = B.y1 - B.y0, xs = [B.x0 + (B.x1 - B.x0) * .36, B.x0 + (B.x1 - B.x0) * .66];
    ls.gaps = [];
    xs.forEach((x, k) => {
      const gapTop = (k === 0) === up; // first gap at one end, second at the other
      const n = Math.max(3, Math.floor(h * .72 / (38 * S)) + 1);
      for (let i = 0; i < n; i++) place('bush', x + rnd(-5, 5) * S, gapTop ? B.y1 - i * 38 * S : B.y0 + i * 38 * S, { r: 22 * S, h: 110 * S, kelp: true });
      ls.gaps.push({ x, y: gapTop ? B.y0 + 12 * S : B.y1 - 12 * S });
    });
    const sn = playerSnake(B.x0 + 90 * S, c.y); sn.ang = 0; sn.leash = { x: sn.x, y: sn.y };
    ls.nest = place('nest', B.x1 - 80 * S, c.y, { r: 54 * S });
  },
  brain: leashBrain, goal: nestGoal,
  hint() {
    const sn = snakes[0]; if (!sn || sn.sleep) return null;
    const g = ls.gaps.find(q => sn.x < q.x + 30 * S);
    const goal = !g ? ls.nest : Math.abs(sn.y - g.y) > 50 * S && sn.x < g.x - 30 * S ? { x: g.x - 50 * S, y: g.y } : { x: g.x + 60 * S, y: g.y };
    return towardHint(sn, goal);
  } });

// Ocean 6 (id 26), Pattern: a string of pearls goes big, small, big, small... The snake asks "What comes next?"
// and the child picks from two pearls. Three strings: size, then colour, then (on replays) a longer repeat.
Object.assign(snakeDialogue, {
  goal26: "Look at my pearls! What comes next?",
  clue26: "Big, small, big, small...",
  hint26: "Say it with me! What comes after big?",
  right26: "Yes! That one comes next!",
  win26: "You found the pattern!"
});
const PEARL = { B: { r: 22, c: '#fff8f0' }, s: { r: 12, c: '#fff8f0' }, P: { r: 17, c: '#ff9ec7' }, W: { r: 17, c: '#fff8f0' } };
function patternRounds() {
  const solo = (progress.solo || {})[26] || 0;
  const r = [['BsBsB', 's'], ['PWPWP', 'W'], [solo ? 'BssBssB' : 'sBsBs', solo ? 's' : 'B']];
  return r.map(([seq, ans]) => ({ seq: seq.split(''), ans, opts: Math.random() < .5 ? [ans, other(seq, ans)] : [other(seq, ans), ans] }));
  function other(seq, ans) { return seq.split('').find(q => q !== ans); }
}
const patUI = document.createElement('div');
patUI.innerHTML = `<style>
#patBox{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);display:flex;gap:26px;z-index:4}
#patBox[hidden]{display:none}
#patBox button{width:96px;height:96px;border:none;border-radius:50%;background:var(--ws-white-a82);box-shadow:0 4px 14px var(--ws-shade-a20);display:grid;place-items:center;cursor:pointer}
#patBox i{display:block;border-radius:50%;box-shadow:inset -4px -5px 0 var(--ws-shade-a07),0 2px 4px var(--ws-shade-a13)}
</style><div id="patBox" hidden role="group"></div>`;
document.body.appendChild(patUI);
const patBox = patUI.querySelector('#patBox');
function showPatternChoices() {
  const rd = ls.rounds[ls.round]; if (!rd) return;
  patBox.innerHTML = rd.opts.map(k => `<button data-k="${k}" aria-label="${k}"><i style="width:${PEARL[k].r * 2.6}px;height:${PEARL[k].r * 2.6}px;background:radial-gradient(circle at 35% 30%,#fff,${PEARL[k].c} 60%,${shade(PEARL[k].c, .85)})"></i></button>`).join('');
  patBox.hidden = false;
}
patBox.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !LEVEL || LEVEL.id !== 26 || ls.won || ls.wait) return;
  e.stopPropagation(); ls.idle = 0;
  const rd = ls.rounds[ls.round];
  if (b.dataset.k === rd.ans) {
    rd.solved = true; ls.wait = true; patBox.hidden = true; narrate('right26'); SFX.note(6 + ls.round);
    const sn = snakes[0]; if (sn) { sn.giggle = 1.2; sn.vz = 300 * S; }
    setTimeout(() => { if (!LEVEL || LEVEL.id !== 26) return; ls.wait = false; ls.round++; if (ls.round < ls.rounds.length) showPatternChoices(); }, 1800);
  } else explainPattern(b); // section 23: say the string aloud, show the answer, then try again
});
['pointerdown', 'pointerup', 'touchstart'].forEach(ev => patBox.addEventListener(ev, e => e.stopPropagation()));
oceanLevel({ id: 26, icon: '📿', reward: 'shellclip', tools: [], bubble: 'none',
  setup(B, c) {
    ls.bubbleT = 0; ls.rounds = patternRounds(); ls.round = 0;
    const sn = playerSnake(c.x - 60 * S, B.y1 - 60 * S); sn.leash = { x: sn.x, y: sn.y };
    setTimeout(() => { if (LEVEL && LEVEL.id === 26) showPatternChoices(); }, 1200);
  },
  brain: leashBrain,
  goal: () => ls.rounds.every(r => r.solved) && !ls.wait,
  hint() { const rd = ls.rounds[ls.round]; if (!rd || patBox.hidden) return null;
    const b = patBox.querySelector(`button[data-k="${rd.ans}"]`); if (!b) return null; const r = b.getBoundingClientRect(); return { kind: 'tap', x: r.left + r.width / 2, y: r.top + r.height / 2 }; } });
{
  const overlay = drawLevelOverlay;
  drawLevelOverlay = function () {
    overlay();
    if (!LEVEL || LEVEL.id !== 26 || !ls.rounds) return;
    const rd = ls.rounds[Math.min(ls.round, ls.rounds.length - 1)], items = [...rd.seq, rd.solved ? rd.ans : '?'];
    const gap = 58 * S, x0 = W / 2 - (items.length - 1) * gap / 2, y = Math.max(110 * S, H * .3);
    cx.save(); cx.strokeStyle = '#ffffffb0'; cx.lineWidth = 3 * S; cx.beginPath(); cx.moveTo(x0 - 30 * S, y); cx.lineTo(x0 + (items.length - 1) * gap + 30 * S, y); cx.stroke();
    items.forEach((k, i) => {
      const x = x0 + i * gap;
      if (k === '?') { const q = .5 + .5 * Math.sin(time * 4); cx.setLineDash([5 * S, 5 * S]); cx.strokeStyle = `rgba(255,236,120,${.6 + .4 * q})`; cx.lineWidth = 4 * S; cx.beginPath(); cx.arc(x, y, 22 * S, 0, TAU); cx.stroke(); cx.setLineDash([]); return; }
      const P = PEARL[k], r = P.r * S;
      const g = cx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.6, P.c); g.addColorStop(1, shade(P.c, .82));
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill();
    });
    cx.restore();
  };
  const clearP = clearScene;
  clearScene = function () { patBox.hidden = true; clearP(); };
}

// Ocean 7 (id 27), Under and out: a coral reef with no way round. First a hole on the far side (in one hole, out
// the other), then the snake is lazy over there and needs a pearl path home. Two steps, both learned before.
Object.assign(snakeDialogue, {
  goal27: "A big reef! How do I get past it, and then home?",
  clue27: "Under first, then pearls!",
  hint27: "A hole on the other side, then a pearl path!",
  win27: "Under the reef, then home! Two steps!"
});
oceanLevel({ id: 27, icon: '🪸', reward: 'fish', tools: ['hole', 'food'], maxOf: { hole: 1 }, tapFood: true, foodRange: 220, bubble: 'nest',
  setup(B, c) {
    const x = B.x0 + (B.x1 - B.x0) * .4; ls.wallX = x;
    for (let y = B.y0 - 30 * S; y <= B.y1 + 30 * S; y += 40 * S) place('rock', x + rnd(-6, 6) * S, y, { r: 24 * S });
    const sy = c.y + rnd(-.15, .15) * (B.y1 - B.y0);
    const sn = playerSnake(B.x0 + 90 * S, sy); sn.ang = 0;
    ls.holeA = place('hole', x - 100 * S, sy, { r: 30 * S });
    const top = Math.random() < .5;
    ls.nest = place('nest', B.x1 - 80 * S, top ? B.y0 + 60 * S : B.y1 - 50 * S, { r: 54 * S });
  },
  brain(sn, dt) {
    if (sn.x <= ls.wallX + 30 * S) return tunnelBrain(sn, dt);
    sn.holeCD = 99; sn.toHole = null;
    if (!sn.leash) { sn.leash = { x: sn.x, y: sn.y }; sn.vz = 200 * S; }
    return leashBrain(sn, dt);
  },
  goal: nestGoal,
  hint() {
    const sn = snakes[0]; if (!sn || sn.tunnel || sn.sleep) return null;
    if (sn.x < ls.wallX) {
      if (props.some(p => p.kind === 'hole' && p !== ls.holeA && p.x > ls.wallX)) return null;
      const r = trayRect('hole'); return r && { kind: 'drag', x: r.x, y: r.y, tx: ls.wallX + 120 * S, ty: ls.holeA.y };
    }
    return towardHint(sn, ls.nest);
  } });
// Ocean 8 (id 28), Plan, then go: the snake will swim straight across when tapped, and the current pushes it down
// on the way. A dotted line shows where it will go. Drag the snake up or down until the line reaches the nest, then
// tap it to go. A miss: "Oops!", and it comes back to where he put it, to try again.
Object.assign(snakeDialogue, {
  goal28: "When you tap me, I swim straight. But the water pushes me down!",
  clue28: "Where should I start?",
  hint28: "Move me up, so the water carries me home!",
  tap28: "Ready? Tap me to go!",
  win28: "You planned it with the current! Ocean champion!"
});
oceanLevel({ id: 28, icon: '🏁', reward: 'oceantrophy', tools: [], bubble: 'nest',
  setup(B, c) {
    // the water carries it about a third of the way down on the trip across, so the right start fits on any screen
    const nx = B.x1 - 90 * S, sx = B.x0 + 90 * S, h = B.y1 - B.y0, drift = h * .3;
    ls.current = drift * 110 * S / (nx - sx); ls.plan = 'set';
    const ny = rnd(B.y0 + drift + h * .1, B.y1 - drift - h * .1) ;
    ls.nest = place('nest', nx, ny, { r: 54 * S });
    const sn = playerSnake(sx, ny); sn.ang = sn.marchAng = 0; sn.waiting = true; sn.pace = 110;
    ls.startY = sn.y;
  },
  brain(sn) {
    if (sn.waiting) return { x: sn.x + Math.cos(sn.ang) * 4, y: sn.y, spd: .02 };
    return { x: sn.x + 400 * S, y: sn.y, spd: 1, turnK: 8 };
  },
  goal() { const n = ls.nest; for (const sn of snakes) if (!sn.waiting && Math.hypot(sn.x - n.x, sn.y - n.y) < n.r * .95) { if (!sn.sleep) { sn.sleep = true; sn.sleepT = 0; } return true; } return false; },
  line: kind => (kind === 'hint' && ls.plan === 'set' && planAim() !== null && Math.abs(planAim()) < 25 * S ? 'tap28' : kind + '28'),
  hint() {
    const sn = snakes[0]; if (!sn || !sn.waiting) return null;
    const off = planAim(); if (off === null) return null;
    if (Math.abs(off) < 25 * S) return { kind: 'tap', x: sn.x, y: sn.y };
    return { kind: 'drag', x: sn.x, y: sn.y, tx: sn.x, ty: sn.y - off };
  } });
function planAim() { // how far the dotted line misses the nest (+ means it lands below)
  const sn = snakes[0], n = ls.nest; if (!sn) return null;
  const v = sn.pace * S, drift = ls.current * (n.x - sn.x) / v;
  return sn.y + drift - n.y;
}
{
  const overlay = drawLevelOverlay;
  drawLevelOverlay = function () {
    if (LEVEL && LEVEL.id === 28 && ls.current) {
      drawCurrent();
      const sn = snakes[0];
      if (sn && sn.waiting) { // the dotted line: where it will swim
        const n = ls.nest, v = sn.pace * S, hit = Math.abs(planAim()) < 25 * S;
        cx.save(); cx.setLineDash([4 * S, 10 * S]); cx.lineCap = 'round'; cx.lineWidth = 5 * S; cx.strokeStyle = hit ? 'rgba(255,236,120,.95)' : 'rgba(255,255,255,.85)';
        cx.beginPath(); cx.moveTo(sn.x + 30 * S, sn.y);
        for (let x = sn.x + 30 * S; x <= n.x; x += 12 * S) cx.lineTo(x, sn.y + ls.current * (x - sn.x) / v);
        cx.stroke(); cx.restore();
      }
    }
    overlay();
  };
  const upd = updateLevel;
  updateLevel = function (dt) {
    if (LEVEL && LEVEL.id === 28 && !ls.won) {
      const sn = snakes[0], B = bounds();
      if (sn && !sn.waiting && !sn.sleep) {
        moveSnake(sn, 0, ls.current * dt);
        const n = ls.nest;
        if (sn.x > n.x + 70 * S || sn.y > B.y1 - 12 * S || (sn.x > n.x - 30 * S && Math.abs(sn.y - n.y) > n.r)) { // missed: back to the start line to try again
          narrate('oops'); SFX.boing();
          const dy = ls.startY - sn.y; moveSnake(sn, B.x0 + 90 * S - sn.x, dy); sn.ang = sn.marchAng = 0; sn.waiting = true; ls.plan = 'set'; ls.idle = 0;
        }
      }
    }
    upd(dt);
  };
  // drag the waiting snake up or down; a tap without a drag sends it off
  let grab = null;
  addEventListener('pointerdown', e => {
    if (e.target !== cv || MODE !== 'level' || !LEVEL || LEVEL.id !== 28 || ls.won) return;
    const sn = snakes[0]; if (!sn || !sn.waiting || Math.hypot(sn.x - e.clientX, sn.y - e.clientY) > 70 * S) return;
    e.stopImmediatePropagation(); ac(); ls.idle = 0; grab = { id: e.pointerId, y0: e.clientY, sy: sn.y, moved: false };
  }, true);
  addEventListener('pointermove', e => {
    if (!grab || grab.id !== e.pointerId) return;
    const sn = snakes[0], B = bounds(), dy = e.clientY - grab.y0; if (!grab.moved && Math.abs(dy) < 10) return;
    grab.moved = true; ls.idle = 0;
    const ny = clamp(grab.sy + dy, B.y0 + 10 * S, B.y1 - 10 * S); moveSnake(sn, 0, ny - sn.y); ls.startY = sn.y;
  }, true);
  const lift = e => {
    if (!grab || grab.id !== e.pointerId) return;
    const g = grab; grab = null; const sn = snakes[0]; if (!sn || !LEVEL || LEVEL.id !== 28) return;
    if (!g.moved) { sn.waiting = false; ls.plan = 'go'; sn.giggle = .8; SFX.boing(); sn.vz = 260 * S; }
    else SFX.tok();
  };
  addEventListener('pointerup', lift, true); addEventListener('pointercancel', lift, true);
}
// The Ocean trophy stands on the map at the end of the Ocean path, like the Garden one.
{
  const drawMapOT = drawMap;
  drawMap = function () {
    drawMapOT();
    if (!progress.done[28]) return;
    const i = LEVELS.findIndex(l => l.id === 28), p = mapStones()[i]; if (!p) return;
    const r = Math.max(30, 40 * S), x = p.x - r * 1.05, y = p.y - r * 1.15 + Math.sin(time * 2) * 3 * S;
    if (!drawIcon('trophy', x, y, r * 1.1)) { cx.font = `${r * .9}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('🏆', x, y); }
  };
}
LADDERS[26] = { sparkle: 4, clue: 8, hand: 13 };
LADDERS[28] = { sparkle: 7, clue: 13, hand: 21 };

/* ---------- 22. A grown-up tip for every level ---------- */
// The "Play together" card in ⚙ has general ideas. During a level, a small 👪 button beside the map button opens a
// tip for that level: one thing to ask while playing, and one thing to try away from the screen. Grown-ups can turn
// the button off in ⚙ (on by default). English lives here in UI_EN; lang-xx.js files can translate the same keys.
const TIPS = {
  1: ["How many did the snake eat? Let's count on our fingers.", "Count snacks or toys out loud, touching each one, then ask \"How many?\""],
  2: ["Where does the snake want to go? How can we get it there?", "Lay a trail of cereal or blocks for a stuffed animal to follow home."],
  3: ["What will happen when the snake bumps the rock?", "Roll a ball at a block or a pillow and guess which way it will go."],
  4: ["When should we tap? Now, or wait a little?", "Play red light, green light: stop and go on the word."],
  5: ["How can the snake get across the water?", "Lay a blue towel river and build a block bridge for a toy car."],
  7: ["Which one floats, the rock or the log? Why do you think so?", "At bath time, test which toys sink and which float."],
  8: ["What do we do first? And then what?", "Use first-then talk in routines: \"First shoes, then outside.\""],
  9: ["Which nest is the same color as this snake?", "Sort socks, blocks or crayons into piles by color."],
  10: ["The rocks are in the way. Which way can the snake go around?", "Make a pillow wall and find a way around it, not through it."],
  11: ["How many babies hatched? Who is first in the line?", "Line up toys for a parade and count them. Who is first, who is last?"],
  12: ["The snake goes in here. Where will it come out?", "Roll a ball through a cardboard tube and guess which end it comes out of."],
  6: ["Is the bridge in the right spot before we press go?", "Build a ramp, guess where the car will stop, then let it go. Move one thing and try again."],
  21: ["Let's keep counting past five. What comes after six?", "Count the stairs together as you climb them."],
  22: ["Which snake is bigger? Which nest will fit it?", "Match big and small: shoes, cups or spoons from the kitchen."],
  23: ["Where does this shell go? How do you know?", "Sort laundry or toys into two baskets: \"Where does this one go?\""],
  24: ["Where will the pearl float to? What if we drop it higher?", "Drop a leaf in a puddle, a stream or the bath and watch where the water takes it."],
  25: ["Where is the gap in the kelp? Which way first?", "Make a maze with chairs and cushions and find the way through together."],
  26: ["Big, small, big, small... what comes next? Say it out loud together.", "Make patterns with snacks, blocks or claps: clap, stomp, clap, stomp..."],
  27: ["What do we do first? And what comes after that?", "Talk through two-step jobs: \"First we go under the table, then we crawl to the door.\""],
  28: ["Where should the snake start so the water brings it home? Let's guess before we tap.", "Float a toy boat in the bath, push it gently and guess where it will drift."]
};
for (const [id, [ask, tryIt]] of Object.entries(TIPS)) { UI_EN['tipAsk' + id] = ask; UI_EN['tipTry' + id] = tryIt; }
Object.assign(UI_EN, {
  tipButton: 'Grown-up tip for this level', tipAsk: 'Ask while playing', tipTry: 'Try away from the screen', tipClose: 'Back to the game',
  tipsOn: 'Grown-up tips in levels: on', tipsOff: 'Grown-up tips in levels: off'
});
const tipsKey = 'wiggleSnakes.tips';
let tipsOn = true;
try { tipsOn = localStorage.getItem(tipsKey) !== 'off'; } catch (e) {}
const tipUI = document.createElement('div');
tipUI.innerHTML = `<style>
#tipBtn{width:50px;height:50px;font-size:24px;background:var(--ws-butter)}
#tipCard{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9;display:grid;place-items:center;background:var(--ws-scrim-a36)}
#tipCard[hidden]{display:none}
#tipCard section{box-sizing:border-box;width:90vw;max-width:400px;font-family:inherit;font-size:var(--type-body);font-weight:var(--type-w-regular);line-height:var(--type-lh-body);color:var(--ws-pond-ink);border-radius:30px 26px 32px 24px;padding:16px 20px;background:var(--ws-cream);box-shadow:0 8px 25px var(--ws-shadow-green-a22)}
#tipCard h3{font-family:inherit;font-size:var(--type-body);font-weight:var(--type-w-heavy);line-height:var(--type-lh-ui);margin:12px 0 3px;color:var(--ws-bark)}
#tipCard p{margin:0}
#tipCard button{width:100%;margin-top:14px;font-family:inherit;font-size:var(--type-body);font-weight:var(--type-w-bold);line-height:var(--type-lh-ui);border:none;padding:12px;border-radius:24px 22px 25px 21px;background:var(--ws-mint);color:var(--ws-pond-ink-2);cursor:pointer}
</style><div id="tipCard" hidden role="dialog" aria-modal="true"><section></section></div>`;
document.body.appendChild(tipUI);
const tipCard = tipUI.querySelector('#tipCard');
const tipBtn = document.createElement('button');
tipBtn.className = 'btn'; tipBtn.id = 'tipBtn'; tipBtn.setAttribute('aria-label', t('tipButton'));
tipBtn.innerHTML = panelPic('together', '👪').replace('height:1.5em', 'height:30px');
document.querySelector('.worlds').appendChild(tipBtn);
const tipFor = id => TIPS[id] ? [t('tipAsk' + id), t('tipTry' + id)] : null;
function showTip() {
  const tip = LEVEL && tipFor(LEVEL.id); if (!tip) return;
  tipCard.querySelector('section').innerHTML = `<h3>💬 ${t('tipAsk')}</h3><p>${tip[0]}</p><h3>🏠 ${t('tipTry')}</h3><p>${tip[1]}</p><button>${t('tipClose')}</button>`;
  tipCard.hidden = false; ls.idle = 0;
}
tipBtn.addEventListener('click', e => { e.stopPropagation(); ac(); SFX.tok(); showTip(); });
tipCard.addEventListener('click', e => { e.stopPropagation(); if (e.target === tipCard || e.target.closest('button')) tipCard.hidden = true; });
['pointerdown', 'pointerup', 'touchstart'].forEach(ev => { tipCard.addEventListener(ev, e => e.stopPropagation()); tipBtn.addEventListener(ev, e => e.stopPropagation()); });
{
  const setUITip = setUI;
  setUI = function () { setUITip(); tipBtn.style.display = MODE === 'level' && tipsOn && LEVEL && TIPS[LEVEL.id] ? '' : 'none'; if (MODE !== 'level') tipCard.hidden = true; };
  tipBtn.style.display = 'none';
  // For grown-ups > Playing together: a switch for the tip button in levels
  const box = themeUI.querySelector('#gsTogether');
  box.insertAdjacentHTML('beforeend', gsRow({ label: t('tipsRow'), id: 'gsTips', right: gsSwitch(tipsOn) }));
  const sw = box.querySelector('#gsTips');
  const label = () => { sw.querySelector('.gsSw').classList.toggle('on', tipsOn); sw.setAttribute('aria-pressed', tipsOn); };
  label();
  sw.addEventListener('click', e => { e.stopPropagation(); tipsOn = !tipsOn; try { localStorage.setItem(tipsKey, tipsOn ? 'on' : 'off'); } catch (er) {} label(); });
}

if (location.hash === '#plan-test') startLevel(LEVELS.findIndex(l => l.id === 6));


/* ---------- 23. A wrong answer: "Nice try!", show why, then try again (owner, 2026-12-17) ---------- */
// No answer is lost and nothing celebrates until the answer is right. The snake stays kind, shows the right answer
// and how to find it, then hands the question back. "How many?" (level 1): "Nice try! Not four." The strawberries
// light up one by one as it counts "One! Two! Three!", then "Let's try again!" and the same three answers come back.
// Pattern (Ocean 6): "Nice try! Let's look again." Each pearl lights up as it says "Big! Small! ...", the answer
// pearl appears in the gap, then "Let's try again!". Shells (Ocean 3): the shell hops back and its own basket glows.
Object.assign(snakeDialogue, {
  not2: "Nice try! Not two.", not3: "Nice try! Not three.", not4: "Nice try! Not four.",
  not5: "Nice try! Not five.", not6: "Nice try! Not six.",
  tryAgain: "Let's try again!",
  lookAgain: "Nice try! Let's look again.",
  big: "Big!", small: "Small!", pink: "Pink!", white: "White!",
  shellPink: "Nice try! Pink shells go in the pink basket.",
  shellOrange: "Nice try! Orange shells go in the orange basket."
});
// Say a line, then go on when it ends. ms is the longest wait, for a voice that can't say when it has finished
// (voice off, the Android phone voice). Anything left over from a level that has closed is dropped.
function sayThen(id, ms, next) {
  const tok = ls; let gone = false, tm = 0;
  const go = () => { if (gone) return; gone = true; clearTimeout(tm); if (ls === tok && MODE === 'level') { ls.idle = 0; next(); } };
  tm = setTimeout(go, voiceEnabled() ? ms : ms * .6);
  narrate(id, () => setTimeout(go, 220));
  const clip = recording; // a recorded clip: wait for all of it, however long the take (translations run longer)
  if (clip) clip.addEventListener('loadedmetadata', () => {
    if (!gone && isFinite(clip.duration)) { clearTimeout(tm); tm = setTimeout(go, clip.duration * 1000 + 700); }
  });
}
function sayAll(steps, last) { // [[id, ms, before()], ...] one after another, then last()
  const step = i => {
    if (i >= steps.length) return last && last();
    const [id, ms, before] = steps[i]; if (before) before();
    sayThen(id, ms, () => step(i + 1));
  };
  step(0);
}
const shakeBtn = b => { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 600); };
{
  const st = document.createElement('style');
  st.textContent = `#howMany button.nope,#patBox button.nope{animation:wsNope .55s ease-in-out;opacity:.55}
@keyframes wsNope{0%,100%{transform:translateX(0)}20%{transform:translateX(-9px)}40%{transform:translateX(8px)}60%{transform:translateX(-6px)}80%{transform:translateX(4px)}}
@media (prefers-reduced-motion:reduce){#howMany button.nope,#patBox button.nope{animation:none}}`;
  document.head.appendChild(st);
}
function explainCount(b) {
  const n = ls.target, said = +b.dataset.n;
  ls.explaining = true; ls.idle = 0; SFX.boing(); shakeBtn(b);
  const sn = snakes[0]; if (sn) emote('happy', sn, .3);
  const gap = 50 * S, x0 = W / 2 - (n - 1) / 2 * gap, y = 48 * S;
  const count = [];
  for (let i = 0; i < n; i++) count.push([NUM_LINE[i + 1], 1400, () => {
    ls.lit = i; SFX.pop(); burst(x0 + i * gap, y, 8, { c: ['#fff', '#ffe45c'], shape: 'star', size: 6, g: 0, life: .5 });
  }]);
  setTimeout(() => { if (LEVEL && LEVEL.id === 1) howBox.hidden = true; }, 650);
  sayAll([['not' + said, 3000], ['letscount', 2200], ...count, ['tryAgain', 1900, () => { ls.lit = -1; ls.litAll = true; }]], () => {
    if (!LEVEL || LEVEL.id !== 1 || ls.won) return;
    ls.litAll = false; ls.explaining = false; askHowMany(true);
  });
}
{ // while it counts, every strawberry counted so far stays lit; at "Let's try again!" they all glow together
  const hudNow = L1.hud;
  L1.hud = function () {
    hudNow();
    if (!ls.explaining) return;
    const n = ls.target || 3, gap = 50 * S, x0 = W / 2 - (n - 1) / 2 * gap, y = 48 * S, upTo = ls.litAll ? n - 1 : ls.lit;
    for (let i = 0; i <= upTo; i++) { // each counted strawberry grows, gets a gold ring and its number underneath
      const x = x0 + i * gap, pop = i === ls.lit ? 1.18 : 1.08;
      circle(x, y, 27 * S * pop, '#fff3a8'); drawApple(x, y + 2 * S, 16 * S * pop);
      cx.save(); cx.strokeStyle = '#ffb81c'; cx.lineWidth = 4 * S; cx.globalAlpha = .6 + .4 * Math.sin(time * 6 + i);
      cx.beginPath(); cx.arc(x, y, 29 * S * pop, 0, TAU); cx.stroke(); cx.restore();
      drawNumber(i + 1, x, y + 46 * S, 30 * S);
    }
  };
}
const PEARL_WORD = { B: 'big', s: 'small', P: 'pink', W: 'white' };
function explainPattern(b) {
  const rd = ls.rounds[ls.round]; if (!rd) return;
  ls.wait = true; ls.idle = 0; SFX.boing(); shakeBtn(b);
  setTimeout(() => { if (LEVEL && LEVEL.id === 26) patBox.hidden = true; }, 650);
  const steps = [['lookAgain', 3000, () => { ls.patLit = -1; }]];
  rd.seq.forEach((k, i) => steps.push([PEARL_WORD[k], 1400, () => { ls.patLit = i; SFX.pop(); }]));
  steps.push([PEARL_WORD[rd.ans], 1400, () => { ls.patLit = rd.seq.length; ls.patGhost = true; SFX.note(5); }]);
  steps.push(['tryAgain', 1900, () => { ls.patLit = -1; }]);
  sayAll(steps, () => {
    if (!LEVEL || LEVEL.id !== 26 || ls.won) return;
    ls.patGhost = false; ls.wait = false; showPatternChoices();
  });
}
{ // the pearl being said gets a gold ring; the answer shows faintly in the gap
  const overlay = drawLevelOverlay;
  drawLevelOverlay = function () {
    overlay();
    if (!LEVEL || LEVEL.id !== 26 || !ls.rounds || !ls.wait || ls.patLit === undefined) return;
    const rd = ls.rounds[ls.round]; if (!rd || rd.solved) return;
    const n = rd.seq.length + 1, gap = 58 * S, x0 = W / 2 - (n - 1) * gap / 2, y = Math.max(110 * S, H * .3);
    cx.save();
    if (ls.patGhost) {
      const P = PEARL[rd.ans], r = P.r * S, x = x0 + rd.seq.length * gap;
      cx.globalAlpha = .65 + .25 * Math.sin(time * 5);
      const g = cx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.6, P.c); g.addColorStop(1, shade(P.c, .82));
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill(); cx.globalAlpha = 1;
    }
    if (ls.patLit >= 0) {
      cx.strokeStyle = '#ffd23c'; cx.lineWidth = 4 * S; cx.globalAlpha = .7 + .3 * Math.sin(time * 8);
      cx.beginPath(); cx.arc(x0 + ls.patLit * gap, y, 29 * S, 0, TAU); cx.stroke();
    }
    cx.restore();
  };
}
function explainShell(sh) {
  ls.glowB = { c: sh.c, t: time }; ls.idle = 0;
  const b = ls.baskets[sh.c]; burst(b.x, b.y, 10, { c: ['#fff', SHELL_COL[sh.c]], shape: 'star', size: 7, g: 0, life: .8 });
  sayThen(sh.c === 0 ? 'shellPink' : 'shellOrange', 3600, () => {});
}
{ // the right basket glows in its own colour for a few seconds
  const overlay = drawLevelOverlay;
  drawLevelOverlay = function () {
    overlay();
    if (!LEVEL || LEVEL.id !== 23 || !ls.glowB || !ls.baskets) return;
    const age = time - ls.glowB.t; if (age > 3.5) return;
    const b = ls.baskets[ls.glowB.c], k = 1 + .08 * Math.sin(age * 7);
    cx.save(); cx.globalAlpha = Math.min(1, (3.5 - age) * 1.5); cx.strokeStyle = SHELL_COL[ls.glowB.c]; cx.lineWidth = 7 * S;
    cx.setLineDash([10 * S, 8 * S]); cx.lineDashOffset = -age * 40 * S;
    cx.beginPath(); cx.ellipse(b.x, b.y, b.r * 1.35 * k, b.r * .85 * k, 0, 0, TAU); cx.stroke(); cx.restore();
  };
}
