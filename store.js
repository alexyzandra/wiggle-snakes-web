/* ---- Store: free to try, ads from day 1 (owner, 2026-12-16; was after 30 days), one $3.99 unlock ----
   Free forever: every Garden level and free play (all three worlds). Paid: levels whose world is 'ocean' or 'night'
   (the level sets LEVEL.world; a level without it counts as Garden).
   After ADS_AFTER_DAYS days from the first launch, a full-screen ad can show at a natural break
   (leaving a finished level), never during play, and at most once every AD_GAP_MIN minutes.
   One purchase ("full_unlock") opens every level, including ones added later, and turns ads off for good.
   Everything a child could tap to reach the purchase goes through a grown-up gate first.

   On the phone, MainActivity provides window.WiggleStore (Play Billing + AdMob) and calls storeEvent(...)
   and adDone(). In a desktop browser there is no WiggleStore, so purchases and ads are simulated.
   Test links: #store-reset forgets the purchase and the first-launch date; #ads-now acts as if 31 days have passed.
   Keys start with "wiggleStore." so Settings → Start over (which clears "wiggleSnakes.*") keeps the purchase.
   Loaded last, after thinking.js; it wraps a few game functions without editing them. */
const STORE = { product: 'full_unlock', price: '$3.99', PAID_WORLDS: ['ocean', 'night'], ADS_AFTER_DAYS: 0, AD_GAP_MIN: 4,
  // Owner, 2026-12-17: no ad right after the first level. The first ad can show only once FREE_WINS levels have
  // been finished on this device (so at the earliest when leaving the 4th), and never in the first WARMUP_MIN
  // minutes after the app opens.
  FREE_WINS: 3, WARMUP_MIN: 10 };
const storeOpenedAt = Date.now();
const storeNative = typeof window.WiggleStore !== 'undefined';
// The Amazon Appstore build (android/amazon, AmazonActivity) has a WiggleStore too, but with Amazon's purchases and
// no ads: it answers hasAds() false and storeName() 'Amazon Appstore'. The Play build has neither method.
const storeAds = !(storeNative && typeof WiggleStore.hasAds === 'function' && !WiggleStore.hasAds());
const STORE_NAME = (storeNative && typeof WiggleStore.storeName === 'function' && WiggleStore.storeName()) || 'Google Play';
const storeT = (k, v) => t(k, v).split('Google Play').join(STORE_NAME); // store text that names Google Play
// The sideload APK (build-app.sh, for Android 5; Play needs Android 7) has the app's GameVoice but no WiggleStore:
// no purchases and no ads. The free levels play as usual, and a paid level shows a note that it needs Android 7
// or later. This holds on any Android version, so a shared APK can never unlock anything. Only a desktop
// browser simulates purchases. Try the Android 5 note in a browser with #android5.
const storeLegacy = !storeNative && (location.hash === '#android5' || typeof window.GameVoice !== 'undefined');
const storeKey = k => 'wiggleStore.' + k;
const storeGet = k => { try { return localStorage.getItem(storeKey(k)); } catch (e) { return null; } };
const storeSet = (k, v) => { try { v == null ? localStorage.removeItem(storeKey(k)) : localStorage.setItem(storeKey(k), v); } catch (e) {} };

if (location.hash === '#store-reset') { storeSet('owned', null); storeSet('code', null); storeSet('first', null); storeSet('lastAd', null); storeSet('wins', null); }
if (!storeGet('first')) storeSet('first', String(Date.now()));
const adsNowTest = location.hash === '#ads-now'; // also skips the free wins and the warm-up, to try the timing
if (adsNowTest) storeSet('first', String(Date.now() - 31 * 864e5));

// Play reviewer code: unlocks everything and turns ads off on this device, without a purchase.
// Only its SHA-256 (of "wiggle:" + code) is here; the code itself is in Play Console → App access.
const REVIEW_HASH = '5001f04645a7cecf25886536d51c0a2fed8c93b6f03e2b5cc60525380915793e';
const codeUnlocked = () => storeGet('code') === '1';
let storeOwned = !storeLegacy && (storeGet('owned') === '1' || codeUnlocked()), storeBusy = false;
const firstDay = +storeGet('first');
const daysPlayed = () => Math.floor((Date.now() - firstDay) / 864e5);
const adsStarted = () => daysPlayed() >= STORE.ADS_AFTER_DAYS;
const stopLocked = i => !storeOwned && !!LEVELS[i] && STORE.PAID_WORLDS.includes(LEVELS[i].world);

