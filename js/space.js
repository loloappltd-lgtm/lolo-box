// LOLO BOX — عالم الفضاء / Space World (LOLO_SPACE_2026): a moon base built from KayKit Space Base Bits (CC0, Kay Lousberg).
// Low gravity, 12 star crystals to collect, 6 space-fact stations and a rocket ride above the moon.
import * as THREE from 'three';
import { kInst, kPut } from './kay.js?v=1';

export const SPACE_OFF = 18000;
const R = 110; // walkable radius

const FACTS = [
  { id: 'moon', i: '🌕', n: 'القمر', f: 'القمر بعيد عن الأرض حوالي 384 ألف كيلومتر، وبيلف حوالين الأرض مرة كل شهر تقريبًا.', at: [0, 44] },
  { id: 'grav', i: '🦘', n: 'الجاذبية', f: 'الجاذبية على القمر سدس جاذبية الأرض بس، عشان كده بتنط أعلى بكتير هنا! جرّب تنط.', at: [-22, 14] },
  { id: 'armstrong', i: '👨‍🚀', n: 'أول خطوة', f: 'أول إنسان مشي على القمر كان نيل أرمسترونج سنة 1969.', at: [22, 14] },
  { id: 'sky', i: '🌌', n: 'السما السودا', f: 'مفيش هوا على القمر، عشان كده السما سودا حتى بالنهار، والنجوم باينة طول الوقت.', at: [-62, 2] },
  { id: 'arab', i: '🇸🇦', n: 'أول رائد فضاء عربي', f: 'الأمير سلطان بن سلمان أول رائد فضاء عربي، طار للفضاء سنة 1985.', at: [62, 2] },
  { id: 'hope', i: '🇦🇪', n: 'مسبار الأمل', f: 'مسبار الأمل الإماراتي وصل للمريخ سنة 2021، وبيدرس جو الكوكب الأحمر.', at: [0, -48] },
];
const RIDE_FACTS = ['🚀 3… 2… 1… انطلاق!', '🌍 بص فوق… دي الأرض! بيتنا الأزرق.', '☀️ الشمس نجم، وضوءها بياخد حوالي 8 دقايق عشان يوصل الأرض.', '🔴 المريخ اسمه الكوكب الأحمر عشان ترابه فيه صدأ حديد.', '🛬 راجعين القاعدة… هبوط هادي!'];
const GEMS = [[-8, 60], [14, 52], [-48, 30], [-70, -24], [-52, -52], [-14, -70], [24, -62], [58, -48], [76, -12], [70, 34], [44, 58], [-30, 78]];

