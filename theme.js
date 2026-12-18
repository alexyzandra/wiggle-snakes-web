/* Grown-up settings ("For grown-ups"), redesigned 2026-12-17 (design/settings-redesign/).
   A full-screen page with ✕ in the top right and grouped rows: Players, Playing together, Screen breaks,
   Look and language, Full game. Other scripts add their rows into the group slots (#gsPlayers, #gsTogether,
   #gsBreaks, #gsShop) with the helpers below. Layout uses margins only, no flex gap: old Android 5/6 WebViews.
   Look: watercolor (default) or the flat "Cartoon" look (stored as 'original', so saved choices still work).
   THEME and CLASSIC are set in index.html before any game script runs.
   Switching saves the choice and reloads, so every cache starts fresh in the new look. */
const themeKey = 'wiggleSnakes.theme';
const themeUI = document.createElement('div');
const gsEsc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// A settings row: label, optional grey line under it, and something on the right (a switch, a price, a chevron).
function gsRow({ label, sub, right, cls, id }) {
  return `<button class="gsRow${cls ? ' ' + cls : ''}"${id ? ` id="${id}"` : ''}><span class="gsLbl"><span class="gsMain">${label}</span>` +
    (sub ? `<span class="gsSub">${sub}</span>` : '') + `</span>${right || ''}</button>`;
}
const gsSwitch = on => `<span class="gsSw${on ? ' on' : ''}" aria-hidden="true"></span>`;
const gsChev = '<span class="gsChev" aria-hidden="true">›</span>';
themeUI.innerHTML = `<style>
#themeBtn{top:134px;background:var(--ws-butter)}
#themeBtn[hidden],#looks[hidden],#gsAsk[hidden]{display:none}
html.classic #themeBtn{background:var(--ws-white-a30)}
#looks{position:fixed;top:0;right:0;bottom:0;left:0;z-index:8;color:var(--ws-pond-ink);font-family:var(--font-body);font-size:var(--type-body);line-height:var(--type-lh-ui);
 background:radial-gradient(circle at 12% 6%,var(--ws-wash-gold-a66),transparent 38%),radial-gradient(circle at 92% 96%,var(--ws-wash-mint-a69),transparent 44%),var(--ws-cream);
 display:flex;flex-direction:column;-webkit-user-select:none;user-select:none}
#looks .gsHead{display:flex;align-items:center;padding:14px 12px 8px 20px;padding-top:calc(14px + env(safe-area-inset-top,0px));flex:none}
#looks .gsHead h2{flex:1;margin:0;font-size:var(--type-title);font-weight:var(--type-w-heavy);line-height:var(--type-lh-tight);min-width:0}
#looks .gsX{width:48px;height:48px;flex:none;border-radius:50%;border:none;background:var(--ws-white-a82);box-shadow:0 2px 0 var(--ws-shade-a13);font-size:22px;font-weight:var(--type-w-bold);line-height:1;font-family:inherit;color:var(--ws-pond-ink);cursor:pointer;padding:0}
#looks .gsBody{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:0 16px 24px}
#looks .gsCols{display:block}
#looks h3{font-size:var(--type-label);font-weight:var(--type-w-heavy);line-height:var(--type-lh-ui);text-transform:uppercase;letter-spacing:var(--type-tracking-label);color:var(--ws-leaf-deep);margin:12px 6px 5px}
html[lang=zh] #looks h3{text-transform:none;letter-spacing:0}
#looks .gsCard{background:var(--ws-white-a75);border-radius:22px;box-shadow:0 2px 0 var(--ws-shade-a07),inset 0 0 0 2px var(--ws-white-a69);overflow:hidden}
#looks .gsRow{display:flex;align-items:center;width:100%;min-height:52px;padding:8px 16px;box-sizing:border-box;border:0;border-top:1px solid var(--ws-shade-a07);background:none;text-align:left;font-size:var(--type-body);font-weight:var(--type-w-bold);line-height:var(--type-lh-ui);font-family:inherit;color:inherit;cursor:pointer}
#looks .gsCard>.gsRow:first-child,#looks .gsCard>.gsFirst{border-top:0}
#looks .gsRow:focus-visible{outline:3px solid var(--ws-leaf);outline-offset:-3px}
#looks .gsLbl{flex:1;min-width:0}
#looks .gsMain{display:block}
#looks .gsSub{display:block;font-weight:var(--type-w-regular);font-size:var(--type-sub);color:var(--ws-moss-grey);margin-top:2px}
#looks .gsChev{font-size:22px;color:var(--ws-moss-grey);margin-left:10px}
#looks .gsIc{height:30px;margin-right:10px;flex:none}
#looks .gsPrice{font-weight:var(--type-w-heavy);color:var(--ws-leaf-deep);margin-left:10px;white-space:nowrap}
#looks .gsDanger{color:var(--ws-brick)}
#looks .gsSw{flex:none;width:52px;height:32px;border-radius:16px;background:var(--ws-pebble-a35);position:relative;margin-left:12px}
#looks .gsSw:after{content:'';position:absolute;top:3px;left:3px;width:26px;height:26px;border-radius:50%;background:var(--ws-white);box-shadow:0 1px 3px var(--ws-shade-a22)}
#looks .gsSw.on{background:var(--ws-leaf)}
#looks .gsSw.on:after{left:23px}
#looks .gsSeg{display:flex;margin:10px 12px;background:var(--ws-shade-a07);border-radius:16px;padding:4px}
#looks .gsSeg button{flex:1;min-width:0;min-height:44px;border:none;border-radius:12px;background:none;font-size:var(--type-body);font-weight:var(--type-w-bold);line-height:var(--type-lh-ui);font-family:inherit;color:var(--ws-pond-ink);cursor:pointer;padding:4px 6px}
#looks .gsSeg button.on{background:var(--ws-white);box-shadow:0 2px 0 var(--ws-shade-a13)}
#looks .gsLang{cursor:default}
#looks .gsLang select{min-height:44px;max-width:58%;margin-left:12px;border:none;border-radius:12px;padding:8px 10px;background:var(--ws-white-a92);font-size:var(--type-body);font-weight:var(--type-w-bold);line-height:var(--type-lh-ui);font-family:inherit;color:var(--ws-pond-ink);cursor:pointer;box-shadow:0 2px 0 var(--ws-shade-a13)}
#looks .gsLang select:focus-visible{outline:3px solid var(--ws-leaf);outline-offset:1px}
#gsAsk{position:fixed;top:0;right:0;bottom:0;left:0;z-index:10;background:var(--ws-scrim-a44);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box}
#gsAsk section{background:var(--ws-cream);border-radius:26px;padding:22px 20px 16px;max-width:380px;width:100%;box-sizing:border-box;box-shadow:0 8px 25px var(--ws-shadow-green-a22);text-align:center;color:var(--ws-pond-ink);font-family:var(--font-body);font-size:var(--type-body);line-height:var(--type-lh-body)}
#gsAsk h2{margin:0 0 8px;font-size:var(--type-heading);font-weight:var(--type-w-heavy);line-height:var(--type-lh-tight)}
#gsAsk p{margin:0 0 14px;color:var(--ws-pond-ink-2)}
#gsAsk button{display:block;width:100%;min-height:50px;border:none;border-radius:22px;font-size:var(--type-body);font-weight:var(--type-w-heavy);line-height:var(--type-lh-ui);font-family:inherit;margin-top:8px;cursor:pointer;position:relative;overflow:hidden;touch-action:none}
#gsAsk .hold{background:var(--ws-peach);color:var(--ws-brick)}
#gsAsk .hold i{position:absolute;top:0;left:0;bottom:0;width:0;background:var(--ws-peach-deep)}
#gsAsk .hold b{position:relative}
#gsAsk .cancel{background:var(--ws-mint);color:var(--ws-pond-ink-2)}
@media (min-width:700px){
 #looks .gsHead{padding:18px 22px 6px 32px}
 #looks .gsHead h2{font-size:var(--type-title-lg)}
 #looks .gsBody{padding:0 32px 28px}
 #looks .gsCols{display:flex;align-items:flex-start;max-width:980px;margin:0 auto}
 #looks .gsCol{flex:1;min-width:0}
 #looks .gsCol+.gsCol{margin-left:24px}
}
</style>
<button class="btn snd" id="themeBtn" aria-label="${t('settings')}" hidden>⚙️</button>
<div id="looks" hidden role="dialog" aria-modal="true" aria-labelledby="looksTitle">
<div class="gsHead"><h2 id="looksTitle">${t('grownUps')}</h2><button class="gsX" id="looksClose" aria-label="${t('close')}">✕</button></div>
<div class="gsBody"><div class="gsCols">
<div class="gsCol">
<h3>${t('players')}</h3><div class="gsCard" id="gsPlayers"></div>
<h3>${t('togetherTitle')}</h3><div class="gsCard" id="gsTogether"></div>
</div>
<div class="gsCol">
<h3>${t('screenBreaks')}</h3><div class="gsCard" id="gsBreaks"></div>
<h3>${t('lookLang')}</h3><div class="gsCard" id="gsLook">
<div class="gsSeg gsFirst" role="radiogroup" aria-label="${t('gameLook')}"><button class="look" data-look="watercolor" role="radio">${t('watercolor')}</button><button class="look" data-look="original" role="radio">${t('cartoon')}</button></div>
<div class="gsRow gsLang"><label class="gsLbl" for="langSel">${t('language')}</label><select id="langSel">${
  [['', t('langAuto') + ' (' + LANGS[deviceLang()] + ')']].concat(Object.entries(LANGS)).map(([c, n]) => `<option value="${c}">${n}</option>`).join('')}</select></div>
</div>
<h3>${t('fullGame')}</h3><div class="gsCard" id="gsShop"></div>
</div>
</div></div></div>
<div id="gsAsk" hidden role="alertdialog" aria-modal="true" aria-labelledby="gsAskTitle"><section>
<h2 id="gsAskTitle"></h2><p id="gsAskBody"></p>
<button class="hold" id="gsAskHold"><i></i><b></b></button><button class="cancel" id="gsAskNo">${t('cancel')}</button>
</section></div>`;

