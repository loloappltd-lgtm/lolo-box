// LOLO KINGDOMS — ممالك لولو · the opening intro video (Dec 2026, the owner's own intro).
// Plays once each time the game is opened, before the start screen, while the game loads underneath.
//  • Never shown when the game opens straight into play (a visit, a raid, a siege, a live war, ?play=1, ?nointro=1).
//  • Starts straight away with sound. If the phone/browser blocks sound before any tap (a browser rule the game can't
//    override), it keeps playing and the sound comes on with the first touch anywhere (or the 🔊 button).
//  • A "skip" button appears after a moment; the intro also ends by itself if the video can't start or stalls.
(function () {
  var q; try { q = new URLSearchParams(location.search); } catch (e) { q = null; }
  if (q && ['visit', 'raid', 'siege', 'live', 'allyBattle', 'nointro'].some(function (k) { return q.has(k); })) return;
  if (q && q.get('play') === '1') return;
  var en = false; try { en = localStorage.getItem('lolo_kingdoms_lang') === 'en'; } catch (e) {}
  var T = en ? { skip: 'Skip ⏭', sound: '🔊 Sound', play: '▶' } : { skip: 'تخطي ⏭', sound: '🔊 شغّل الصوت', play: '▶' };
  var css = '#lkIntro{position:fixed;inset:0;z-index:100000;background:#000;display:grid;place-items:center;transition:opacity .45s}' +
    '#lkIntro.out{opacity:0;pointer-events:none}#lkIntro video{width:100%;height:100%;object-fit:contain;background:#000}' +
    '#lkIntro button{position:absolute;font:800 clamp(14px,3.6vmin,20px)/1 Tahoma,Arial,sans-serif;color:#fff;background:rgba(42,31,92,.72);border:2px solid #ffc94a;border-radius:999px;padding:.6em 1.1em;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '#lkIntro .skip{bottom:max(16px,env(safe-area-inset-bottom));inset-inline-end:max(16px,env(safe-area-inset-right));opacity:0;transition:opacity .4s}#lkIntro .skip.on{opacity:1}' +
    '#lkIntro .snd{top:max(16px,env(safe-area-inset-top));inset-inline-end:max(16px,env(safe-area-inset-right));display:none}#lkIntro .snd.on{display:block}' +
    '#lkIntro .big{display:none;font-size:clamp(28px,9vmin,54px);padding:.4em .75em}#lkIntro .big.on{display:block;position:static;grid-area:1/1}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var box = document.createElement('div'); box.id = 'lkIntro'; box.setAttribute('dir', en ? 'ltr' : 'rtl');
  var v = document.createElement('video');
  v.src = 'assets/intro/intro.mp4?v=1'; v.poster = 'assets/intro/intro_poster.jpg'; v.preload = 'auto';
  v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.playsInline = true;
  v.style.gridArea = '1/1';
  var skip = document.createElement('button'); skip.className = 'skip'; skip.textContent = T.skip;
  var snd = document.createElement('button'); snd.className = 'snd'; snd.textContent = T.sound;
  var big = document.createElement('button'); big.className = 'big'; big.textContent = T.play;
  box.appendChild(v); box.appendChild(big); box.appendChild(skip); box.appendChild(snd);
  (document.body || document.documentElement).appendChild(box);
  var done = false, started = false;
  function end() {
    if (done) return; done = true; clearTimeout(guard);
    try { v.pause(); } catch (e) {}
    box.classList.add('out');
    setTimeout(function () { try { v.removeAttribute('src'); v.load(); } catch (e) {} if (box.parentNode) box.parentNode.removeChild(box); }, 500);
    try { window.dispatchEvent(new Event('lolo-intro-done')); } catch (e) {}
  }
  window.__lkIntro = { end: end };
  // if the video never starts (slow network, unsupported) don't keep the player waiting
  var guard = setTimeout(function () { if (!started) end(); }, 8000);
  v.addEventListener('playing', function () { started = true; big.classList.remove('on'); });
  v.addEventListener('ended', end);
  v.addEventListener('error', end);
  v.addEventListener('timeupdate', function () { if (v.currentTime > 1.2) skip.classList.add('on'); });
  setTimeout(function () { skip.classList.add('on'); }, 2500);
  skip.addEventListener('click', function (e) { e.stopPropagation(); end(); });
  snd.addEventListener('click', function (e) { e.stopPropagation(); v.muted = false; snd.classList.remove('on'); try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (x) {} });
  big.addEventListener('click', function (e) { e.stopPropagation(); v.muted = false; big.classList.remove('on'); try { var p = v.play(); if (p && p.catch) p.catch(function () { v.muted = true; v.play().catch(end); }); } catch (x) { end(); } });
  // sound was blocked: the very first touch anywhere (or a key / TV remote button) turns it on, the video keeps going
  function armUnmute() {
    var evs = ['pointerdown', 'touchstart', 'keydown'];
    function on() { evs.forEach(function (n) { window.removeEventListener(n, on, true); }); if (done || !v.muted) return; v.muted = false; snd.classList.remove('on'); try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (x) {} }
    evs.forEach(function (n) { window.addEventListener(n, on, true); });
  }
  function go() {
    var p; try { v.muted = false; p = v.play(); } catch (e) { p = null; }
    if (p && p.catch) p.catch(function () {            // sound blocked until a tap: play muted, offer sound
      v.muted = true;
      var p2; try { p2 = v.play(); } catch (e) { p2 = null; }
      if (p2 && p2.catch) p2.catch(function () { clearTimeout(guard); big.classList.add('on'); }); // even muted is blocked: a big play button
      snd.classList.add('on'); armUnmute();
    });
  }
  go();
})();
