/* Languages.
   English is written where it always was: spoken lines in dialogue.js and the Object.assign(snakeDialogue, …) blocks,
   grown-up text in UI_EN below. Each lang-xx.js sets LANG_TEXT.xx = { lines: {…}, ui: {…} } as plain JSON, which
   voice/render_languages.py also reads to record that language's clips (voices/<snake>/<xx>/<line>.ogg).
   The game follows the device language unless a grown-up picks one in ⚙ (saved as wiggleSnakes.lang).
   A missing translation falls back to English; a missing clip falls back to the device voice in that language.
   Loaded before every other game script. Changing the language saves it and reloads, like the Game look. */
const LANGS = { en: 'English', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', zh: '中文' };
const LANG_TEXT = {};
const langKey = 'wiggleSnakes.lang';
const UI_EN = {
  // buttons in index.html (screen-reader names)
  map: 'Map', garden: 'Garden', ocean: 'Ocean', night: 'Night', addSnake: 'Add a snake', rock: 'Rock', log: 'Log', hole: 'Hole',
  egg: 'Egg', food: 'Food', makeSnake: 'Make a snake', tidy: 'Tidy up', sandbox: 'Sandbox: play with everything',
  sfx: 'Sound effects', playAgain: 'Play again', next: 'Next', close: 'Close', surprise: 'Surprise me', done: 'Done',
  // ⚙ panel (theme.js)
  settings: 'Settings', gameLook: 'Game look', watercolor: 'Watercolor', original: 'Original', language: 'Language',
  langAuto: 'Phone', startOver: '↺ Start over', holdStartOver: 'Hold to start over',
  startOverAsk: 'Start over from the beginning? Every snake, level and prize is cleared.',
  // voice button and voice help (voice.js)
  muteSnake: 'Mute the snake', letTalk: 'Let the snake talk', hearAgain: 'Hear instructions again',
  voiceName: 'an <b>English</b> voice',
  helpTitle: 'Let’s turn on my voice!', helpWhy: 'Your device doesn’t have a voice for this language turned on yet. A grown-up can fix it in a minute:',
  mutedTitle: 'I’m talking, but very quietly!', mutedWhy: 'The sound is turned all the way down.',
  mutedStep1: 'Tap <b>Turn the sound up</b>, or press the volume-up button on the side.', mutedStep2: 'Tap <b>Try again</b> to hear me.',
  engineTitle: 'I need a voice to talk!', engineWhy: 'This phone doesn’t have a text-to-speech app yet. It’s free:',
  engineStep1: 'Tap <b>Get a voice</b>. It opens <b>Speech Services by Google</b> in the Play Store.', engineStep2: 'Install it, then come back here.',
  stepRetry: 'Tap <b>Try again</b>.', stepBack: 'Come back here and tap <b>Try again</b>.',
  appStep1: 'Tap <b>Open voice settings</b> and pick <b>Speech Services by Google</b> as the preferred engine.',
  appStep2: 'Tap <b>Download a voice</b> (or the gear ⚙ → Install voice data) and download {voice}.',
  appStep3: 'Come back here. I’ll check again by myself, or tap <b>Try again</b>.',
  android1: 'Open <b>Settings</b> and search for <b>Text-to-speech</b>. (Pixel: Accessibility → Text-to-speech output. Samsung: General management → Text-to-speech.)',
  android2: 'Pick <b>Speech Services by Google</b> as the preferred engine.',
  android3: 'Tap the gear ⚙ next to it → <b>Install voice data</b>, and download {voice}.',
  ios1: 'Open <b>Settings</b> → <b>Accessibility</b> → <b>Spoken Content</b> → <b>Voices</b>.', ios2: 'Pick {voice} and let it download.',
  ios3: 'Turn the side Ring/Silent switch to ring and turn the volume up.',
  mac1: 'Open <b>System Settings</b> → <b>Accessibility</b> → <b>Spoken Content</b>.', mac2: 'Next to <b>System voice</b>, choose <b>Manage Voices</b> and download {voice}.',
  win1: 'Open <b>Settings</b> → <b>Time &amp; language</b> → <b>Speech</b>.', win2: 'Under <b>Manage voices</b>, choose <b>Add voices</b> and add {voice}.',
  win3: 'Restart your browser, then tap <b>Try again</b>.',
  cros1: 'Open <b>Settings</b> → <b>Accessibility</b> → <b>Text-to-speech</b>.', cros2: 'Open the voice settings and install {voice}.',
  other1: 'Open your device’s <b>Settings</b> and search for <b>text-to-speech</b> or <b>speech</b>.', other2: 'Add or download {voice}.',
  hEngine: 'Get a voice', hSettings: 'Open voice settings', hInstall: 'Download a voice', hLouder: 'Turn the sound up',
  hLocal: 'Use Snake voice', hRetry: 'Try again', hQuiet: 'Play without voice',
  talkFixed: 'Yay! Now I can talk! Tap a stop on the path to play with me.', talkHi: 'Hi, friend! Tap a stop on the path to play with me.',
  // grown-up gate and unlock sheet (store.js)
  testAd: 'Test ad', testAdText: 'On the phone, a kids-safe ad from AdMob shows here.',
  askGrownUp: 'Ask a grown-up 🙂', grownUpsType: 'Grown-ups: type the answer to continue.', backToGame: 'Back to the game',
  gateQ: 'What is {a} times {b}?', nums: 'zero,one,two,three,four,five,six,seven,eight,nine',
  unlockGarden: 'Unlock the whole garden', allUnlocked: 'Everything is unlocked ⭐',
  owned1: 'Every level, Ocean and Night included, and new ones as they come.', owned2: 'No ads, ever.', owned3: 'Thank you for supporting a small studio!',
  offer1: 'The whole Garden and free play are free to keep.', offer2: 'Unlock the Ocean and Night levels, and new ones as they come.',
  offer3: 'No ads, ever.', adsInDays: '(Ads start in {n} days without it.)', adsInDay: '(Ads start in 1 day without it.)',
  adsNow: '(Without it, an ad can show between levels.)', offer4: 'One payment. No subscription.',
  restore: 'Restore purchase', notNow: 'Not now', purchasesBy: 'Purchases are made by a grown-up through Google Play.',
  haveCode: 'Have a code?', enterCode: 'Enter your code', back: 'Back', oneMoment: 'One moment…', unlockFor: 'Unlock everything – {price}',
  storeDown: 'The store is not available right now.', simulated: 'Simulated purchase (browser test). On the phone this opens Google Play.',
  checking: 'Checking Google Play…', noPurchase: 'No purchase found (browser test).', badCode: 'That code didn’t work.',
  rowLegacy: "⭐ More levels need Android 7 or later", legacyTitle: "These levels need Android 7 or later",
  legacyText: "This phone runs an older Android, so it gets the free part of Wiggle Snakes, with no ads. The Ocean levels and everything added later need Android 7 or later. On a newer phone or tablet you can get them from the Play Store.",
  rowOwned: '⭐ Everything unlocked', rowBuy: '⭐ Unlock everything ({price})',
  // thinking.js: play-together card, sleepy snake, snakes in ⚙
  togetherTitle: 'Play together',
  togetherBody: '<p>Small children learn most when a grown-up plays along and talks about it. You don’t need to teach; just wonder out loud with them.</p>'
    + '<h3>Questions to ask while playing</h3><ul>'
    + '<li><b>Before they act:</b> “What do you think the snake will do?”</li>'
    + '<li><b>After an “Oops”:</b> “What happened? Why didn’t it work?”</li>'
    + '<li><b>When they’re stuck:</b> “What else could we try?”</li>'
    + '<li><b>After a win:</b> “How did you do that?” Let them show you.</li></ul>'
    + '<h3>Try it for real</h3><ul>'
    + '<li><b>Counting:</b> count snacks or toys out loud, touching each one, then ask “How many?”</li>'
    + '<li><b>Paths:</b> lay a trail of blocks or crackers for a stuffed animal to follow home.</li>'
    + '<li><b>Bounce:</b> roll a ball at a pillow or a wall and guess where it will go.</li>'
    + '<li><b>Bridges:</b> lay a blue towel “river” and build a block bridge for a toy car to cross.</li>'
    + '<li><b>Plan, then go:</b> set up a ramp, guess where the car will stop, then let it go. Move one thing and try again.</li></ul>',
  playTogether: 'Play together ideas', sleepyOn: 'Sleepy snake: on (rests after 3 levels or 15 min)', sleepyOff: 'Sleepy snake: off',
  napAria: 'The snake is napping', napAsleep: 'The snake is fast asleep.', napBreak: 'Time for a break. See you next time!',
  napHold: 'Grown-ups: hold to keep playing',
  snakes: 'Snakes', addOne: '+ Add a snake', removeSnake: 'Remove this snake', holdRemove: 'Hold to remove this snake',
  snakesNote: 'Each child can have their own snake with its own stars and prizes. Tap a snake to play as it.',
  howMany: 'How many?', pickSnake: 'Pick your snake', snakeN: 'Snake {n}', makeYourSnake: 'Make your snake',
  // For grown-ups page (theme.js, thinking.js, store.js), 2026-12-17
  grownUps: "For grown-ups",
  cancel: "Cancel",
  players: "Players",
  playerN: "Player {n}",
  addPlayer: "Add player",
  playersNote: "Each child keeps their own stars, prizes and snakes.",
  resetPlayer: "Reset {name}’s progress…",
  resetPlayerSub: "Stars and levels start again. Snakes stay.",
  removePlayer: "Remove {name}…",
  removePlayerSub: "Deletes {name} and their snakes from this device.",
  resetAsk: "Reset {name}’s progress?",
  resetAskBody: "Stars, prizes and finished levels go back to the start. {name}’s snakes and these settings stay.",
  holdReset: "Hold to reset",
  removeAsk: "Remove {name}?",
  removeAskBody: "{name}’s stars, prizes and snakes are deleted from this device. This can’t be undone.",
  holdRemovePlayer: "Hold to remove",
  screenBreaks: "Screen breaks",
  sleepy: "Sleepy snake",
  sleepySub: "Takes a nap after 3 levels or 15 minutes",
  napLength: "Nap length (minutes)",
  minutesN: "{n} minutes",
  shhN: "Shh... I'm sleeping. Come back in {n} minutes.",
  napBreak2: "Time for a screen break.",
  lookLang: "Look and language",
  cartoon: "Cartoon",
  fullGame: "Full game",
  unlockAll: "Unlock everything",
  unlockAllSub: "All levels and no ads. Pay once.",
  unlockAllSubNoAds: "All levels. Pay once.",
  unlockedAll: "Everything is unlocked",
  unlockedAllSub: "All levels and no ads. Thank you!",
  unlockedAllSubNoAds: "All levels. Thank you!",
  tipsRow: "Grown-up tips in levels"
};

function deviceLang() {
  const tags = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'en'];
  for (const tag of tags) { const c = String(tag).slice(0, 2).toLowerCase(); if (LANGS[c]) return c; }
  return 'en';
}
function chosenLang() { try { const s = localStorage.getItem(langKey); return LANGS[s] ? s : null; } catch (e) { return null; } }
// ?lang=es tries a language in the browser without saving it.
const LANG = (q => LANGS[q] ? q : chosenLang() || deviceLang())(new URLSearchParams(location.search).get('lang'));