/* ---------- native bridge ---------- */
// MainActivity calls this with {owned, price, state, message}. state: ready | pending | cancelled | error.
window.storeEvent = function (e) {
  if (typeof e === 'string') try { e = JSON.parse(e); } catch (er) { return; }
  if (e.price) STORE.price = e.price;
  if (typeof e.owned === 'boolean') { storeSet('owned', e.owned ? '1' : null); storeOwned = e.owned || codeUnlocked(); }
  storeBusy = false;
  if (e.state === 'pending') storeNote('Payment pending. The levels open as soon as it goes through.');
  else if (e.state === 'error') storeNote(e.message || 'The store is not available right now. Please try again later.');
  else if (e.state === 'cancelled') storeNote('');
  renderSheet();
  if (storeOwned && !storeUI.hidden && e.justBought) setTimeout(closeStore, 1400);
};
let adThen = null;
window.adDone = function () { const f = adThen; adThen = null; if (f) f(); };
if (storeNative) { try { WiggleStore.refresh(); if (storeAds && adsStarted() && !storeOwned) WiggleStore.prepareAd(); } catch (e) {} }

/* ---------- ads at natural breaks ---------- */
const adWarm = () => adsNowTest || ((+storeGet('wins') || 0) > STORE.FREE_WINS && Date.now() - storeOpenedAt > STORE.WARMUP_MIN * 6e4);
const adDue = () => storeAds && !storeLegacy && !storeOwned && adsStarted() && adWarm() && Date.now() - (+storeGet('lastAd') || 0) > STORE.AD_GAP_MIN * 6e4;
function showAdThen(next) {
  storeSet('wins', String((+storeGet('wins') || 0) + 1)); // called only when leaving a finished level
  if (!adDue()) return next();
  storeSet('lastAd', String(Date.now()));
  adThen = next;
  if (storeNative) { try { if (WiggleStore.showAd()) return; } catch (e) {} adThen = null; return next(); }
  fakeAd(); // browser stand-in so the timing can be tried on a computer
}
function fakeAd() {
  const d = document.createElement('div');
  d.id = 'fakeAd';
  d.innerHTML = `<div><b>${t('testAd')}</b><p>${t('testAdText')}</p><button disabled>✖ 3</button></div>`;
  document.body.appendChild(d);
  const b = d.querySelector('button'); let n = 3;
  const t = setInterval(() => { n--; if (n > 0) b.textContent = '✖ ' + n; else { clearInterval(t); b.disabled = false; b.textContent = '✖'; } }, 1000);
  b.addEventListener('click', () => { d.remove(); window.adDone(); });
}