export function buildSpace(C) {
  const { scene, solids, circles, PL, sfx, toast } = C;
  const OFF = SPACE_OFF, root = new THREE.Group(); root.position.x = OFF; scene.add(root);
  const toon = (c, e) => C.toon(c, e);
  const st = () => { const S = C.S; if (!S.space) S.space = { got: [], seen: [] }; return S.space; };
  const solid = (x0, x1, z0, z1) => solids.push({ x0: OFF + x0, x1: OFF + x1, z0, z1 });
  const circ = (x, z, r) => circles.push({ x: OFF + x, z, r });
  const mesh = (geo, col, x, y, z, o = {}) => { const m = new THREE.Mesh(geo, o.mat || toon(col)); m.position.set(x, y, z); m.castShadow = o.shadow !== false; m.receiveShadow = true; (o.parent || root).add(m); return m; };

  // ---------- ground: moon disc, craters, rim mountains ----------
  mesh(new THREE.CylinderGeometry(R + 14, R + 16, 1, 72), '#b8b0d0', 0, -0.48, 0, { shadow: false });
  { let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const CR = [[-20, -30, 7], [40, 40, 5], [-60, 50, 6], [70, -70, 8], [-80, -60, 5], [10, 80, 4], [-40, 70, 3], [85, 15, 4], [-15, -86, 5]];
    for (const [x, z, rr] of CR) { const t = mesh(new THREE.TorusGeometry(rr, rr * 0.22, 6, 28), '#cfc8e6', x, 0.05, z, { shadow: false }); t.rotation.x = -Math.PI / 2; t.scale.z = 0.7; mesh(new THREE.CircleGeometry(rr, 28), '#9d94bd', x, 0.04, z, { shadow: false }).rotation.x = -Math.PI / 2; }
    for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 20 + r() * 85, rr = 0.8 + r() * 1.6; const m = mesh(new THREE.CircleGeometry(rr, 14), '#a69ec4', Math.cos(a) * d, 0.03, Math.sin(a) * d, { shadow: false }); m.rotation.x = -Math.PI / 2; }
    const M = [], ML = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, d = R + 8 + r() * 6; (i % 2 ? ML : M).push([Math.cos(a) * d, 0, Math.sin(a) * d, r() * 6, 0.8 + r() * 0.5]); }
    kInst(root, 'space/terrain_tall', M, { s: 9, shadow: false }); kInst(root, 'space/terrain_low', ML, { s: 10, shadow: false });
    // rocks (decor + collisions) away from the base areas
    const RK = { rock_A: [], rock_B: [], rocks_A: [], rocks_B: [] }, keys = Object.keys(RK);
    const busy = (x, z) => Math.hypot(x, z + 12) < 18 || (x < -20 && x > -56 && z > -40 && z < -10) || (x > 22 && x < 52 && z > -40 && z < -16) || (x > 20 && x < 50 && z > 10 && z < 36) || (x < -20 && x > -50 && z > 12 && z < 36) || Math.abs(x) < 8 && z > 40 || FACTS.some((f) => Math.hypot(x - f.at[0], z - f.at[1]) < 6) || GEMS.some((g) => Math.hypot(x - g[0], z - g[1]) < 4);
    for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 14 + r() * 92, x = Math.cos(a) * d, z = Math.sin(a) * d; if (busy(x, z)) continue; const k = keys[(r() * 4) | 0], sm = 0.7 + r() * 0.8; RK[k].push([x, 0, z, r() * 6, sm]); if (k === 'rocks_B' || sm > 1.2) circ(x, z, 2.2 * sm); }
    for (const k of keys) kInst(root, 'space/' + k, RK[k], { s: 4 }); }

  // ---------- the base (modules, solar farm, mining, garage) ----------
  const K = 4;
  kPut(root, 'space/basemodule_A', -40, 0, -30, 0, { s: K }); kPut(root, 'space/basemodule_B', -31, 0, -30, 0, { s: K }); kPut(root, 'space/basemodule_E', -40, 0, -21, 0, { s: K }); kPut(root, 'space/basemodule_garage', -31, 0, -21, Math.PI, { s: K });
  kPut(root, 'space/roofmodule_solarpanels', -31, 4, -30, 0, { s: K }); kPut(root, 'space/structure_tall', -50, 0, -26, 0, { s: K });
  solid(-44.6, -26.4, -34.8, -16.4); solid(-53.6, -46.4, -29.6, -22.4);
  { const P = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) P.push([28 + i * 5, 0, -36 + j * 4.6, 0]); kInst(root, 'space/solarpanel', P, { s: 4 }); solid(25.6, 45.4, -38.2, -20.6); }
  kPut(root, 'space/drill_structure', 38, 0, 24, 0, { s: 4 }); solid(34.4, 41.6, 20.4, 27.6);
  kPut(root, 'space/cargo_A_stacked', 30, 0, 30, 0.3, { s: 3 }); kPut(root, 'space/cargo_A_stacked', 46, 0, 18, -0.4, { s: 3 }); circ(30, 30, 2.2); circ(46, 18, 2.2);
  kInst(root, 'space/containers_A', [[44, 0, 28, 0], [45.5, 0, 30, 0.5], [44.5, 1.2, 29, 0.2]], { s: 6 }); circ(45, 29, 2.4);
  kPut(root, 'space/spacetruck_large', 26, 0, 18, 0.6, { s: 5 }); circ(26, 18, 2.8);
  kPut(root, 'space/spacetruck', -28, 0, 22, -0.5, { s: 5 }); kPut(root, 'space/spacetruck', -34, 0, 30, 0.4, { s: 5 }); circ(-28, 22, 2.4); circ(-34, 30, 2.4);
  kPut(root, 'space/lander_A', -44, 0, 18, 0.3, { s: 4 }); kPut(root, 'space/lander_B', -44, 0, 31, -0.4, { s: 4 }); circ(-44, 18, 3.2); circ(-44, 31, 3.2);
  kInst(root, 'space/lights', [[-10, 0, -22, 0], [10, 0, -22, 0], [-10, 0, -2, 0], [10, 0, -2, 0]], { s: 4 }); for (const [x, z] of [[-10, -22], [10, -22], [-10, -2], [10, -2]]) circ(x, z, 1.2);

  // ---------- landing pad + LOLO rocket ----------
  mesh(new THREE.CylinderGeometry(9, 9.4, 0.3, 8), '#5b5a78', 0, 0.15, -12, { shadow: false });
  { const t = mesh(new THREE.TorusGeometry(6.4, 0.35, 6, 32), '#ffd23f', 0, 0.32, -12, { shadow: false }); t.rotation.x = -Math.PI / 2; }
  const rocket = new THREE.Group(); rocket.position.set(0, 0.3, -12); root.add(rocket);
  { const P = { parent: rocket };
    mesh(new THREE.CylinderGeometry(1.9, 2.2, 10, 20), '#ffffff', 0, 6, 0, P); mesh(new THREE.ConeGeometry(1.9, 4, 20), '#e33d8c', 0, 13, 0, P);
    mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.6, 20), '#7a3fe0', 0, 3, 0, P); mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.5, 20), '#7a3fe0', 0, 9.6, 0, P);
    const win = mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.3, 18), '#5fd0ff', 0, 7.2, 1.95, Object.assign({ mat: new THREE.MeshToonMaterial({ color: '#5fd0ff', emissive: '#2a8fd0', emissiveIntensity: 0.4 }) }, P)); win.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 2.4), toon('#ffd23f')); const a = (i / 4) * Math.PI * 2 + Math.PI / 4; f.position.set(Math.sin(a) * 2.4, 1.9, Math.cos(a) * 2.4); f.rotation.y = a; f.castShadow = true; rocket.add(f); }
    mesh(new THREE.CylinderGeometry(1.2, 1.6, 1.2, 16), '#4a4a66', 0, 0.6, 0, P); }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1.3, 5, 14), new THREE.MeshBasicMaterial({ color: '#ffb02e', transparent: true, opacity: 0.9, toneMapped: false })); flame.rotation.x = Math.PI; flame.position.y = -2.4; flame.visible = false; rocket.add(flame);
  circ(0, -12, 3.4);
  const label = (t, x, y, z, ry = 0, w = 6, bg = '#2a1f5c') => { const c = document.createElement('canvas'); c.width = 640; c.height = 140; const g = c.getContext('2d'); g.fillStyle = bg; rr(g, 6, 6, 628, 128, 30); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffd23f'; g.stroke(); g.font = '900 64px Cairo, Tajawal, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillStyle = '#ffffff'; g.fillText(t, 320, 74, 600); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 140 / 640), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; root.add(m); return m; };
  label('🚀 صاروخ لولو', 0, 1.6, -2.6, 0, 5);
  label('🛰️ قاعدة لولو القمرية', -35, 9.5, -16, 0, 9); label('☀️ مزرعة الطاقة الشمسية', 36, 4, -19.6, 0, 8); label('⛏️ منجم القمر', 38, 13, 28, 0, 6); label('🚙 جراج المركبات', -36, 6, 37, 0, 7);
  // welcome arch at the spawn
  for (const x of [-8, 8]) { mesh(new THREE.BoxGeometry(1.2, 8, 1.2), '#7a3fe0', x, 4, 92); circ(x, 92, 0.9); }
  mesh(new THREE.BoxGeometry(17.2, 1.2, 1.4), '#7a3fe0', 0, 8.4, 92); label('🌙 أهلاً بيك في عالم الفضاء', 0, 8.4, 92.8, 0, 15);

  // ---------- fact stations ----------
  const kioskMat = new THREE.MeshToonMaterial({ color: '#5fd0ff', emissive: '#2a8fd0', emissiveIntensity: 0.55 });
  for (const f of FACTS) { const [x, z] = f.at; mesh(new THREE.BoxGeometry(1.4, 2.4, 0.6), '#4a4a66', x, 1.2, z); const scr = mesh(new THREE.BoxGeometry(2.6, 1.6, 0.25), '', x, 2.9, z, { mat: kioskMat }); scr.rotation.x = -0.25; label(`${f.i} ${f.n}`, x, 4.3, z, 0, 4.2); circ(x, z, 1.1); }

  // ---------- star crystals ----------
  const gemMat = new THREE.MeshToonMaterial({ color: '#ffe066', emissive: '#ffb800', emissiveIntensity: 0.7 }), gemGeo = new THREE.OctahedronGeometry(0.7);
  const gems = GEMS.map(([x, z], i) => { const m = new THREE.Mesh(gemGeo, gemMat); m.position.set(x, 1.4, z); m.castShadow = true; root.add(m); return { m, x, z, i }; });
  const refreshGems = () => { const got = st().got; gems.forEach((g) => { g.m.visible = !got.includes(g.i); }); };
  refreshGems();

  // ---------- sky: stars + earth (attached to the camera-following sky while we're here) ----------
  const skyBits = new THREE.Group();
  { const n = 1400, p = new Float32Array(n * 3); let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 6.28, y = Math.abs(u) * 0.95 + 0.05, q = Math.sqrt(1 - y * y); p.set([Math.cos(a) * q * 840, y * 840, Math.sin(a) * q * 840], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); skyBits.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false, toneMapped: false })));
    const earth = new THREE.Group(); earth.position.set(-260, 330, -620); skyBits.add(earth);
    earth.add(new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), new THREE.MeshBasicMaterial({ color: '#2f7fe8', fog: false, toneMapped: false })));
    const land = new THREE.MeshBasicMaterial({ color: '#4cc46a', fog: false, toneMapped: false }); for (const [a, b, sc] of [[0.4, 0.3, 26], [-0.6, -0.2, 20], [1.3, -0.5, 16], [-1.6, 0.6, 18]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(sc, 12, 8), land); m.position.set(Math.sin(a) * Math.cos(b) * 60, Math.sin(b) * 60, Math.cos(a) * Math.cos(b) * 60); m.scale.set(1, 0.6, 1); earth.add(m); }
    const cl = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, toneMapped: false, transparent: true, opacity: 0.8 }); for (const [a, b] of [[0.9, 0.7], [-0.3, -0.6], [2, 0.2]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(14, 10, 6), cl); m.position.set(Math.sin(a) * Math.cos(b) * 64, Math.sin(b) * 64, Math.cos(a) * Math.cos(b) * 64); m.scale.set(1.6, 0.4, 1); earth.add(m); }
    earth.lookAt(0, 0, 0); }
  let saved = null;
  function onEnter() {
    const sky = window.__sky; if (!sky || saved) return; const col = sky.geometry.attributes.color, pos = sky.geometry.attributes.position;
    saved = { col: col.array.slice(), fog: scene.fog ? [scene.fog.color.getHex(), scene.fog.near, scene.fog.far] : null, hemi: C.hemi ? [C.hemi.color.getHex(), C.hemi.groundColor.getHex(), C.hemi.intensity] : null };
    const top = new THREE.Color('#05030f'), bot = new THREE.Color('#2a1f5c'), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 900; c.copy(bot).lerp(top, Math.min(1, Math.max(0, y * 2.2))); col.setXYZ(i, c.r, c.g, c.b); } col.needsUpdate = true;
    sky.add(skyBits); if (scene.fog) { scene.fog.color.set('#2a1f5c'); scene.fog.near = 160; scene.fog.far = 620; }
    if (C.hemi) { C.hemi.color.set('#e6e0ff'); C.hemi.groundColor.set('#6a5aa8'); }
    refreshGems(); setTimeout(() => toast('🌙 أهلاً بيك على القمر! الجاذبية هنا خفيفة… جرّب تنط 🦘'), 1400);
  }
  function onLeave() {
    if (RIDE) endRide(true); const sky = window.__sky; if (!sky || !saved) return; const col = sky.geometry.attributes.color; col.array.set(saved.col); col.needsUpdate = true; sky.remove(skyBits);
    if (saved.fog && scene.fog) { scene.fog.color.setHex(saved.fog[0]); scene.fog.near = saved.fog[1]; scene.fog.far = saved.fog[2]; }
    if (saved.hemi && C.hemi) { C.hemi.color.setHex(saved.hemi[0]); C.hemi.groundColor.setHex(saved.hemi[1]); C.hemi.intensity = saved.hemi[2]; }
    saved = null;
  }

  // ---------- UI: fact card + ride bar ----------
  const css = document.createElement('style'); css.textContent = '.spUI{position:fixed;inset:0;display:none;align-items:center;justify-content:center;z-index:60;background:rgba(10,6,40,.45);font-family:Cairo,Tajawal,sans-serif}.spUI.on{display:flex}.spUI .c{background:#fff;border:5px solid #7a3fe0;border-radius:26px;max-width:440px;width:86%;padding:20px 22px;text-align:center;color:#2a1f5c;box-shadow:0 12px 0 #4b22a0}.spUI .i{font-size:54px}.spUI h3{margin:4px 0 8px;font-size:26px}.spUI p{font-size:19px;line-height:1.7;margin:0 0 14px}.spUI button{background:#ffd23f;border:0;border-radius:999px;padding:10px 30px;font:900 20px Cairo,sans-serif;color:#2a1f5c;box-shadow:0 5px 0 #c98f12}.spRide{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);display:none;gap:12px;align-items:center;z-index:60;background:rgba(42,31,92,.9);color:#fff;border:3px solid #ffd23f;border-radius:999px;padding:8px 10px 8px 22px;font:800 19px Cairo,sans-serif}.spRide.on{display:flex}.spRide button{background:#ffd23f;border:0;border-radius:999px;padding:6px 16px;font:900 16px Cairo,sans-serif;color:#2a1f5c}';
  document.head.appendChild(css);
  const card = document.createElement('div'); card.className = 'spUI'; card.setAttribute('dir', 'rtl'); document.body.appendChild(card);
  const ride = document.createElement('div'); ride.className = 'spRide'; ride.setAttribute('dir', 'rtl'); ride.innerHTML = '<span class="t"></span><button data-sp="skip">تخطّي ⏭</button>'; document.body.appendChild(ride);
  function openFact(f) {
    const m = st(); let bonus = ''; if (!m.seen.includes(f.id)) { m.seen.push(f.id); C.S.coins = (C.S.coins || 0) + 5; bonus = '<p style="color:#2fa64a;font-weight:800;margin-top:-6px">+ 🪙 5</p>'; C.save(); if (C.updPills) C.updPills(); }
    card.innerHTML = `<div class="c"><div class="i">${f.i}</div><h3>${f.n}</h3><p>${f.f}</p>${bonus}<button data-sp="ok">تمام 👍</button></div>`; card.classList.add('on'); C.setPanel('space'); sfx.pop();
  }
  card.addEventListener('click', (e) => { if (e.target.closest('[data-sp="ok"]') || e.target === card) { card.classList.remove('on'); C.setPanel(null); sfx.click(); } });
  ride.addEventListener('click', (e) => { if (e.target.closest('[data-sp="skip"]') && RIDE) { sfx.click(); endRide(); } });

  // ---------- rocket ride ----------
  let RIDE = null;
  function rocketRide() { if (RIDE) return; RIDE = { t: 0, dur: 22, fi: -1 }; C.setPanel('rocket'); document.body.classList.add('mallFocus'); const kid = C.getKid(); if (kid) kid.visible = false; ride.classList.add('on'); sfx.pop(); }
  function endRide(silent) {
    if (!RIDE) return; RIDE = null; ride.classList.remove('on'); document.body.classList.remove('mallFocus'); C.setPanel(null); rocket.position.set(0, 0.3, -12); rocket.rotation.set(0, 0, 0); flame.visible = false;
    const kid = C.getKid(); if (kid) kid.visible = true; if (silent) return; PL.x = OFF; PL.z = 0; PL.yaw = 0;
    const m = st(); if (!m.rocket) { m.rocket = 1; C.S.gems = (C.S.gems || 0) + 2; C.save(); if (C.updPills) C.updPills(); toast('🎉 أول رحلة بالصاروخ! + 💎 2'); } else toast('🎉 رجعنا القاعدة بالسلامة!'); sfx.win();
  }
  function rideTick(dt, t) {
    const r = RIDE; r.t += dt; const k = r.t / r.dur; if (k >= 1) { endRide(); return; }
    const fi = Math.min(RIDE_FACTS.length - 1, Math.floor(k * RIDE_FACTS.length)); if (fi !== r.fi) { r.fi = fi; ride.querySelector('.t').textContent = RIDE_FACTS[fi]; }
    let y; if (k < 0.12) y = 0; else if (k < 0.45) { const u = (k - 0.12) / 0.33; y = u * u * 140; } else if (k < 0.7) y = 140 + Math.sin((k - 0.45) * 12) * 3; else { const u = (k - 0.7) / 0.3; y = 140 * (1 - (1 - (1 - u) * (1 - u))); }
    rocket.position.y = 0.3 + y; rocket.position.x = k < 0.12 ? Math.sin(t * 60) * 0.06 : 0; flame.visible = k > 0.06 && (k < 0.45 || k > 0.7); flame.scale.y = 0.8 + Math.sin(t * 40) * 0.2;
  }
  const camOv = { p: [0, 0, 0], l: [0, 0, 0] };

  // ---------- per-frame ----------
  function update(dt, now, active) {
    const t = now / 1000; gems.forEach((g, i) => { if (!g.m.visible) return; g.m.rotation.y = t * 1.6 + i; g.m.position.y = 1.4 + Math.sin(t * 2 + i) * 0.25; });
    if (!active) return;
    if (RIDE) { rideTick(dt, t); return; }
    if (PL.y > 0.15 && PL.mode === 'walk') PL.vy += 15 * dt; // moon gravity (main applies -24, net about -9)
    const lx = PL.x - OFF, lz = PL.z, got = st().got;
    for (const g of gems) { if (!g.m.visible || Math.hypot(lx - g.x, lz - g.z) > 1.8) continue; got.push(g.i); g.m.visible = false; C.S.coins = (C.S.coins || 0) + 5; sfx.coin ? sfx.coin() : sfx.pop();
      if (got.length === GEMS.length) { C.S.gems = (C.S.gems || 0) + 3; toast('🌟 جمّعت كل نجوم القمر! + 💎 3'); sfx.win(); } else toast(`⭐ نجمة ${got.length}/${GEMS.length}  + 🪙 5`); C.save(); if (C.updPills) C.updPills(); }
  }
  function interactables() {
    const L = [{ x: OFF, z: -12 + 4.6, r: 3.2, label: '🚀 اركب صاروخ لولو', act: rocketRide }];
    for (const f of FACTS) L.push({ x: OFF + f.at[0], z: f.at[1] + 1.6, r: 2.6, label: `${f.i} اعرف: ${f.n}`, act: () => openFact(f) });
    L.push({ x: OFF, z: 95, r: 3, label: '🏙️ ارجع المدينة', act: () => C.goCity() });
    return L;
  }
  function goal() { const m = st(), n = m.got.length; return n < GEMS.length ? `🌙 عالم الفضاء<small>جمّع نجوم القمر ⭐ ${n}/${GEMS.length} — واركب صاروخ لولو 🚀</small>` : `🌙 عالم الفضاء<small>جمّعت كل النجوم! اعرف معلومات الفضاء ${m.seen.length}/${FACTS.length}</small>`; }
  function clamp(o) { const x = o.x - OFF, d = Math.hypot(x, o.z); if (d <= R) return false; o.x = OFF + x * R / d; o.z = o.z * R / d; return true; }
  function drawMap(g, s) {
    g.fillStyle = '#3b2f6b'; g.beginPath(); g.arc(0, 0, (R + 4) * s, 0, 6.29); g.fill(); g.fillStyle = '#6a5aa8';
    for (const [x0, x1, z0, z1] of [[-53.6, -26.4, -34.8, -16.4], [25.6, 45.4, -38.2, -20.6], [26, 46, 18, 30], [-46, -26, 18, 32]]) g.fillRect(x0 * s, z0 * s, (x1 - x0) * s, (z1 - z0) * s);
    g.fillStyle = '#e33d8c'; g.beginPath(); g.arc(0, -12 * s, 4 * s, 0, 6.29); g.fill();
    g.fillStyle = '#5fd0ff'; for (const f of FACTS) { g.beginPath(); g.arc(f.at[0] * s, f.at[1] * s, 2.4 * s, 0, 6.29); g.fill(); }
    g.fillStyle = '#ffd23f'; for (const gm of gems) if (gm.m.visible) { g.beginPath(); g.arc(gm.x * s, gm.z * s, 1.8 * s, 0, 6.29); g.fill(); }
  }
  return {
    root, update, interactables, goal, drawMap, onEnter, onLeave, clamp, camBlock: [], B: R + 2, OFF, MAPW: 250, SPAWN: { x: OFF, z: 84, yaw: Math.PI },
    get camOverride() { if (!RIDE) return null; const y = rocket.position.y; camOv.p = [OFF + 20, Math.max(6, y * 0.85 + 6), -12 + 26]; camOv.l = [OFF, y + 6, -12]; return camOv; },
    _t: { rocketRide, endRide, FACTS, GEMS, openFact },
  };
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