/* t('key') or t('key', {n: 3}): grown-up text in the current language, English when a translation is missing. */
function t(key, vars) {
  const tr = LANG_TEXT[LANG] && LANG_TEXT[LANG].ui;
  let s = (tr && tr[key] != null) ? tr[key] : (UI_EN[key] != null ? UI_EN[key] : key);
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => vars[k] != null ? vars[k] : m);
  return s;
}
// code: a language, or null to follow the device again. Reloads so every label is built fresh.
function setLanguage(code) {
  try { if (code && LANGS[code]) localStorage.setItem(langKey, code); else localStorage.removeItem(langKey); } catch (e) {}
  const url = new URL(location.href); url.searchParams.delete('lang');
  location.replace(url.toString());
}

/* Once every script has added its English lines, swap the spoken text to the current language in place,
   so the intro bubbles, narrate() and the device-voice fallback all read snakeDialogue as before. */
let EN_LINES = null;
document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.lang = LANG;
  if (typeof snakeDialogue !== 'undefined') {
    EN_LINES = Object.assign({}, snakeDialogue);
    const tr = (LANG_TEXT[LANG] && LANG_TEXT[LANG].lines) || {};
    for (const k in EN_LINES) if (tr[k]) snakeDialogue[k] = tr[k];
  }
  if (window.GameVoice && GameVoice.setLanguage) { try { GameVoice.setLanguage(LANG); } catch (e) {} }
  const names = [['#homeBtn', 'map'], ['#mapBtn', 'map'], ['.btn[data-w="0"]', 'garden'], ['.btn[data-w="1"]', 'ocean'], ['.btn[data-w="2"]', 'night'],
    ['#snakeBtn', 'addSnake'], ['.btn[data-k="rock"]', 'rock'], ['.btn[data-k="log"]', 'log'], ['.btn[data-k="hole"]', 'hole'],
    ['.btn[data-k="egg"]', 'egg'], ['#foodBtn', 'food'], ['.btn[data-k="design"]', 'makeSnake'], ['.btn[data-k="sweep"]', 'tidy'],
    ['#sandboxBtn', 'sandbox'], ['#snd', 'sfx'], ['#againBtn', 'playAgain'], ['#nextBtn', 'next'],
    ['.btn[data-act="close"]', 'close'], ['.btn[data-act="dice"]', 'surprise'], ['.btn[data-act="done"]', 'done']];
  for (const [sel, key] of names) document.querySelectorAll(sel).forEach(el => el.setAttribute('aria-label', t(key)));
});

/* Canvas text uses the same type tokens as HTML (design/design-system.md > Typography):
   cx.font = typeFont('heavy', 28) → the --type-w-heavy weight and the --font-body family. Read once, then cached. */
let TYPE_CACHE = null;
function typeFont(weight, px) {
  if (!TYPE_CACHE) {
    const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
    TYPE_CACHE = { family: v('--font-body') || 'system-ui, sans-serif', regular: v('--type-w-regular') || '400', bold: v('--type-w-bold') || '700', heavy: v('--type-w-heavy') || '800' };
  }
  return (TYPE_CACHE[weight] || TYPE_CACHE.heavy) + ' ' + Math.round(px) + 'px ' + TYPE_CACHE.family;
}
