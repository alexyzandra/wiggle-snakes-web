/* Lip-sync: the speaking snake's mouth follows its voice.
   Recorded lines: mouth-<lang>.js (next to index.html, so the APK build copies it with the other scripts) holds one small track per clip (tools/lipsync/analyze.js), read at the clip's own
   currentTime, so the mouth stays on the words even when the clip starts late or the phone is slow. No Web Audio needed,
   so it works the same on Android 5/6 WebViews.
   Lines with no track (new recordings, the phone's own voice): a track is made from the words themselves
   (vowels open the mouth, o/u round it, i/e widen it, m/b/p close it), timed to the clip or to a guess of the speech length.
   Each frame: Mouth.tick(s, dt) leaves s.talk (0..1 open) and s.talkRound / s.talkWide / s.talkHiss (0..1 each) on the snake.
   Off with ?lipsync=off (the old flapping) for comparisons. */
const Mouth = (function () {
  const FPS = 25, A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const off = new URLSearchParams(location.search).get('lipsync') === 'off';
  let track = null, frameAt = -1, cur = { o: 0, r: 0, w: 0, z: 0 };
  // Load only the current language's tracks (wordless laughs are in every file).
  (function load() {
    const el = document.createElement('script');
    el.src = 'mouth-' + (typeof LANG === 'string' ? LANG : 'en') + '.js';
    el.setAttribute('data-optional', '1'); // index.html's error box ignores it: no file just means every line uses the words instead
    el.onerror = function (e) { if (e && e.stopPropagation) e.stopPropagation(); };
    document.head.appendChild(el);
  })();
  function decode(str) { const out = []; for (let i = 0; i < str.length; i++) { const v = A.indexOf(str[i]); out.push({ o: (v >> 2) / 15, sh: v & 3 }); } return out; }

  // ---- a track from the words, for lines with no recording data ----
  const ROUND = 'oóòôöõuúùûüøœ', WIDE = 'iíìîïyeéèêëæ', OPEN = 'aáàâäãå', CLOSE = 'mbp', HISS = 'sfzšçx';
  function textFrames(text, secs) {
    const units = []; // {k:'v'|'c'|'gap', sh, o, w}
    const words = String(text || '').toLowerCase().split(/\s+/);
    for (const word of words) {
      if (!word) continue;
      for (let i = 0; i < word.length; i++) {
        const ch = word[i], code = ch.charCodeAt(0);
        if (code >= 0x3400 && code <= 0x9fff) { units.push({ o: .7, sh: 0, w: 1 }); units.push({ o: .1, sh: 0, w: .35 }); continue; } // one Chinese character = one syllable
        if (ROUND.indexOf(ch) >= 0) units.push({ o: .62, sh: 1, w: 1 });
        else if (WIDE.indexOf(ch) >= 0) units.push({ o: .55, sh: 2, w: .9 });
        else if (OPEN.indexOf(ch) >= 0) units.push({ o: .9, sh: 0, w: 1 });
        else if (CLOSE.indexOf(ch) >= 0) units.push({ o: 0, sh: 0, w: .45 });
        else if (HISS.indexOf(ch) >= 0) units.push({ o: .18, sh: 3, w: .45 });
        else if (/[.,!?;:…。，！？]/.test(ch)) units.push({ o: 0, sh: 0, w: 1.6 });
        else if (/[a-zß-ÿ]/.test(ch)) units.push({ o: .22, sh: 0, w: .35 });
        if (i > 0 && units.length > 1) { const a = units[units.length - 2], b = units[units.length - 1]; if (a.o > .5 && b.o > .5) { a.w *= .6; b.w *= .6; } } // vowel pairs glide
      }
      units.push({ o: .05, sh: 0, w: .5 }); // the small gap between words
    }
    const total = units.reduce(function (t, u) { return t + u.w; }, 0) || 1;
    if (!secs) secs = total * .085 / .88; // about the phone voice's pace at rate .88
    const n = Math.max(1, Math.round(secs * FPS)), out = [];
    let u = 0, acc = 0;
    for (let f = 0; f < n; f++) {
      const at = (f + .5) / n * total;
      while (u < units.length - 1 && acc + units[u].w < at) { acc += units[u].w; u++; }
      const it = units[u] || { o: 0, sh: 0 }, k = Math.sin(Math.PI * Math.min(1, (at - acc) / (it.w || 1))); // rise and fall inside each sound
      out.push({ o: it.o * (.55 + .45 * k), sh: it.sh });
    }
    return out;
  }

  // who: a snake, a voice name ('pip'), a function returning a snake, or nothing (the child's snake)
  function begin(t) { track = t; frameAt = -1; }
  function clip(audio, src, text, who) {
    if (off) return;
    const key = String(src).replace(/^voices\//, '').replace(/\.(wav|ogg)$/, '');
    const data = window.MOUTH_DATA && window.MOUTH_DATA[key];
    begin({ audio: audio, frames: data ? decode(data) : null, text: text, who: who, start: performance.now() });
  }
  function speak(text, who, webUtterance) {
    if (off) return;
    const frames = textFrames(text);
    begin({ frames: frames, who: who, start: performance.now(), web: !!webUtterance, until: performance.now() + frames.length / FPS * 1000 + 400 });
  }
  function stop() { track = null; }
  function speakingSnake(who) {
    if (typeof who === 'function') { try { return who(); } catch (e) { return null; } }
    if (who && typeof who === 'object') return who;
    if (typeof intro !== 'undefined' && intro.on) {
      if (intro.phase === 'pick' && intro.picks && typeof MEET_NAMES !== 'undefined') return intro.picks[Math.max(0, MEET_NAMES.indexOf(who || 'pip'))];
      return intro.snake;
    }
    if (typeof preview !== 'undefined' && preview && ((typeof MK !== 'undefined' && MK.open) || (typeof studioOpen !== 'undefined' && studioOpen))) return preview;
    const list = typeof snakes !== 'undefined' ? snakes : [];
    if (who && typeof VOICE_BY_COLOR !== 'undefined' && who !== snakeVoice()) {
      for (const s of list) if (s.pal && VOICE_BY_COLOR[s.pal.a] === who) return s;
    }
    return list[0] || null;
  }
  // The mouth for this moment, shared by every snake drawn this frame.
  function now() {
    if (frameAt === time) return cur;
    frameAt = time;
    cur = { o: 0, r: 0, w: 0, z: 0, who: null };
    const t = track; if (!t) return cur;
    let secs, frames = t.frames;
    if (t.audio) {
      if (t.audio.ended || (t.audio.paused && t.audio.currentTime > 0)) { track = null; return cur; }
      if (!(t.audio.currentTime > 0)) return cur; // not playing yet: keep the mouth shut until the sound starts
      secs = t.audio.currentTime + .04; // the mouth leads the sound a little, as real mouths do
      if (!frames) { const d = t.audio.duration; if (!(d > 0 && isFinite(d))) return cur; frames = t.frames = textFrames(t.text, d - .25); }
    } else {
      const ms = performance.now() - t.start;
      if (t.web && window.speechSynthesis && ms > 600 && !speechSynthesis.speaking) { track = null; return cur; }
      if (performance.now() > t.until) { track = null; return cur; }
      secs = ms / 1000 - .15; // the phone voice takes a moment to start
      if (secs < 0) return cur;
    }
    const x = secs * FPS, i = Math.floor(x), a = frames[i], b = frames[i + 1];
    if (!a) { if (i >= frames.length) { if (!t.audio) track = null; } return cur; }
    const k = x - i, o = a.o + ((b ? b.o : 0) - a.o) * k;
    cur = { o: o, r: a.sh === 1 ? 1 : 0, w: a.sh === 2 ? 1 : 0, z: a.sh === 3 ? 1 : 0, who: speakingSnake(t.who) };
    return cur;
  }
  // Ease toward the target so the mouth moves like soft clay, not a switch: opens fast, closes a bit slower.
  function tick(s, dt) {
    if (!s) return;
    const m = now(), mine = m.who === s;
    const to = mine ? m.o : 0, rate = to > (s.talk || 0) ? 26 : 15, k = Math.min(1, dt * rate);
    s.talk = (s.talk || 0) + (to - (s.talk || 0)) * k;
    const ks = Math.min(1, dt * 12);
    s.talkRound = (s.talkRound || 0) + ((mine ? m.r : 0) - (s.talkRound || 0)) * ks;
    s.talkWide = (s.talkWide || 0) + ((mine ? m.w : 0) - (s.talkWide || 0)) * ks;
    s.talkHiss = (s.talkHiss || 0) + ((mine ? m.z : 0) - (s.talkHiss || 0)) * ks;
    if (s.talk < .01) s.talk = 0;
  }
  function active() { return !!track; }
  return { clip: clip, speak: speak, stop: stop, tick: tick, active: active, off: off, textFrames: textFrames };
})();
