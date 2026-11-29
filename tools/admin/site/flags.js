/* LOLO_SITE_FLAGS_2026 — country pickers with flags on the website (sign-up #co, store checkout #cc).
   The real <select> stays in the form (same value, same change event); this only draws a flag list on top. */
(function () {
  if (window.__loloFlags) return; window.__loloFlags = 1;
  var IDS = ['co', 'cc'], MAP = null;
  function flagUrl(f) { if (!f) return ''; if (typeof f === 'string') return f; if (f.fileUrl) return f.fileUrl; var a = f.folder || '', b = f.path || ''; if (!b) return ''; return /^https?:/.test(b) ? b : a + (a && a.slice(-1) !== '/' ? '/' : '') + b; }
  function load() {
    if (MAP) return MAP;
    MAP = fetch('/api/countries/list').then(function (r) { return r.json(); }).then(function (j) {
      var m = {}; (j.data || []).forEach(function (c) { var u = flagUrl(c.flag); if (!u) return; m[String(c._id)] = u; if (c.name) m['n:' + String(c.name).trim().toLowerCase()] = u; if (c.name_ar) m['n:' + String(c.name_ar).trim()] = u; });
      return m;
    }).catch(function () { return {}; });
    return MAP;
  }
  var css = '.lfP{position:relative}.lfB{display:flex;align-items:center;gap:10px;width:100%;cursor:pointer;text-align:start;box-sizing:border-box}' +
    '.lfB img,.lfL img{width:28px;height:20px;object-fit:cover;border-radius:4px;box-shadow:0 0 0 1px rgba(0,0,0,.08);flex:none}' +
    '.lfB span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lfB:after{content:"▾";opacity:.55}' +
    '.lfL{position:absolute;z-index:50;top:calc(100% + 6px);left:0;right:0;max-height:300px;overflow:auto;background:#fff;color:#1e1b4b;border-radius:14px;box-shadow:0 14px 34px rgba(30,27,75,.18);padding:6px;display:none}' +
    '.lfP.on .lfL{display:block}.lfL div{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:10px;cursor:pointer;font-size:.95rem}' +
    '.lfL div:hover,.lfL div.sel{background:#f1ecff}.lfL .nf{width:28px;height:20px;border-radius:4px;background:#eee;flex:none}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);

  function build(sel, m) {
    if (sel.__lf || sel.options.length < 2) return; sel.__lf = 1;
    var cs = getComputedStyle(sel), wrap = document.createElement('div'); wrap.className = 'lfP';
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'lfB';
    ['border', 'borderRadius', 'padding', 'fontSize', 'fontFamily', 'background', 'color', 'minHeight', 'height'].forEach(function (k) { try { btn.style[k] = cs[k]; } catch (e) {} });
    var list = document.createElement('div'); list.className = 'lfL';
    sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel); wrap.appendChild(btn); wrap.appendChild(list);
    sel.style.cssText += ';position:absolute;opacity:0;pointer-events:none;width:1px;height:1px;bottom:0;left:50%';
    function urlOf(o) { return m[o.value] || m['n:' + o.text.trim().toLowerCase()] || m['n:' + o.text.trim()] || ''; }
    function img(u) { return u ? '<img src="' + u + '" alt="">' : '<i class="nf"></i>'; }
    function draw() {
      var o = sel.options[sel.selectedIndex] || sel.options[0];
      btn.innerHTML = (o && o.value ? img(urlOf(o)) : '') + '<span>' + (o ? o.text.replace(/</g, '&lt;') : '') + '</span>';
      list.innerHTML = [].slice.call(sel.options).filter(function (x) { return x.value; }).map(function (x) { return '<div data-v="' + x.value.replace(/"/g, '&quot;') + '"' + (x.value === sel.value ? ' class="sel"' : '') + '>' + img(urlOf(x)) + '<span>' + x.text.replace(/</g, '&lt;') + '</span></div>'; }).join('');
    }
    draw();
    btn.onclick = function (e) { e.preventDefault(); wrap.classList.toggle('on'); var s = list.querySelector('.sel'); if (s) s.scrollIntoView({ block: 'nearest' }); };
    list.onclick = function (e) { var d = e.target.closest('div[data-v]'); if (!d) return; sel.value = d.getAttribute('data-v'); sel.dispatchEvent(new Event('change', { bubbles: true })); sel.dispatchEvent(new Event('input', { bubbles: true })); wrap.classList.remove('on'); draw(); };
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) wrap.classList.remove('on'); });
    sel.addEventListener('change', draw);
    new MutationObserver(draw).observe(sel, { childList: true });
  }
  function scan() {
    IDS.forEach(function (id) { var s = document.getElementById(id); if (s && s.tagName === 'SELECT' && !s.__lf && s.options.length > 1) load().then(function (m) { build(s, m); }); });
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(scan, 1500); scan();
})();
