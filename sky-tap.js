/* ---------- Tap the sky: the sun giggles, clouds go boomph (owner idea, 2026-12-17) ----------
   Sun: grows with a springy squash-and-stretch wiggle, its rays spin faster, a warm glow ring and gold sparkles
   float out, and it giggles (sun-giggle1..3.wav, made by voice/sun_giggle.py). The Cartoon sun also screws its
   eyes shut and laughs with an open mouth. A giggle that is still playing is never doubled up.
   Clouds: ever so subtle. A soft squish, a few tiny puffs, and a low pillowy "boomph" (synth below, no file).
   In levels the garden clouds still drop their little rain, as before, without the old tinkle.
   Works on the rolling map (both orientations) and in the garden levels, in the Watercolor and Cartoon looks.
   The draw code reports where it put the sun (sunPose) so the taps always line up with what's on screen. */
(() => {
const SUN_R = 62; // tap radius around the sun's centre, times S (the drawn sun is ~45 S across the face plus rays)
const sky = []; // our own sparkles: the map doesn't draw the game's particles
let lastT = 0, giggle = null, gIdx = 0;
const GIGGLES = [1, 2, 3].map(n => 'sun-giggle' + n + '.wav');

// Called by every place that draws the sun, with the canvas already moved to the sun's centre.
window.sunPose = function (x, y, alpha = 1) {
  sunFx.x = x; sunFx.y = y; sunFx.at = performance.now(); sunFx.a = alpha;
  const t = sunFx.t; if (t > 1.6) return;
  const grow = .26 * Math.exp(-2.6 * t) * Math.sin(Math.min(t * 11, Math.PI / 2 + (t * 11 - Math.PI / 2) * .8));
  const sq = .07 * Math.exp(-4 * t) * Math.sin(24 * t); // squash and stretch
  cx.translate(0, -12 * S * Math.exp(-3 * t) * Math.sin(Math.min(Math.PI, t * 6))); // a little hop
  cx.rotate(.2 * Math.exp(-2.4 * t) * Math.sin(17 * t));
  cx.scale((1 + grow) * (1 + sq), (1 + grow) * (1 - sq));
};
// Clouds: a soft squish, drawn around the cloud's centre. Caller does cx.save() first and cx.restore() after.
window.cloudSquish = function (c) {
  const t = c.boomph == null ? 9 : time - c.boomph; if (t > 1) return;
  const k = .09 * Math.exp(-5 * t) * Math.sin(12 * t);
  cx.translate(c.x, c.y); cx.scale(1 + k, 1 - k); cx.translate(-c.x, -c.y);
};
// The Cartoon look's smiling sun (shared by the levels and the map). Giggles while tapped.
window.drawToonSun = function () {
  const laughing = sunFx.t < 1.2;
  cx.save(); cx.rotate(time * .25 + sunFx.spin); cx.fillStyle = '#ffe680';
  for (let i = 0; i < 12; i++) { cx.rotate(TAU / 12); cx.beginPath(); roundedRect(48 * S, -6 * S, 22 * S, 12 * S, 6 * S); cx.fill(); }
  cx.restore();
  circle(0, 0, 42 * S, '#ffd23f');
  cx.strokeStyle = '#7a4a00'; cx.fillStyle = '#7a4a00'; cx.lineWidth = 3.5 * S; cx.lineCap = 'round';
  if (laughing) {
    for (const dx of [-14, 14]) { cx.beginPath(); cx.arc(dx * S, -4 * S, 5.5 * S, Math.PI + .25, -.25); cx.stroke(); } // happy squeezed eyes
    const open = 1 + .25 * Math.sin(sunFx.t * 30); // the mouth bounces with the laugh
    cx.beginPath(); cx.moveTo(-13 * S, 3 * S); cx.quadraticCurveTo(0, 3 * S + 22 * S * open, 13 * S, 3 * S); cx.closePath(); cx.fill();
    cx.save(); cx.clip(); circle(0, 3 * S + 16 * S * open, 8 * S, '#ff7a7a'); cx.restore();
  } else {
    circle(-14 * S, -6 * S, 4 * S, '#7a4a00'); circle(14 * S, -6 * S, 4 * S, '#7a4a00');
    cx.beginPath(); cx.arc(0, 4 * S, 14 * S, .3, Math.PI - .3); cx.stroke();
  }
  const blush = laughing ? .7 : .45;
  circle(-24 * S, 8 * S, 6 * S, `rgba(255,120,90,${blush})`); circle(24 * S, 8 * S, 6 * S, `rgba(255,120,90,${blush})`);
};

/* ---- sounds ---- */
function boomph() { // a low, soft pillow thump: a falling sine under a puff of filtered noise
  const a = ac(); if (!a || muted) return;
  const t = a.currentTime;
  const o = a.createOscillator(), g = a.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(rnd(120, 150), t); o.frequency.exponentialRampToValueAtTime(55, t + .32);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .025); g.gain.exponentialRampToValueAtTime(.0001, t + .38);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + .42);
  const n = Math.floor(a.sampleRate * .3), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), ng = a.createGain();
  src.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(160, t + .25);
  ng.gain.setValueAtTime(.0001, t); ng.gain.exponentialRampToValueAtTime(.12, t + .02); ng.gain.exponentialRampToValueAtTime(.0001, t + .28);
  src.connect(f).connect(ng).connect(a.destination); src.start(t);
}
function sunGiggle() {
  if (muted) return;
  if (giggle && !giggle.ended && !giggle.paused && giggle.currentTime < giggle.duration - .15) return; // still laughing
  const clip = new Audio(GIGGLES[gIdx++ % GIGGLES.length]); clip.volume = .85; giggle = clip;
  clip.play().catch(() => SFX.giggle()); clip.onerror = () => SFX.giggle();
}

