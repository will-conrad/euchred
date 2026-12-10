// Minimalist top-down felt scene (flat colours, soft shadows) — three.js r160. Exposes window.SF = {sync}.
(function () {
  const T = THREE;
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const cv = renderer.domElement; cv.id = 'cfelt'; document.body.prepend(cv);
  const scene = new T.Scene(); scene.background = new T.Color(0x0e6a40);
  const cam = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 50);
  cam.position.set(0, 10, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);

  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = T.SRGBColorSpace; return t; };
  const flat = (map, extra) => new T.MeshBasicMaterial(Object.assign({ map, transparent: true, depthWrite: false }, extra));
  const plane = (w, h, mat, y) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; scene.add(m); return m; };

  // felt grain
  const grain = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#0e6a40'; g.fillRect(0, 0, w, h);
    const d = g.getImageData(0, 0, w, h), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - 0.5) * 7; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
    g.putImageData(d, 0, 0);
  });
  grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.repeat.set(10, 7);
  const felt = plane(60, 40, new T.MeshBasicMaterial({ map: grain }), 0);

  // soft shadow sprite texture
  const shTex = tex(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 8, 64, 64, 62); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(0.7, 'rgba(0,0,0,.18)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const shade = (size, x, z, y) => { const m = plane(size, size, flat(shTex), y); m.position.x = x; m.position.z = z; return m; };

  // ---- wheel: 24 wedges (4 suits x 6 ranks), brown walnut rim, spoked hub ----
  const SUITS = ['H', 'S', 'D', 'C'], GL = { H: '♥', S: '♠', D: '♦', C: '♣' }, RK = ['9', '10', 'J', 'Q', 'K', 'A'];
  const wheelTex = tex(1024, 1024, (g) => {
    const c = 512; g.translate(c, c);
    const grad = g.createRadialGradient(0, 0, 380, 0, 0, 505); grad.addColorStop(0, '#8a4b1f'); grad.addColorStop(1, '#5a2e12');
    g.fillStyle = grad; g.beginPath(); g.arc(0, 0, 505, 0, 7); g.fill();
    g.fillStyle = '#2a1209'; g.beginPath(); g.arc(0, 0, 440, 0, 7); g.fill();
    const N = 24, w = Math.PI * 2 / N;
    for (let i = 0; i < N; i++) {
      const s = SUITS[i % 4], a0 = -Math.PI / 2 + i * w, a1 = a0 + w;
      g.fillStyle = (s === 'H' || s === 'D') ? '#b3262d' : '#121212';
      g.beginPath(); g.arc(0, 0, 405, a0, a1); g.arc(0, 0, 250, a1, a0, true); g.closePath(); g.fill();
      g.strokeStyle = '#e8dcc0'; g.lineWidth = 3; g.stroke();
      g.save(); g.rotate(a0 + w / 2 + Math.PI / 2); g.fillStyle = '#efe6cf'; g.textAlign = 'center';
      g.font = 'bold 40px Georgia,serif'; g.fillText(RK[Math.floor(i / 4)], 0, -340);
      g.font = '30px Georgia,serif'; g.fillText(GL[s], 0, -300);
      g.restore();
    }
    g.strokeStyle = '#e8dcc0'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 250, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 405, 0, 7); g.stroke();
    const hub = g.createRadialGradient(0, -40, 20, 0, 0, 240); hub.addColorStop(0, '#9a6234'); hub.addColorStop(1, '#6b3a1a');
    g.fillStyle = hub; g.beginPath(); g.arc(0, 0, 238, 0, 7); g.fill();
    g.strokeStyle = '#e8dcc0'; g.lineWidth = 16; g.lineCap = 'round';
    for (let k = 0; k < 4; k++) { g.save(); g.rotate(Math.PI / 4 + k * Math.PI / 2); g.beginPath(); g.moveTo(0, -42); g.lineTo(0, -190); g.stroke(); g.restore(); }
    g.fillStyle = '#efe6cf'; g.beginPath(); g.arc(0, 0, 52, 0, 7); g.fill();
    g.fillStyle = '#9a6234'; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill();
  });
  const wheelShadow = shade(1, -0.18, 0.22, 0.01);
  const wheel = new T.Mesh(new T.CircleGeometry(1, 96), flat(wheelTex)); wheel.rotation.x = -Math.PI / 2; wheel.position.y = 0.02; scene.add(wheel);
  const pointer = new T.Mesh(new T.ShapeGeometry((() => { const s = new T.Shape(); s.moveTo(-0.07, 0); s.lineTo(0.07, 0); s.lineTo(0, 0.14); s.closePath(); return s; })()), new T.MeshBasicMaterial({ color: 0xefe6cf }));
  pointer.rotation.x = -Math.PI / 2; pointer.position.y = 0.03; scene.add(pointer);

  // ---- chips ----
  const chipTex = col => tex(128, 128, (g) => {
    g.translate(64, 64); g.fillStyle = col; g.beginPath(); g.arc(0, 0, 62, 0, 7); g.fill();
    g.fillStyle = '#f4f1e6'; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.fillRect(-9, -62, 18, 20); g.restore(); }
    g.strokeStyle = '#f4f1e6'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.14)'; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill();
  });
  const CHIPC = { red: '#b3262d', blue: '#1e3fa6', gold: '#e8b92d', white: '#cfd8d4' };
  const chipMats = {}; for (const k in CHIPC) chipMats[k] = flat(chipTex(CHIPC[k]));
  const chipGeo = new T.CircleGeometry(0.34, 40);
  function makeChip(kind) {
    const g = new T.Group();
    const s = plane(1, 1, flat(shTex), 0); scene.remove(s); s.position.set(0.05, 0.0, 0.08); s.scale.set(1.2, 1.2, 1.2); g.add(s);
    const m = new T.Mesh(chipGeo, chipMats[kind]); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.random() * 6; m.position.y = 0.012; g.add(m);
    g.userData = { s: 0, t: 1 }; g.scale.setScalar(0); g.position.y = 0.04; scene.add(g); return g;
  }
  const SCAT = [[0, 0], [0.62, 0.22], [-0.3, 0.66], [0.18, -0.6], [1.0, -0.18], [-0.76, -0.12], [0.1, 1.2], [-0.6, 1.1], [1.05, 0.9], [-1.1, 0.55], [0.5, 1.6], [-0.2, -1.2]];
  const score = { 0: [], 1: [] }, SCORE_AT = { 0: [-4.9, -0.2], 1: [4.9, -0.2] }, KIND = { 0: 'red', 1: 'blue' };
  for (const team of [0, 1]) for (let i = 0; i < 10; i++) { const c = makeChip(KIND[team]); c.position.x = SCORE_AT[team][0] + SCAT[i][0]; c.position.z = SCORE_AT[team][1] + SCAT[i][1]; score[team].push(c); }
  const decor = [['blue', 1.8, -2.1], ['red', 2.3, -1.3], ['gold', 2.5, -0.3], ['white', 5.2, -1.6], ['blue', 5.6, 1.9], ['gold', 6.3, 2.6], ['red', 6.0, 3.1], ['white', 4.7, 3.0]].map(([k, x, z]) => { const c = makeChip(k); c.position.x = x; c.position.z = z; c.userData.t = 1; return c; });


  // ---- desk variant: oak desk, green cutting mat with ruler grid, cork coaster, pencil, paperclip ----
  const deskObjs = [], feltObjs = [felt, wheel, wheelShadow, pointer];
  const wood = plane(60, 40, new T.MeshBasicMaterial({ map: (() => { const t = tex(768, 512, (g, w, h) => {
    const bg = g.createRadialGradient(w*0.5, h*0.45, 20, w*0.5, h*0.5, w*0.75); bg.addColorStop(0, '#1d2650'); bg.addColorStop(1, '#070a16'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    [[0.16,0.28,150,'124,140,255',.16],[0.82,0.2,95,'255,107,87',.14],[0.74,0.78,190,'94,234,212',.09],[0.34,0.86,80,'124,140,255',.14],[0.52,0.5,260,'124,140,255',.05],[0.93,0.55,60,'255,107,87',.12]].forEach(([x,y,r,c,al]) => { g.fillStyle = 'rgba(' + c + ',' + al + ')'; g.beginPath(); g.arc(x*w, y*h, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(' + c + ',' + (al + 0.12) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(x*w, y*h, r * 1.18, 0, 7); g.stroke(); });
    for (let i = 0; i < 260; i++) { const y = Math.random() * h, l = 60 + Math.random() * 380, x = Math.random() * w; g.fillStyle = 'rgba(190,205,255,' + (0.05 + Math.random() * 0.25) + ')'; g.beginPath(); g.arc(x, y, Math.random() * 1.6 + 0.3, 0, 7); g.fill(); }
  }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 1); return t; })() }), -0.002); deskObjs.push(wood);
  const matW = 15.2, matH = 9.4, matTex = tex(1520, 940, (g, w, h) => {
    const r = 46; g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.closePath(); g.clip();
    g.fillStyle = '#2f4d3b'; g.fillRect(0, 0, w, h);
    const d = g.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - 0.5) * 8; a[i] += n; a[i + 1] += n; a[i + 2] += n; } g.putImageData(d, 0, 0);
    for (let x = 0, k = 0; x <= w; x += 20, k++) { g.strokeStyle = k % 5 ? 'rgba(240,230,210,.10)' : 'rgba(240,230,210,.24)'; g.lineWidth = k % 5 ? 1 : 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0, k = 0; y <= h; y += 20, k++) { g.strokeStyle = k % 5 ? 'rgba(240,230,210,.10)' : 'rgba(240,230,210,.24)'; g.lineWidth = k % 5 ? 1 : 2; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = 'rgba(230,240,226,.7)'; g.font = 'bold 20px Arial,sans-serif'; g.textAlign = 'center';
    for (let x = 100, n = 10; x < w - 60; x += 100, n += 10) g.fillText(n, x, h - 18);
    g.save(); g.rotate(-Math.PI / 2); for (let y = 100, n = 10; y < h - 60; y += 100, n += 10) g.fillText(n, -(h - y), 30); g.restore();
  });
  const matShadow = plane(matW + 1.2, matH + 1.2, flat(shTex), 0.002); matShadow.position.set(0.25, 0.002, 0.3);
  const mat = plane(matW, matH, flat(matTex), 0.004); mat.rotation.z = 0.03; matShadow.rotation.z = 0.03; mat.visible = matShadow.visible = false;
  // coaster (re-drawn when trump changes)
  const cc = document.createElement('canvas'); cc.width = cc.height = 512; const cg = cc.getContext('2d'); const corkTex = new T.CanvasTexture(cc); corkTex.colorSpace = T.SRGBColorSpace; corkTex.anisotropy = 4;
  const specks = Array.from({ length: 420 }, () => { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * 245; return [256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 0.8 + Math.random() * 2.4, Math.random()]; });
  let coasterSuit = '?';
  function drawCoaster(suit) {
    const warm = suit === 'H' || suit === 'D', none = !suit;
    const c1 = none ? '120,140,255' : warm ? '255,107,87' : '94,234,212';
    cg.clearRect(0, 0, 512, 512);
    let g = cg.createRadialGradient(256, 256, 40, 256, 256, 256); g.addColorStop(0, 'rgba(' + c1 + ',.55)'); g.addColorStop(0.6, 'rgba(' + c1 + ',.14)'); g.addColorStop(1, 'rgba(' + c1 + ',0)');
    cg.fillStyle = g; cg.beginPath(); cg.arc(256, 256, 256, 0, 7); cg.fill();
    cg.strokeStyle = 'rgba(240,244,255,.85)'; cg.lineWidth = 3; cg.beginPath(); cg.arc(256, 256, 170, 0, 7); cg.stroke();
    cg.strokeStyle = 'rgba(240,244,255,.3)'; cg.lineWidth = 1.5; cg.beginPath(); cg.arc(256, 256, 214, 0, 7); cg.stroke();
    for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; cg.strokeStyle = 'rgba(240,244,255,' + (k % 4 ? 0.25 : 0.7) + ')'; cg.lineWidth = 2; cg.beginPath(); cg.moveTo(256 + Math.cos(a) * 176, 256 + Math.sin(a) * 176); cg.lineTo(256 + Math.cos(a) * (k % 4 ? 186 : 196), 256 + Math.sin(a) * (k % 4 ? 186 : 196)); cg.stroke(); }
    if (suit && GL[suit]) { cg.fillStyle = 'rgba(244,247,255,.95)'; cg.font = 'bold 170px Georgia,serif'; cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.fillText(GL[suit], 256, 266); }
    corkTex.needsUpdate = true;
  }
  drawCoaster(null);
  const coasterShadow = shade(1, -0.14, 0.2, 0.011), coaster = new T.Mesh(new T.CircleGeometry(1, 64), flat(corkTex)); coaster.rotation.x = -Math.PI / 2; coaster.position.y = 0.022; scene.add(coaster); coaster.visible = coasterShadow.visible = false;
  // pencil + paperclip
  const pencil = new T.Group(); {
    const sh = plane(1, 1, flat(shTex), 0); scene.remove(sh); sh.scale.set(4.2, 0.9, 1); sh.position.set(0.12, 0, 0.14); pencil.add(sh);
    const body = new T.Mesh(new T.PlaneGeometry(3.4, 0.2), new T.MeshBasicMaterial({ color: 0xf1dcc0 })); body.rotation.x = -Math.PI / 2; body.position.y = 0.02; pencil.add(body);
    const tip = new T.Mesh(new T.ShapeGeometry((() => { const q = new T.Shape(); q.moveTo(0, -0.1); q.lineTo(0.5, 0); q.lineTo(0, 0.1); q.closePath(); return q; })()), new T.MeshBasicMaterial({ color: 0xd9b48a })); tip.rotation.x = -Math.PI / 2; tip.position.set(1.7, 0.022, 0); pencil.add(tip);
    const lead = new T.Mesh(new T.CircleGeometry(0.05, 12), new T.MeshBasicMaterial({ color: 0x2b2118 })); lead.rotation.x = -Math.PI / 2; lead.position.set(2.2, 0.024, 0); pencil.add(lead);
    pencil.position.set(4.6, 0, 3.3); pencil.rotation.y = 0.55; scene.add(pencil); pencil.visible = false;
  }
  const clipTex = tex(256, 256, (g) => { g.strokeStyle = '#d6d9dc'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(90, 60); g.lineTo(90, 190); g.arc(115, 190, 25, Math.PI, 0, true); g.lineTo(140, 80); g.arc(112, 80, 28, 0, Math.PI, true); g.lineTo(84, 170); g.stroke(); });
  const clip = plane(1.4, 1.4, flat(clipTex), 0.03); clip.position.set(-3.7, 0.03, 4.2); clip.rotation.z = 0.7; clip.visible = false;

  // ---- state / animation ----
  let mode = 'menu', trump = null, sc = [0, 0], desked = null;
  const cur = { x: 3.6, z: 0, s: 3.1, rot: 0 };
  const lerp = (a, b, k) => a + (b - a) * k;
  function sync(S, m) { mode = m; trump = S && S.trump || null; sc = (S && S.scores) || [0, 0]; }
  function resize() {
    const a = innerWidth / innerHeight, H = 10; renderer.setSize(innerWidth, innerHeight);
    cam.left = -H / 2 * a; cam.right = H / 2 * a; cam.top = H / 2; cam.bottom = -H / 2;
    if (a < 1) { const k = 1 / a; cam.left *= k; cam.right *= k; cam.top *= k; cam.bottom *= k; }
    cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  function frame() {
    requestAnimationFrame(frame);
    if (!document.body.classList.contains('felt')) return;
    const dk = document.body.classList.contains('desk');
    if (dk !== desked) { desked = dk; feltObjs.forEach(o => o.visible = !dk); deskObjs.forEach(o => o.visible = dk); }
    if (dk && coasterSuit !== (mode === 'game' && trump || null)) { coasterSuit = mode === 'game' && trump || null; drawCoaster(coasterSuit); }
    const game = mode === 'game', tx = game ? 0 : 3.6, tz = game ? -0.4 : 0, ts = game ? 0.85 : 3.1;
    cur.x = lerp(cur.x, tx, 0.08); cur.z = lerp(cur.z, tz, 0.08); cur.s = lerp(cur.s, ts, 0.08);
    wheel.position.set(cur.x, 0.02, cur.z); wheel.scale.set(cur.s, cur.s, cur.s);
    wheelShadow.position.set(cur.x - cur.s * 0.18, 0.01, cur.z + cur.s * 0.22); wheelShadow.scale.setScalar(cur.s * 2.3);
    pointer.position.set(cur.x, 0.03, cur.z - cur.s - 0.02);
    if (game && trump) {
      const k = SUITS.indexOf(trump), target = (k + 0.5) * Math.PI / 12;
      let d = (target - cur.rot) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
      cur.rot += d * 0.07;
    } else cur.rot += game ? 0.006 : 0.0015;
    wheel.rotation.y = cur.rot;
    coaster.position.set(cur.x, 0.022, cur.z); coaster.scale.setScalar(cur.s * 0.95); coasterShadow.position.set(cur.x - cur.s * 0.14, 0.011, cur.z + cur.s * 0.2); coasterShadow.scale.setScalar(cur.s * 2.2);
    for (const t of [0, 1]) score[t].forEach((c, i) => { const want = game && i < Math.min(10, sc[t]) ? 1 : 0; c.userData.s = lerp(c.userData.s, want, 0.15); c.scale.setScalar(Math.max(0.001, c.userData.s)); c.visible = c.userData.s > 0.01; });
    decor.forEach(c => { const want = game || dk ? 0 : 1; c.userData.s = lerp(c.userData.s, want, 0.1); c.scale.setScalar(Math.max(0.001, c.userData.s)); c.visible = c.userData.s > 0.01; });
    renderer.render(scene, cam);
  }
  frame();
  window.SF = { sync };
  if (typeof render === 'function') render();
})();
