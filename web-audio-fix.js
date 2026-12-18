/* Web test build only (not in the Android app). Makes sound work in iPhone/iPad Safari:
   1. iOS only lets an <audio> element play with sound once a tap has started it. The game makes a new
      Audio() for every line, often after a timer, so iOS blocks them. Here a small pool of elements is
      started silently on the first tap, and new Audio() hands those out instead of fresh ones.
   2. The first tap also resumes Web Audio and asks iOS 17+ to treat the page as media playback,
      so the game's tones play even with the ring/silent switch on silent.
   4. iPhone Safari: 100vh is taller than the visible page, so the canvas was stretched (blurry) and cut off,
      and every toolbar wobble re-sized and re-painted the scene (flicker). Pin the page to the visible
      area and ignore resize events where the size didn't change.
   3. Safari can't always play the Ogg Opus voice clips (non-English), so .ogg falls back to .mp3. */
(function () {
  var NativeAudio = window.Audio;
  var SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  var probe = document.createElement('audio');
  var noOgg = !probe.canPlayType('audio/ogg; codecs="opus"');

  // 3. .ogg -> .mp3 when Ogg Opus isn't supported
  if (noOgg) {
    var d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
    if (d && d.set) Object.defineProperty(HTMLMediaElement.prototype, 'src', {
      configurable: true, enumerable: d.enumerable, get: d.get,
      set: function (v) { if (typeof v === 'string') v = v.replace(/\.ogg(\?|#|$)/, '.mp3$1'); d.set.call(this, v); }
    });
  }

  // 1. pool of tap-unlocked audio elements
  var POOL = 10, pool = [], next = 0, unlocked = false;
  function PooledAudio(src) {
    if (!unlocked) return src === undefined ? new NativeAudio() : new NativeAudio(src);
    var a = pool[next++ % POOL];
    try { a.pause(); } catch (e) {}
    a.onended = a.onerror = a.onplay = a.onpause = a.ontimeupdate = a.onloadedmetadata = a.oncanplaythrough = null;
    a.volume = 1; a.loop = false; a.muted = false; a.playbackRate = 1;
    if (src !== undefined) { a.src = src; a.load(); } else a.removeAttribute('src');
    return a;
  }
  PooledAudio.prototype = NativeAudio.prototype;
  window.Audio = PooledAudio;

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    // 2. silent switch + Web Audio
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try { if (typeof ac === 'function') { var c = ac(); if (c) { var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } } } catch (e) {}
    for (var i = 0; i < POOL; i++) {
      var a = new NativeAudio(SILENT);
      a.playsInline = true; a.setAttribute('playsinline', '');
      var p = a.play(); if (p && p.catch) p.catch(function () {});
      pool.push(a);
    }
    ['touchend', 'click', 'keydown'].forEach(function (t) { removeEventListener(t, unlock, true); });
  }
  ['touchend', 'click', 'keydown'].forEach(function (t) { addEventListener(t, unlock, true); });

  // 4. layout: fit the visible area exactly, skip no-change resizes
  var st = document.createElement('style');
  st.textContent = 'html,body{position:fixed;top:0;left:0;right:0;bottom:0;overscroll-behavior:none}canvas#c{width:100%!important;height:100%!important}';
  (document.head || document.documentElement).appendChild(st);
  var lastW = innerWidth, lastH = innerHeight;
  addEventListener('resize', function (e) {
    if (innerWidth === lastW && innerHeight === lastH) { e.stopImmediatePropagation(); return; }
    lastW = innerWidth; lastH = innerHeight;
  }, true);
})();