/* ---------- grown-up gate + unlock sheet ---------- */
const NUM = t('nums').split(',');
const storeUI = document.createElement('div');
storeUI.id = 'store'; storeUI.hidden = true;
storeUI.setAttribute('role', 'dialog'); storeUI.setAttribute('aria-modal', 'true');
storeUI.innerHTML = `<style>
#store{position:fixed;top:0;right:0;bottom:0;left:0;z-index:20;background:var(--ws-scrim-a44);display:grid;place-items:center;overflow:auto;touch-action:pan-y}
#store[hidden],#store [hidden]{display:none!important}
#store section{box-sizing:border-box;width:90vw;max-width:360px;font-family:inherit;font-size:var(--type-body);font-weight:var(--type-w-regular);line-height:var(--type-lh-ui);text-align:center;color:var(--ws-pond-ink);border-radius:30px 26px 32px 24px;padding:18px 20px;
 background:radial-gradient(circle at 18% 10%,var(--ws-wash-gold-a66),transparent 42%),radial-gradient(circle at 88% 92%,var(--ws-wash-mint-a69),transparent 46%),var(--ws-cream);box-shadow:0 8px 25px var(--ws-shadow-green-a22),inset 0 0 0 3px var(--ws-white-a69)}
#store h2{font-family:inherit;font-size:var(--type-heading);font-weight:var(--type-w-heavy);line-height:var(--type-lh-tight);margin:2px 0 8px}
#store p{margin:0 0 10px}
#store .q{font-family:inherit;font-size:var(--type-heading);font-weight:var(--type-w-bold);line-height:var(--type-lh-ui);margin:4px 0 8px}
#store .ans{font-family:inherit;font-size:var(--type-title);font-weight:var(--type-w-heavy);line-height:var(--type-lh-tight);letter-spacing:6px;min-height:40px;border-bottom:3px solid var(--ws-pond-ink-a20);margin:0 auto 10px;width:120px}
#store .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}
#store .pad button{font-family:inherit;font-size:var(--type-title);font-weight:var(--type-w-bold);line-height:var(--type-lh-tight);border:none;border-radius:18px;padding:10px 0;background:var(--ws-white-a75-alt);color:var(--ws-pond-ink);box-shadow:0 3px 0 var(--ws-shade-a13);cursor:pointer}
#store ul{text-align:left;margin:0 0 12px;padding-left:22px}
#store li{margin:3px 0}
#store .buy{width:100%;font-family:inherit;font-size:var(--type-body);font-weight:var(--type-w-heavy);line-height:var(--type-lh-ui);border:none;padding:14px;border-radius:24px 22px 25px 21px;background:var(--ws-leaf-light);color:var(--ws-white);cursor:pointer;margin-bottom:8px}
#store .buy:disabled{opacity:.55}
#store .lite{width:100%;font-family:inherit;font-size:var(--type-body);font-weight:var(--type-w-bold);line-height:var(--type-lh-ui);border:none;padding:11px;border-radius:22px 25px 21px 24px;background:var(--ws-mint);color:var(--ws-pond-ink-2);cursor:pointer;margin-bottom:8px}
#store .note{font-size:var(--type-sub);line-height:var(--type-lh-ui);color:var(--ws-bark-2);min-height:0}
#store .small{font-size:var(--type-sub);line-height:var(--type-lh-ui);color:var(--ws-moss-grey)}
#store .small a{color:var(--ws-leaf-mid)}
#fakeAd{position:fixed;top:0;right:0;bottom:0;left:0;z-index:30;background:var(--ws-charcoal);display:grid;place-items:center;font:16px system-ui;color:var(--ws-white);text-align:center}
#fakeAd button{position:absolute;top:16px;right:16px;font:700 18px system-ui;border:none;border-radius:20px;padding:8px 14px}
</style>
<section>
 <div class="gate">
  <h2>${t('askGrownUp')}</h2>
  <p class="small">${t('grownUpsType')}</p>
  <div class="q" id="gateQ"></div>
  <div class="ans" id="gateA"></div>
  <div class="pad" id="gatePad"></div>
  <button class="lite" data-act="close">${t('backToGame')}</button>
 </div>
 <div class="offer" hidden>
  <h2 id="offerTitle">${t('unlockGarden')}</h2>
  <ul id="offerList"></ul>
  <p class="note" id="storeNote" hidden></p>
  <button class="buy" id="buyBtn"></button>
  <button class="lite" id="restoreBtn">${t('restore')}</button>
  <button class="lite" data-act="close">${t('notNow')}</button>
  <p class="small">${storeT('purchasesBy')} <a href="#" id="codeLink">${t('haveCode')}</a></p>
 </div>
 <div class="legacy" hidden>
  <h2>${t('legacyTitle')}</h2>
  <p>${t('legacyText')}</p>
  <button class="lite" data-act="close">${t('backToGame')}</button>
 </div>
 <div class="code" hidden>
  <h2>${t('enterCode')}</h2>
  <div class="ans" id="codeA" style="width:220px;letter-spacing:4px"></div>
  <div class="pad" id="codePad"></div>
  <p class="note" id="codeNote" hidden></p>
  <button class="lite" id="codeBack">${t('back')}</button>
 </div>
</section>`;
document.body.appendChild(storeUI);
const $s = sel => storeUI.querySelector(sel);
let gate = { a: 0, typed: '', tries: 0 }, gateThen = null;