const themeBtn = themeUI.querySelector('#themeBtn'), looks = themeUI.querySelector('#looks');
function updateThemeButton(mode) { themeBtn.hidden = mode !== 'map'; }
function openLooks() {
  looks.querySelectorAll('.look').forEach(b => { b.classList.toggle('on', b.dataset.look === THEME); b.setAttribute('aria-checked', b.dataset.look === THEME); });
  document.getElementById('langSel').value = chosenLang() || '';
  closeAsk();
  looks.querySelector('.gsBody').scrollTop = 0;
  looks.hidden = false;
}
function setTheme(look) {
  if (look === THEME) return;
  try { localStorage.setItem(themeKey, look); } catch (e) {}
  // Drop a ?theme= test override so the saved choice takes effect.
  const url = new URL(location.href); url.searchParams.delete('theme');
  location.replace(url.toString());
}
themeBtn.onclick = e => { e.stopPropagation(); openLooks(); };
/* Ask before anything that erases: a question, then press and hold 1.5 s so a quick kid tap can't wipe anything.
   askHold({ title, body, hold, done }) */
const gsAsk = themeUI.querySelector('#gsAsk'), gsHold = themeUI.querySelector('#gsAskHold'), gsFill = gsHold.querySelector('i');
let gsTimer = null, gsDone = null;
function askHold(o) {
  gsAsk.querySelector('#gsAskTitle').textContent = o.title;
  gsAsk.querySelector('#gsAskBody').textContent = o.body;
  gsHold.querySelector('b').textContent = o.hold;
  gsDone = o.done; cancelHold(); gsAsk.hidden = false;
}
function closeAsk() { cancelHold(); gsAsk.hidden = true; gsDone = null; }
function cancelHold() {
  clearTimeout(gsTimer); gsTimer = null;
  gsFill.style.transition = 'none'; gsFill.style.width = '0';
}
gsHold.addEventListener('pointerdown', e => {
  e.preventDefault();
  gsFill.style.transition = 'width 1.5s linear'; gsFill.style.width = '100%';
  gsTimer = setTimeout(() => { const f = gsDone; closeAsk(); if (f) f(); }, 1500);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(t => gsHold.addEventListener(t, cancelHold));
gsAsk.addEventListener('click', e => { e.stopPropagation(); if (e.target === gsAsk || e.target.id === 'gsAskNo') closeAsk(); });
looks.onclick = e => {
  e.stopPropagation();
  const b = e.target.closest('button');
  if (b && b.id === 'looksClose') looks.hidden = true;
  else if (b && b.dataset.look) setTheme(b.dataset.look);
};
themeUI.querySelector('#langSel').addEventListener('change', e => setLanguage(e.target.value || null));
['pointerdown', 'pointerup', 'touchstart'].forEach(t => { looks.addEventListener(t, e => e.stopPropagation()); gsAsk.addEventListener(t, e => e.stopPropagation()); });
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!gsAsk.hidden) closeAsk(); else if (!looks.hidden) looks.hidden = true; });
document.addEventListener('DOMContentLoaded', () => document.body.appendChild(themeUI));


