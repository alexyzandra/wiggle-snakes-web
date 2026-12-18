/* ---------- Where each accessory is worn ----------
   Most prizes sit on top of the head (drawHat). A few make more sense elsewhere on the body:
     bow      -> tied near the tip of the tail, so it wiggles along behind the snake
     starfish -> stuck on the snake's back, the way a starfish clings to a rock
     baby     -> rides piggyback on the snake's back
     pearls   -> a necklace under the chin
     fish     -> a friend that swims along beside the snake's head
     (shellclip stays on the head, clipped on like a hair clip)
   Anything not listed in WORN_ON stays on the head. The prize still flies to the head first; the snake then wears it here. */
const WORN_ON = { bow: 'tail', starfish: 'back', baby: 'back', pearls: 'neck', fish: 'friend' };
// Painted ocean prizes (snake-art 64210 -> ic-sailor.png, ic-starfish.png): the game draws them instead of the flat ones.
// Ocean part 2 prizes (snake-art ocean3 sheet -> ic-pearls.png, ic-shellclip.png, ic-fish.png), and the map stops.
const PAINTED_PRIZES = ['sailor', 'starfish', 'pearls', 'shellclip', 'fish'];
for (const k of PAINTED_PRIZES) if (PRIZE[k]) { ART_READY[k] = true; PRIZE[k].pic = 'ic-' + k; iconImage(k); }
if (PRIZE.shellclip) PRIZE.shellclip.line = 'prizeShellClip';
Object.assign(MAP_ART, { '🌿': 'kelp' }); Object.assign(MAP_ICON, { '📿': 'pearls', '🪸': 'coral' });
{
  const st = document.createElement('style');
  const sel = k => 'html:not(.classic) .win .reward.' + k;
  st.textContent = PAINTED_PRIZES.concat('oceantrophy').map(sel).join(', ') + ' {color:transparent;background:#fff center/80% auto no-repeat;width:58px;height:58px}'
    + PAINTED_PRIZES.map(k => ` ${sel(k)} {background-image:url(ic-${k}.png)}`).join('') + ` ${sel('oceantrophy')} {background-image:url(ic-trophy.png);background-size:auto 80%}`;
  document.head.appendChild(st);
}
// What the snake says when it puts each one on. New lines, so an old recording that says "hat" or "head" never plays;
// until these are recorded the device voice reads them. Translations in lang-*.js win over the ones here.
Object.assign(snakeDialogue, {
  prizeBow: "A bow on my tail! Do I look good?",
  prizeStarfish: "A starfish friend on my back!",
  prizeBabyBack: "A baby snake! It rides on my back!",
  prizeShellClip: "A shell clip! Do I look good?"
});
PRIZE.bow.line = 'prizeBow'; PRIZE.starfish.line = 'prizeStarfish'; PRIZE.baby.line = 'prizeBabyBack';
{
  const tr = {
    es: { prizeShellClip: "¡Una pinza de concha! ¿Cómo me veo?", prizeBow: "¡Un lazo en mi cola! ¿Cómo me veo?", prizeStarfish: "¡Una estrella de mar amiga en mi espalda!", prizeBabyBack: "¡Una serpiente bebé! ¡Va en mi espalda!" },
    pt: { prizeShellClip: "Uma presilha de concha! Como eu estou?", prizeBow: "Um laço no meu rabo! Como eu estou?", prizeStarfish: "Uma estrela-do-mar amiga nas minhas costas!", prizeBabyBack: "Uma cobrinha bebê! Ela anda nas minhas costas!" },
    fr: { prizeShellClip: "Une barrette coquillage ! Ça me va bien ?", prizeBow: "Un nœud sur ma queue ! Ça me va bien ?", prizeStarfish: "Une étoile de mer amie sur mon dos !", prizeBabyBack: "Un bébé serpent ! Il se promène sur mon dos !" },
    de: { prizeShellClip: "Eine Muschelspange! Wie sehe ich aus?", prizeBow: "Eine Schleife an meinem Schwanz! Wie sehe ich aus?", prizeStarfish: "Ein Seestern-Freund auf meinem Rücken!", prizeBabyBack: "Ein Schlangenbaby! Es reitet auf meinem Rücken!" },
    zh: { prizeShellClip: "贝壳发夹！我好看吗？", prizeBow: "尾巴上的蝴蝶结！我好看吗？", prizeStarfish: "背上有个海星朋友！", prizeBabyBack: "一条蛇宝宝！它骑在我的背上！" }
  };
  for (const l in tr) if (LANG_TEXT[l] && LANG_TEXT[l].lines) for (const k in tr[l]) if (!LANG_TEXT[l].lines[k]) LANG_TEXT[l].lines[k] = tr[l][k];
}
{
  const hatOnHead = drawHat;
  drawHat = function (s, x, y, R) {
    if (WORN_ON[s.hat]) return;
    if (s.hat === 'shellclip' && !CLASSIC) { // a barrette high on the back of the head, away from the eyes
      const fx = s.view ? s.view.x : 1, back = fx < 0 ? 1 : -1, side = Math.min(1, Math.abs(fx) * 2.5);
      cx.save(); cx.translate(x + back * R * (.2 + .3 * side), y + R * .18); cx.rotate(back * (.25 + .35 * side));
      const ok = drawIcon('shellclip', 0, 0, R * .78, false); cx.restore(); if (ok) return;
    }
    if (s.hat === 'sailor' && !CLASSIC) { // the painted cap, a little bigger than the flat one it replaces
      const k = R / 30; cx.save(); cx.translate(x, y); cx.scale(k, k);
      const ok = drawIcon('sailor', 0, 8, 54, true); cx.restore(); if (ok) return;
    }
    hatOnHead(s, x, y, R);
  };
  // a body point (screen position) a fraction t of the way from head (0) to tail (1), its direction, and whether it is underground
  const bodyAt = (s, t) => {
    const G = s.segs, n = G.length; if (n < 3) return null;
    const j = Math.max(1, Math.min(n - 2, Math.round(t * (n - 1)))), g = G[j], a = G[j - 1], b = G[j + 1];
    const r = segR(s, j);
    return { x: g.x, y: g.y - g.z - s.lift, r, ang: Math.atan2(a.y - b.y, a.x - b.x), under: g.z < -r * .5 };
  };
  const drawSnakeBody = drawSnake;
  drawSnake = function (s) {
    drawSnakeBody(s);
    if (!WORN_ON[s.hat] || WORN_ON[s.hat] === 'neck') return; // the necklace goes on with the head, below
    const R = baseR * s.size;
    if (s.hat === 'bow') {
      const p = bodyAt(s, .84); if (!p || p.under) return;
      // across the tail, kept the right way up, with a little flutter as the tail swings
      let a = p.ang + Math.PI / 2; if (Math.cos(a) < 0) a += Math.PI;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(a + Math.sin(time * 6 + s.id) * .12);
      const w = R * 2.1;
      if (!drawIcon('bow', 0, 0, w, false)) { const k = w / 40; cx.scale(k, k); cx.fillStyle = '#ff5fa2'; cx.strokeStyle = '#b8336d'; cx.lineWidth = 3;
        for (const d of [-1, 1]) { cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(20 * d, -12); cx.lineTo(20 * d, 12); cx.closePath(); cx.fill(); cx.stroke(); }
        circle(0, 0, 6, '#ff8fc4'); }
      cx.restore();
    } else if (s.hat === 'starfish') {
      const p = bodyAt(s, .32); if (!p || p.under) return;
      cx.save(); cx.translate(p.x, p.y - p.r * .3); cx.rotate(Math.sin(time * 2 + s.id) * .12 + .3);
      const w = R * 1.5;
      if (CLASSIC || !drawIcon('starfish', 0, 0, w, false)) { const k = R / 30 * 1.15; cx.scale(k, k); cx.lineJoin = 'round';
        cx.fillStyle = '#ff9a3d'; cx.strokeStyle = '#c2571a'; cx.lineWidth = 2.5;
        cx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 7 : 17; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        cx.closePath(); cx.fill(); cx.stroke(); circle(0, 0, 2.5, '#ffd9a8'); }
      cx.restore();
    } else if (s.hat === 'fish') {
      // swims just ahead of the snake's face, up by its cheek, leading the way the snake is looking
      const h = s.segs[0]; if (!h || h.z < -segR(s, 0) * .5) return;
      const fx = s.view ? s.view.x : Math.cos(s.ang), dir = fx < 0 ? -1 : 1, t = time * 3 + s.id;
      cx.save(); cx.translate(h.x + dir * R * 1.7, h.y - h.z - s.lift - R * .95 + Math.sin(t) * R * .1); cx.scale(dir, 1); cx.rotate(Math.sin(t * 1.7) * .08);
      const w = R * 1.5;
      if (CLASSIC || !drawIcon('fish', 0, 0, w, false)) { const k = R / 30; cx.scale(k, k); cx.fillStyle = '#ff9a3d'; cx.strokeStyle = '#c2571a'; cx.lineWidth = 2;
        cx.beginPath(); cx.ellipse(0, 0, 11, 7, 0, 0, TAU); cx.fill(); cx.stroke();
        cx.beginPath(); cx.moveTo(-9, 0); cx.lineTo(-18, -7); cx.lineTo(-18, 7); cx.closePath(); cx.fill(); cx.stroke();
        circle(5, -2, 2.4, '#fff'); circle(5.6, -2, 1.2, '#222'); }
      cx.restore();
    } else if (s.hat === 'baby') {
      // sits up on the back, a third of the way down, bobbing with the ride; faces the way the snake is going
      const p = bodyAt(s, .36); if (!p || p.under) return;
      const art = !CLASSIC && babyArt((s.pal && s.pal.a) || '#4aa8e0');
      cx.save(); cx.translate(p.x, p.y - p.r * .2 + Math.sin(time * 4 + s.id) * R * .05);
      if (art) {
        if (Math.cos(p.ang) < 0) cx.scale(-1, 1);
        const w = R * 1.75, h = w * art.height / art.width; cx.drawImage(art, -w / 2, -h * .92, w, h);
      } else { // Original look: the little curled baby from thinking.js, moved here
        const k = R / 30; cx.scale(k, k);
        const a = (s.pal && s.pal.a) || '#2ec4ff', b = (s.pal && s.pal.b) || '#fff';
        cx.fillStyle = a; cx.strokeStyle = (s.pal && s.pal.out) || '#333'; cx.lineWidth = 2.5;
        cx.beginPath(); cx.ellipse(0, 0, 17, 6, 0, 0, TAU); cx.fill(); cx.stroke();
        circle(-6, 0, 2.5, b); circle(5, 1, 2.5, b);
        cx.beginPath(); cx.arc(8, -12, 9, 0, TAU); cx.fill(); cx.stroke();
        circle(5, -14, 3, '#fff'); circle(11, -14, 3, '#fff'); circle(5.6, -13.6, 1.5, '#222'); circle(11.6, -13.6, 1.5, '#222');
      }
      cx.restore();
    }
  };
}
// Pearl necklace: a ring of pearls round the neck where the body comes out from behind the head, across the body.
// Drawn just before the head, so the head sits in front of it in both looks.
function drawNecklace(s, ox, oy, headR) {
  if (WORN_ON[s.hat] !== 'neck' || !s.segs || s.segs.length < 4) return;
  const G = s.segs, h = G[0]; let j = 1;
  while (j < G.length - 2 && Math.hypot(G[j].x - h.x, G[j].y - h.y) < headR) j++;
  const g = G[j], a = G[j - 1], b = G[j + 1], r = segR(s, j); if (g.z < -r * .5) return;
  const ang = Math.atan2(a.y - b.y, a.x - b.x), w = r * 2.7;
  cx.save(); cx.translate(g.x - h.x + ox, (g.y - g.z) - (h.y - h.z) + oy - r * .1); cx.rotate(ang);
  const im = !CLASSIC && iconImage('pearls');
  if (im && im.complete && im.naturalWidth) cx.drawImage(im, -w * .26, -w / 2, w * .52, w);
  else for (let i = 0; i < 9; i++) { const t = -Math.PI / 2 + i * Math.PI / 8; circle(Math.cos(t) * w * .18, Math.sin(t) * w * .45, r * .2, '#fff8f0'); }
  cx.restore();
}
{
  const studyHeadNow = studyHead; // painted look: called with the canvas already moved to the head
  studyHead = function (s, face, R, color, angle) { drawNecklace(s, 0, 0, R * .8); return studyHeadNow(s, face, R, color, angle); };
  const drawHeadNow = drawHead; // Original look: absolute coordinates
  drawHead = function (s, P) { if (P && P[0]) drawNecklace(s, P[0].x, P[0].y, baseR * s.size * 1.1); return drawHeadNow(s, P); };
}
// The first prize is a real hat: level 1 now gives the party hat, and the bow moves to level 3.
lv(1).reward = 'party'; lv(3).reward = 'bow';