function newGate() {
  const x = 3 + Math.floor(Math.random() * 7), y = 3 + Math.floor(Math.random() * 7);
  gate = { a: x * y, typed: '', tries: gate.tries };
  $s('#gateQ').textContent = t('gateQ', { a: NUM[x], b: NUM[y] });
  $s('#gateA').textContent = '';
}
$s('#gatePad').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map(k => `<button data-k="${k}">${k}</button>`).join('');
$s('#gatePad').addEventListener('click', e => {
  const k = e.target.dataset && e.target.dataset.k; if (k == null) return;
  e.stopPropagation();
  if (k === '⌫') gate.typed = gate.typed.slice(0, -1);
  else if (k === '✓') {
    if (+gate.typed === gate.a && gate.typed) { gate.tries = 0; const f = gateThen; gateThen = null; f(); return; }
    gate.tries++; if (gate.tries >= 3) { gate.tries = 0; closeStore(); return; }
    newGate(); return;
  } else if (gate.typed.length < 2) gate.typed += k;
  $s('#gateA').textContent = gate.typed;
});
function storeNote(t) { const n = $s('#storeNote'); n.textContent = t; n.hidden = !t; }
function renderSheet() {
  const left = Math.max(0, STORE.ADS_AFTER_DAYS - daysPlayed());
  $s('#offerTitle').textContent = storeOwned ? t('allUnlocked') : t('unlockGarden');
  $s('#offerList').innerHTML = storeOwned
    ? `<li>${t('owned1')}</li>${storeAds ? `<li>${t('owned2')}</li>` : ''}<li>${t('owned3')}</li>`
    : `<li>${t('offer1')}</li>`
      + `<li>${t('offer2')}</li>`
      + (storeAds ? `<li>${t('offer3')} ${left > 1 ? t('adsInDays', { n: left }) : left === 1 ? t('adsInDay') : t('adsNow')}</li>` : '')
      + `<li>${t('offer4')}</li>`;
  const b = $s('#buyBtn');
  b.hidden = storeOwned; b.disabled = storeBusy; b.textContent = storeBusy ? t('oneMoment') : t('unlockFor', { price: STORE.price });
  $s('#restoreBtn').hidden = storeOwned;
}
// Grown-up check before anything that spends money or leaves the game. then() runs once it is passed.
function askGrownUp(then) {
  if (typeof stopVoice === 'function') stopVoice();
  gateThen = then; storeUI.hidden = false; storeNote('');
  $s('.gate').hidden = false; $s('.offer').hidden = true; $s('.code').hidden = true; $s('.legacy').hidden = true; newGate();
}
function openStore() {
  if (storeLegacy) { // nothing to buy here: just say why the level is closed
    if (typeof stopVoice === 'function') stopVoice();
    storeUI.hidden = false; ['gate', 'offer', 'code'].forEach(n => $s('.' + n).hidden = true); $s('.legacy').hidden = false; return;
  }
  $s('.legacy').hidden = true;
  askGrownUp(() => { $s('.gate').hidden = true; $s('.offer').hidden = false; renderSheet(); });
  if (storeNative) { try { WiggleStore.refresh(); } catch (e) {} }
}
function closeStore() { storeUI.hidden = true; }
storeUI.addEventListener('click', e => {
  e.stopPropagation();
  if (e.target === storeUI || (e.target.dataset && e.target.dataset.act === 'close')) closeStore();
});
['pointerdown', 'pointermove', 'pointerup'].forEach(t => storeUI.addEventListener(t, e => e.stopPropagation()));
$s('#buyBtn').addEventListener('click', () => {
  storeNote('');
  if (storeNative) { storeBusy = true; renderSheet(); try { WiggleStore.buy(); } catch (e) { storeBusy = false; storeNote(t('storeDown')); renderSheet(); } return; }
  window.storeEvent({ owned: true, state: 'ready', justBought: true }); // browser: simulated purchase
  storeNote(t('simulated'));
});
$s('#restoreBtn').addEventListener('click', () => {
  if (storeNative) { storeNote(storeT('checking')); try { WiggleStore.refresh(); } catch (e) {} return; }
  storeNote(storeOwned ? '' : t('noPurchase'));
});