/* ---- taps ---- */
function sunHit(x, y) {
  return performance.now() - sunFx.at < 250 && sunFx.a > .5 && Math.hypot(x - sunFx.x, y - sunFx.y) < SUN_R * S * (sunFx.t < 1.6 ? 1.2 : 1);
}
function tapSun() {
  sunFx.t = 0; sunGiggle();
  sky.push({ ring: true, x: sunFx.x, y: sunFx.y, life: 0, max: .7 });
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU + rnd(-.2, .2), sp = rnd(70, 160) * S, r0 = 46 * S;
    sky.push({ x: sunFx.x + Math.cos(a) * r0, y: sunFx.y + Math.sin(a) * r0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: -25 * S,
      life: 0, max: rnd(.8, 1.3), c: pick(['#fff6b0', '#ffd23f', '#ffffff', '#ffb347']), size: rnd(5, 9) * S, rot: rnd(0, TAU), vr: rnd(-4, 4), shape: 'star' });
  }
}
function cloudAt(x, y) {
  if (!skyLook.clouds) return null;
  for (const c of decor.clouds) if (Math.abs(x - c.x) < 75 * c.s && Math.abs(y - c.y) < 42 * c.s) return c;
  return null;
}
function tapCloud(c) {
  if (c.boomph != null && time - c.boomph < .35) return; // let it settle first: soft, not a drum
  c.boomph = time; boomph();
  for (let i = 0; i < 5; i++) {
    const side = i % 2 ? 1 : -1;
    sky.push({ x: c.x + side * rnd(40, 70) * c.s, y: c.y + rnd(0, 25) * c.s, vx: side * rnd(15, 40) * S, vy: rnd(-10, 10) * S, g: 0,
      life: 0, max: rnd(.6, .9), c: CLASSIC ? '#ffffff' : '#fffdf5', size: rnd(6, 11) * S * c.s / S, rot: 0, vr: 0, shape: 'puff' });
  }
  if (MODE !== 'map' && world === 0) // the level garden's clouds keep their little rain
    for (let i = 0; i < 10; i++) parts.push({ x: c.x + rnd(-50, 50) * c.s, y: c.y + 20 * c.s, vx: 0, vy: rnd(150, 260) * S, g: 500 * S, life: 0, max: rnd(.6, 1.1), c: '#4ab8ff', size: 4 * S, shape: 'drop', rot: 0, vr: 0 });
}
function skyTap(x, y) {
  if (sunHit(x, y)) { tapSun(); return true; }
  const c = cloudAt(x, y); if (c) { tapCloud(c); return true; }
  return false;
}
window.skyTap = skyTap;
// The map: a level stop, the avatar or an open shelf always win; the sky only takes taps nothing else wants.
const mapTapSky = mapTap;
const onStop = (x, y) => mapStones().some(p => Math.hypot(x - p.x, y - p.y) < Math.max(36, 50 * S));
mapTap = function (x, y) {
  if ((typeof shelfBar === 'undefined' || shelfBar.hidden) && !(typeof avatarHit === 'function' && avatarHit(x, y)) && !onStop(x, y) && skyTap(x, y)) return;
  mapTapSky(x, y);
};
// Levels: decorTap runs when a tap hits no snake and no toy.
const decorTapSky = decorTap;
decorTap = function (x, y) { if (MODE !== 'map' && skyTap(x, y)) return true; return decorTapSky(x, y); };

/* ---- drawing our sparkles, on top of everything (they live in the sky) ---- */
const drawSky = draw;
draw = function () {
  skyLook.clouds = false; // the sky's draw code turns this on when clouds are showing
  drawSky();
  const dt = clamp(time - lastT, 0, .05); lastT = time;
  if (sunFx.t < 9) { sunFx.t += dt; sunFx.spin += dt * 7 * Math.exp(-2 * sunFx.t); }
  if (!sky.length) return;
  for (let i = sky.length - 1; i >= 0; i--) {
    const p = sky[i]; p.life += dt; if (p.life > p.max) { sky.splice(i, 1); continue; }
    if (p.ring) {
      const k = p.life / p.max, r = (48 + 70 * Math.sqrt(k)) * S, g = cx.createRadialGradient(p.x, p.y, r * .55, p.x, p.y, r);
      g.addColorStop(0, 'rgba(255,230,128,0)'); g.addColorStop(.7, `rgba(255,230,128,${.45 * (1 - k)})`); g.addColorStop(1, 'rgba(255,230,128,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, r, 0, TAU); cx.fill(); continue;
    }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.2; p.vy *= 1 - dt * 1.2; p.rot += p.vr * dt;
    const k = 1 - p.life / p.max;
    cx.save(); cx.globalAlpha = Math.min(1, k * 1.8); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c;
    if (p.shape === 'star') { starPath(0, 0, p.size * (.6 + .4 * k)); cx.fill(); }
    else { cx.globalAlpha *= .8; circle(0, 0, p.size * (1.4 - .6 * k), p.c); }
    cx.restore();
  }
  cx.globalAlpha = 1;
};
})();