/* The original garden: flat sky, round clouds, smiling sun, green hills and daisies. */
function drawGardenOriginal() {
  const gt = gTop();
  let g = cx.createLinearGradient(0, 0, 0, gt); g.addColorStop(0, '#6fd3ff'); g.addColorStop(1, '#dcf7ff');
  cx.fillStyle = g; cx.fillRect(0, 0, W, gt + 60 * S);
  skyLook.clouds = true;
  for (const c of decor.clouds) {
    const s = c.s * (1 + c.puff * .25); cx.fillStyle = '#fff'; cx.save(); if (window.cloudSquish) cloudSquish(c);
    [[-40, 8, 26], [-12, -10, 34], [22, -4, 30], [46, 10, 22], [0, 14, 28]].forEach(([dx, dy, r]) => { cx.beginPath(); cx.arc(c.x + dx * s, c.y + dy * s, r * s, 0, TAU); cx.fill(); });
    cx.restore();
  }
  // Keep the smiling sun clear of the portrait map path and above drifting clouds.
  const sunX = MODE === 'map' && H > W * 1.15 ? W * .22 : W * .5, sunY = Math.max(80 * S, H * .1);
  if (window.drawToonSun) { cx.save(); cx.translate(sunX, sunY); sunPose(sunX, sunY); drawToonSun(); cx.restore(); } // sky-tap.js loads last
  cx.fillStyle = '#a7e58a'; cx.beginPath(); cx.moveTo(0, H);
  for (let x = 0; x <= W + 20; x += 20) cx.lineTo(x, gt - 18 * S - Math.sin(x / W * TAU * 1.3 + 1) * 26 * S);
  cx.lineTo(W, H); cx.fill();
  g = cx.createLinearGradient(0, gt, 0, H); g.addColorStop(0, '#86d96c'); g.addColorStop(1, '#5fbf4e');
  cx.fillStyle = g; cx.beginPath(); cx.moveTo(0, H);
  for (let x = 0; x <= W + 20; x += 20) cx.lineTo(x, gt + Math.sin(x * .012) * 8 * S);
  cx.lineTo(W, H); cx.fill();
  cx.strokeStyle = '#4fa83f'; cx.lineWidth = 3 * S; cx.lineCap = 'round';
  for (const t of decor.tufts) { cx.beginPath(); for (const a of [-.5, 0, .5]) { cx.moveTo(t.x, t.y); cx.lineTo(t.x + Math.sin(a + Math.sin(time * 2 + t.x) * .1) * 12 * S, t.y - Math.cos(a) * 12 * S); } cx.stroke(); }
  for (const f of decor.flowers) {
    const s = S * (1 + f.bloom * .55 + Math.sin(time * 2 + f.k) * .03);
    cx.save(); cx.translate(f.x, f.y); cx.rotate(f.spin);
    for (let i = 0; i < 6; i++) { cx.rotate(TAU / 6); cx.beginPath(); cx.ellipse(15 * s, 0, 12 * s, 8 * s, 0, 0, TAU); cx.fillStyle = f.c; cx.fill(); }
    cx.restore();
    circle(f.x, f.y, 9 * s, '#ffe45c'); circle(f.x - 3 * s, f.y - 3 * s, 3 * s, 'rgba(255,255,255,.7)');
  }
}