/* ---------- reviewer code (after the grown-up check, from the offer sheet) ---------- */
let codeTyped = '';
$s('#codePad').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map(k => `<button data-k="${k}">${k}</button>`).join('');
const showPane = name => ['gate', 'offer', 'code'].forEach(n => $s('.' + n).hidden = n !== name);
$s('#codeLink').addEventListener('click', e => { e.preventDefault(); codeTyped = ''; $s('#codeA').textContent = ''; $s('#codeNote').hidden = true; showPane('code'); });
$s('#codeBack').addEventListener('click', e => { e.stopPropagation(); showPane('offer'); renderSheet(); });
async function codeHash(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('wiggle:' + t));
  return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
}
$s('#codePad').addEventListener('click', async e => {
  const k = e.target.dataset && e.target.dataset.k; if (k == null) return;
  e.stopPropagation();
  const note = $s('#codeNote'); note.hidden = true;
  if (k === '⌫') codeTyped = codeTyped.slice(0, -1);
  else if (k === '✓') {
    if (codeTyped && await codeHash(codeTyped) === REVIEW_HASH) {
      storeSet('code', '1'); storeOwned = true; showPane('offer'); renderSheet(); setTimeout(closeStore, 1400); return;
    }
    codeTyped = ''; note.textContent = t('badCode'); note.hidden = false;
  } else if (codeTyped.length < 12) codeTyped += k;
  $s('#codeA').textContent = codeTyped.replace(/./g, '•');
});

/* ---------- For grown-ups > Full game: one row (2026-12-17) ---------- */
{
  // the grown-up page may not be in the document yet (theme.js adds themeUI later), so look inside it directly
  const box = typeof themeUI !== 'undefined' && themeUI.querySelector('#gsShop');
  if (box) {
    let last = '';
    const label = () => {
      const html = storeLegacy ? gsRow({ label: t('rowLegacy'), id: 'unlockRow' })
        : storeOwned ? gsRow({ label: t('unlockedAll'), sub: storeAds ? t('unlockedAllSub') : t('unlockedAllSubNoAds'), id: 'unlockRow', right: gsChev })
        : gsRow({ label: t('unlockAll'), sub: storeAds ? t('unlockAllSub') : t('unlockAllSubNoAds'), id: 'unlockRow', right: '<span class="gsPrice">' + gsEsc(STORE.price) + '</span>' });
      if (last !== html) box.innerHTML = last = html;
    };
    label(); setInterval(label, 1000);
    box.addEventListener('click', e => { e.stopPropagation(); if (!e.target.closest('#unlockRow') || storeLegacy) return; document.getElementById('looks').hidden = true; openStore(); });
  }
}

/* ---------- voice help: buttons that open the phone's settings or Play Store ---------- */
for (const id of ['hEngine', 'hSettings', 'hInstall']) {
  const b = document.getElementById(id), f = b && b.onclick;
  if (f) b.onclick = e => askGrownUp(() => { closeStore(); f.call(b, e); });
}

/* ---------- locks on the map ---------- */
const startLevelStore = startLevel, goMapStore = goMap, drawMapStore = drawMap, mapTapStore = mapTap;
const leavingWin = () => MODE === 'level' && ls && ls.won;
startLevel = function (i) {
  if (stopLocked(i)) { goMapStore(); openStore(); return; }
  if (leavingWin()) showAdThen(() => startLevelStore(i)); else startLevelStore(i);
};
goMap = function () { if (leavingWin()) showAdThen(() => goMapStore()); else goMapStore(); };
drawMap = function () {
  drawMapStore();
  if (storeOwned) return;
  const r = Math.max(30, 40 * S);
  cx.font = `${r * .62}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  for (const p of mapStones()) if (stopLocked(p.i)) {
    circle(p.x - r * .72, p.y + r * .72, r * .42, '#fff6df');
    cx.fillText('🔒', p.x - r * .72, p.y + r * .74);
  }
};
mapTap = function (x, y) {
  for (const p of mapStones()) if (Math.hypot(x - p.x, y - p.y) < Math.max(36, 50 * S) && stopLocked(p.i) && levelOpen(p.i)) { SFX.tok(); openStore(); return; }
  mapTapStore(x, y);
};
