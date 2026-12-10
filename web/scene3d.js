// Cozy escape-room 3D scene (three.js r160). Draws room, table, avatars, played cards, upcard, dealer chip, score cards.
window.S3 = (() => {
  if (typeof THREE === 'undefined') return null;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); } catch (e) { return null; }
  const cv = renderer.domElement; cv.id = 'c3d'; document.body.prepend(cv);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const theme = () => (cfg.theme === 'cozy' ? 'cozy' : 'arcade');
  const cam = new THREE.PerspectiveCamera(52, 1, 0.05, 50);
  const camBase = new THREE.Vector3(0, 2.05, 2.35), look = new THREE.Vector3(0, 0.62, -0.55);
  const TY = 0.76; // table top height
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
  const mesh = (g, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new THREE.Mesh(g, Array.isArray(m) || m.isMaterial ? m : std(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = shadow; return o; };
  const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } t.userData.c = c; return t; };

  const cozy = new THREE.Group(); scene.add(cozy);
  // ---------- lights ----------
  cozy.add(new THREE.HemisphereLight(0xffd9a8, 0x2a1a10, 0.9));
  const lamp = new THREE.SpotLight(0xffc477, 26, 9, Math.PI / 3.4, 0.55, 1.4);
  lamp.position.set(0, 2.75, 0); lamp.target.position.set(0, TY, 0); lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0004; cozy.add(lamp, lamp.target);
  const winLight = new THREE.PointLight(0xff9a4a, 14, 9, 1.6); winLight.position.set(-1.6, 2.1, -3.0); cozy.add(winLight);
  const candle = new THREE.PointLight(0xffa040, 1.2, 3, 2); candle.position.set(0.95, TY + 0.25, -0.45); cozy.add(candle);

  // ---------- room ----------
  const planks = canvasTex(512, 512, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = ['#5a3620', '#62391f', '#553219', '#5e3a22'][i % 4]; x.fillRect(0, i * 64, w, 62); x.fillStyle = '#3a2212'; x.fillRect(0, i * 64 + 62, w, 2); x.fillRect((i * 173) % w, i * 64, 2, 64); } }, [6, 6]);
  const floor = mesh(new THREE.PlaneGeometry(14, 14), std(0xffffff, { map: planks }), 0, 0, 0); floor.rotation.x = -Math.PI / 2; cozy.add(floor);
  const wallTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#7a5236'; x.fillRect(0, 0, w, h); x.fillStyle = '#714b31'; for (let i = 0; i < w; i += 32) x.fillRect(i, 0, 14, h); }, [8, 2]);
  const wallM = std(0xffffff, { map: wallTex }), wainM = std(0x4a2a14);
  const wall = (w, x, z, ry) => { const g = new THREE.Group(); g.add(mesh(new THREE.PlaneGeometry(w, 4), wallM, 0, 2, 0, false)); g.add(mesh(new THREE.BoxGeometry(w, 1, 0.06), wainM, 0, 0.5, 0.03)); g.add(mesh(new THREE.BoxGeometry(w, 0.06, 0.1), std(0x3a2010), 0, 1.02, 0.05)); g.position.set(x, 0, z); g.rotation.y = ry; cozy.add(g); };
  wall(9, 0, -3.6, 0); wall(9, -4, 0, Math.PI / 2); wall(9, 4, 0, -Math.PI / 2);
  // window with dusk sky
  const sky = canvasTex(256, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a2a5a'); gr.addColorStop(0.55, '#ff9a5a'); gr.addColorStop(1, '#ffd98a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#2a1a30'; for (let i = 0; i < 9; i++) { const bw = 20 + (i * 37) % 30, bh = 30 + (i * 53) % 70; x.fillRect(i * 29, h - bh, bw, bh); } });
  const win = new THREE.Group(); win.add(mesh(new THREE.PlaneGeometry(1.4, 1.3), new THREE.MeshBasicMaterial({ map: sky }), 0, 0, 0.01, false));
  const frM = std(0x3a2010); [[0, 0.68, 1.55, 0.1], [0, -0.68, 1.55, 0.14], [0.73, 0, 0.1, 1.45], [-0.73, 0, 0.1, 1.45], [0, 0, 0.05, 1.3], [0, 0, 1.4, 0.05]].forEach(([x, y, w, h]) => win.add(mesh(new THREE.BoxGeometry(w, h, 0.1), frM, x, y, 0.05)));
  win.position.set(-1.6, 2.15, -3.58); cozy.add(win);
  // bookshelf
  const shelf = new THREE.Group(); const wood = std(0x4a2a14);
  shelf.add(mesh(new THREE.BoxGeometry(1.6, 2.2, 0.05), wood, 0, 1.1, -0.18));
  [0.02, 0.55, 1.1, 1.65, 2.18].forEach(y => shelf.add(mesh(new THREE.BoxGeometry(1.6, 0.04, 0.38), wood, 0, y, 0)));
  [-0.8, 0.8].forEach(x => shelf.add(mesh(new THREE.BoxGeometry(0.05, 2.2, 0.38), wood, x, 1.1, 0)));
  const bookC = [0x8c2a2a, 0x2a5a8c, 0x3a7a3a, 0xc9a040, 0x6a3a7a, 0x9a5a2a];
  [0.06, 0.59, 1.14, 1.69].forEach((y, r) => { let x = -0.75; while (x < 0.7) { const w = 0.05 + ((x * 97 + r) % 0.04 + 0.04) * 0.6, h = 0.3 + ((x * 31 + r * 7) % 0.15); if ((x * 13 + r) % 0.5 < 0.06) { x += 0.12; continue; } const b = mesh(new THREE.BoxGeometry(w, h, 0.26), bookC[Math.floor(Math.abs(x * 50 + r * 3)) % bookC.length], x + w / 2, y + h / 2, 0); shelf.add(b); x += w + 0.005; } });
  shelf.position.set(2.2, 0, -3.35); cozy.add(shelf);
  // picture frames on left wall
  [[-3.97, 2.2, -1.2, '#c96a3a'], [-3.97, 1.9, 0.6, '#3a6a8a']].forEach(([x, y, z, c]) => { const art = canvasTex(128, 96, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(w * 0.7, h * 0.35, 14, 0, 7); g.fill(); g.fillStyle = '#2a1a10'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.4, h * 0.4); g.lineTo(w, h); g.fill(); });
    const f = new THREE.Group(); f.add(mesh(new THREE.BoxGeometry(0.9, 0.7, 0.04), std(0x3a2010))); f.add(mesh(new THREE.PlaneGeometry(0.78, 0.58), std(0xffffff, { map: art }), 0, 0, 0.025, false)); f.position.set(x, y, z); f.rotation.y = Math.PI / 2; cozy.add(f); });
  // plant
  const plant = new THREE.Group(); plant.add(mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.4, 16), 0x9a4a2a, 0, 0.2, 0));
  for (let i = 0; i < 9; i++) { const l = mesh(new THREE.ConeGeometry(0.09, 0.7, 6), 0x3a7a3a, 0, 0.65, 0); l.rotation.set(Math.sin(i * 2.1) * 0.6, i, Math.cos(i * 1.7) * 0.6); plant.add(l); }
  plant.position.set(-3.3, 0, -3.0); cozy.add(plant);
  // rug
  const rug = mesh(new THREE.CircleGeometry(2.4, 48), std(0x6a1f24), 0, 0.005, 0); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.25, 1, 1); cozy.add(rug);
  // hanging lamp
  cozy.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.3, 6), 0x111111, 0, 3.4, 0, false));
  const shade = mesh(new THREE.ConeGeometry(0.32, 0.26, 24, 1, true), std(0x2a4a2a, { side: THREE.DoubleSide, metalness: 0.3 }), 0, 2.72, 0, false); cozy.add(shade);
  cozy.add(mesh(new THREE.SphereGeometry(0.07, 16, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), 0, 2.64, 0, false));

  // ---------- table ----------
  const felt = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#2f7a4f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { x.fillStyle = Math.random() < 0.5 ? '#2a6f48' : '#348354'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [3, 3]);
  const top = mesh(new THREE.CylinderGeometry(1, 1, 0.05, 64), std(0xffffff, { map: felt, roughness: 1 }), 0, TY - 0.025, 0); top.scale.set(1.35, 1, 0.95); cozy.add(top);
  const rim = mesh(new THREE.TorusGeometry(1, 0.06, 12, 64), std(0x6b3d1f, { roughness: 0.5 }), 0, TY, 0); rim.rotation.x = Math.PI / 2; rim.scale.set(1.35, 0.95, 1); cozy.add(rim);
  cozy.add(mesh(new THREE.CylinderGeometry(0.12, 0.3, TY - 0.05, 16), 0x4a2a14, 0, (TY - 0.05) / 2, 0));
  // candles
  [[0.95, -0.45], [-0.95, -0.45]].forEach(([x, z]) => { cozy.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 12), 0xf4ead0, x, TY + 0.08, z)); cozy.add(mesh(new THREE.SphereGeometry(0.018, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffb040 }), x, TY + 0.18, z, false)); });

  // ---------- seats (view index: 0 me, 1 left, 2 across, 3 right) ----------
  const SEAT = [[0, 1.3], [-1.62, -0.15], [0, -1.32], [1.62, -0.15]];
  const SPOT = [[0, 0.32], [-0.48, -0.05], [0, -0.45], [0.48, -0.05]];
  const COLS = [0x3b6ea5, 0xc0562b, 0x3b6ea5, 0x7a4fa0], HATS = ['', 'top', 'beanie', 'wizard'];
  const mkBack = (bg, stripe, edge) => canvasTex(256, 360, (x, w, h) => { x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, w, h, 22); x.fill(); x.strokeStyle = stripe; x.lineWidth = 8; for (let i = -h; i < w + h; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); } x.strokeStyle = edge; x.lineWidth = 10; x.beginPath(); x.roundRect(14, 14, w - 28, h - 28, 14); x.stroke(); });
  const backs = { cozy: mkBack('#7a1f2b', '#a8323f', '#e8b04a'), arcade: mkBack('#2ec4b6', '#5fd8cc', '#111111') }; const back = () => backs[theme()];

  // ---------- arcade (Cube Slam-style) environment ----------
  const arc = new THREE.Group(); scene.add(arc);
  const flat = c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 1 });
  const PAL = [0xff5a5f, 0x2ec4b6, 0xffd23f, 0x7b5cff, 0x3a86ff, 0xff9f1c];
  const skyArc = canvasTex(16, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a9dcff'); g.addColorStop(0.6, '#e8f4fb'); g.addColorStop(1, '#fff3dc'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  arc.add(new THREE.HemisphereLight(0xffffff, 0xb8c6db, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(2.5, 6, 3.5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); sun.shadow.bias = -0.0006; arc.add(sun, sun.target);
  const aFloor = mesh(new THREE.PlaneGeometry(60, 60), flat(0xf1f4f8), 0, 0, 0); aFloor.rotation.x = -Math.PI / 2; arc.add(aFloor);
  const grid = new THREE.GridHelper(60, 60, 0xc5d2e0, 0xdae3ee); grid.position.y = 0.003; arc.add(grid);
  const pad = mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.04, 8), flat(0xffc2d1), 0, 0.02, 0); pad.scale.set(1.2, 1, 1); arc.add(pad);
  // skyline of blocks behind
  for (let i = 0; i < 22; i++) { const w = 0.8 + (i * 37 % 10) / 8, h = 1.2 + (i * 53 % 25) / 7;
    arc.add(mesh(new THREE.BoxGeometry(w, h, 0.6), flat(PAL[i % PAL.length]), -13 + i * 1.25, h / 2, -12 - (i % 3) * 0.9)); }
  // floating cubes
  const arcFloat = [];
  [[-3.2, 2.4, -2.5], [3.4, 2.9, -2.2], [-2.2, 3.4, -4.2], [2.5, 1.7, -3.6], [0.9, 3.6, -4.8], [-4.2, 1.4, -1.0], [4.4, 1.9, -0.4], [-1.2, 2.9, -3.2], [3.9, 3.6, -4.5]].forEach(([x, y, z], i) => {
    const sz = 0.22 + (i % 4) * 0.1; const c = mesh(new THREE.BoxGeometry(sz, sz, sz), flat(PAL[i % PAL.length]), x, y, z); c.userData.y = y; arcFloat.push(c); arc.add(c); });
  // octagon table
  const aTop = mesh(new THREE.CylinderGeometry(1, 1, 0.07, 8), flat(0x2ec4b6), 0, TY - 0.035, 0); aTop.scale.set(1.35, 1, 0.95); aTop.rotation.y = Math.PI / 8; arc.add(aTop);
  const aRim = mesh(new THREE.CylinderGeometry(1.07, 1.07, 0.09, 8), flat(0xffffff), 0, TY - 0.06, 0); aRim.scale.set(1.35, 1, 0.95); aRim.rotation.y = Math.PI / 8; arc.add(aRim);
  arc.add(mesh(new THREE.BoxGeometry(0.55, TY - 0.1, 0.55), flat(0xffd23f), 0, (TY - 0.1) / 2, 0));

  function makeArcAvatar(vi) {
    const g = new THREE.Group(), kind = ['', 'bear', 'robot', 'fox'][vi], col = [0, 0xff5a5f, 0x3a86ff, 0x7b5cff][vi];
    g.add(mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.48, 6), flat(0xffffff), 0, 0.24, -0.05));
    g.add(mesh(new THREE.CylinderGeometry(0.18, 0.27, 0.6, 6), flat(col), 0, 0.78, 0));
    const body = g.children[1];
    const head = new THREE.Group(); head.position.set(0, 1.34, 0); g.add(head);
    const eye = (x, y, z) => head.add(mesh(new THREE.BoxGeometry(0.045, 0.06, 0.02), flat(0x111111), x, y, z, false));
    if (kind === 'bear') {
      head.add(mesh(new THREE.IcosahedronGeometry(0.22, 1), flat(0x9b6a45)));
      [-1, 1].forEach(s => head.add(mesh(new THREE.IcosahedronGeometry(0.075, 0), flat(0x9b6a45), s * 0.16, 0.16, 0)));
      head.add(mesh(new THREE.IcosahedronGeometry(0.09, 0), flat(0xe8c9a0), 0, -0.06, 0.17)); head.add(mesh(new THREE.BoxGeometry(0.06, 0.04, 0.03), flat(0x111111), 0, -0.03, 0.25, false));
      eye(-0.08, 0.05, 0.2); eye(0.08, 0.05, 0.2);
    } else if (kind === 'robot') {
      head.add(mesh(new THREE.BoxGeometry(0.36, 0.3, 0.3), flat(0xe3e8ef)));
      head.add(mesh(new THREE.BoxGeometry(0.28, 0.1, 0.02), flat(0x111111), 0, 0.03, 0.155, false));
      [-1, 1].forEach(s => head.add(mesh(new THREE.BoxGeometry(0.05, 0.04, 0.02), new THREE.MeshBasicMaterial({ color: 0x5ff2e6 }), s * 0.07, 0.03, 0.168, false)));
      head.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 6), flat(0x555555), 0, 0.22, 0)); head.add(mesh(new THREE.IcosahedronGeometry(0.04, 0), flat(0xff5a5f), 0, 0.3, 0));
    } else {
      head.add(mesh(new THREE.IcosahedronGeometry(0.2, 1), flat(0xff8c42)));
      [-1, 1].forEach(s => { const e = mesh(new THREE.ConeGeometry(0.075, 0.18, 4), flat(0xff8c42), s * 0.12, 0.2, 0); e.rotation.z = -s * 0.25; head.add(e); });
      const sn = mesh(new THREE.ConeGeometry(0.085, 0.17, 4), flat(0xffffff), 0, -0.05, 0.2); sn.rotation.x = Math.PI / 2; head.add(sn);
      head.add(mesh(new THREE.BoxGeometry(0.04, 0.035, 0.03), flat(0x111111), 0, -0.05, 0.29, false));
      eye(-0.075, 0.05, 0.18); eye(0.075, 0.05, 0.18);
    }
    [-1, 1].forEach(s => { const a = mesh(new THREE.BoxGeometry(0.09, 0.09, 0.36), flat(col), s * 0.2, 1.0, 0.14); a.rotation.x = 0.5; g.add(a); g.add(mesh(new THREE.IcosahedronGeometry(0.06, 0), flat(0xffffff), s * 0.13, 0.94, 0.3)); });
    const fan = new THREE.Group(); fan.position.set(0, 1.07, 0.33); fan.rotation.x = -0.35; g.add(fan);
    const [x, z] = SEAT[vi]; g.position.set(x, 0, z); g.lookAt(0, 0, 0);
    g.userData = { head, body, fan, n: -1, bounce: 0, back: backs.arcade }; scene.add(g); return g;
  }
  const sets = { cozy: [null], arcade: [null] }; const AV = () => sets[theme()];
  function makeAvatar(vi) {
    const g = new THREE.Group(), col = COLS[vi], skin = 0xe8b48a;
    g.add(mesh(new THREE.BoxGeometry(0.55, 0.06, 0.5), 0x4a2a14, 0, 0.48, -0.05)); // chair seat
    g.add(mesh(new THREE.BoxGeometry(0.55, 0.75, 0.06), 0x4a2a14, 0, 0.85, -0.3));  // chair back
    [[-0.24, -0.26], [0.24, -0.26], [-0.24, 0.16], [0.24, 0.16]].forEach(([x, z]) => g.add(mesh(new THREE.BoxGeometry(0.05, 0.48, 0.05), 0x3a2010, x, 0.24, z)));
    const body = mesh(new THREE.CylinderGeometry(0.19, 0.27, 0.62, 18), col, 0, 0.84, 0); g.add(body);
    const head = new THREE.Group(); head.position.set(0, 1.36, 0); g.add(head);
    head.add(mesh(new THREE.SphereGeometry(0.2, 28, 20), std(skin, { roughness: 0.6 })));
    [-1, 1].forEach(s => { head.add(mesh(new THREE.SphereGeometry(0.028, 12, 8), 0x1a1a1a, s * 0.07, 0.03, 0.175, false)); head.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), std(0xe88a8a, { transparent: true, opacity: 0.7 }), s * 0.12, -0.04, 0.15, false)); });
    head.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), std(0xd89a70), 0, -0.01, 0.2, false));
    const hat = HATS[vi];
    if (hat === 'top') { head.add(mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 24), 0x1a1a1a, 0, 0.16, 0)); head.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 24), 0x1a1a1a, 0, 0.28, 0)); head.add(mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.04, 24), 0x8c2a2a, 0, 0.2, 0)); }
    if (hat === 'beanie') { head.add(mesh(new THREE.SphereGeometry(0.205, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.1), 0xc9a040, 0, 0.04, 0)); head.add(mesh(new THREE.SphereGeometry(0.06, 12, 8), 0xf4ead0, 0, 0.25, 0)); }
    if (hat === 'wizard') { head.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 24), 0x3a2a6a, 0, 0.13, 0)); const c = mesh(new THREE.ConeGeometry(0.17, 0.45, 24), 0x3a2a6a, 0, 0.36, 0); c.rotation.z = 0.15; head.add(c); }
    // arms reaching forward to hold cards
    [-1, 1].forEach(s => { const a = mesh(new THREE.CapsuleGeometry(0.05, 0.3, 4, 8), col, s * 0.2, 1.0, 0.14); a.rotation.x = -1.1; a.rotation.z = s * -0.3; g.add(a); g.add(mesh(new THREE.SphereGeometry(0.055, 10, 8), skin, s * 0.12, 0.98, 0.3)); });
    const fan = new THREE.Group(); fan.position.set(0, 1.07, 0.33); fan.rotation.x = -0.35; g.add(fan);
    const [x, z] = SEAT[vi]; g.position.set(x, 0, z); g.lookAt(0, 0, 0);
    g.userData = { head, body, fan, n: -1, bounce: 0, back: backs.cozy }; scene.add(g); return g;
  }
  for (let i = 1; i <= 3; i++) { sets.cozy.push(makeAvatar(i)); sets.arcade.push(makeArcAvatar(i)); }
  function setFan(av, n) {
    if (av.userData.n === n) return; av.userData.n = n; const f = av.userData.fan; f.clear();
    for (let i = 0; i < n; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.17), new THREE.MeshStandardMaterial({ map: av.userData.back, side: THREE.DoubleSide })); const a = (i - (n - 1) / 2) * 0.22; p.position.set(Math.sin(a) * 0.12, Math.cos(a) * 0.12 - 0.12, i * 0.002); p.rotation.z = -a; p.castShadow = true; f.add(p); }
  }

  // ---------- cards ----------
  const texCache = {};
  function faceTex(c) {
    const k = c.r + c.s; if (texCache[k]) return texCache[k];
    return texCache[k] = canvasTex(256, 360, (x, w, h) => {
      const red = 'HD'.includes(c.s); x.fillStyle = '#fbf6e9'; x.beginPath(); x.roundRect(0, 0, w, h, 22); x.fill();
      x.strokeStyle = '#0002'; x.lineWidth = 4; x.stroke();
      x.fillStyle = red ? '#c9302c' : '#222'; x.textBaseline = 'top'; x.font = 'bold 96px system-ui,sans-serif'; x.fillText(c.r, 16, 8);
      x.font = '72px system-ui,sans-serif'; x.fillText(SYM[c.s], 20, 104);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '200px system-ui,sans-serif'; x.fillText(SYM[c.s], 150, 250);
    });
  }
  const edgeM = std(0xf4eedc);
  function cardMesh(c) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.004, 0.28), [edgeM, edgeM, std(0xffffff, { map: faceTex(c), roughness: 0.6 }), std(0xffffff, { map: back() }), edgeM, edgeM]);
    m.castShadow = m.receiveShadow = true; scene.add(m); return m;
  }
  // tweens
  const tweens = []; const now = () => performance.now();
  function tween(o, p1, rotY, dur, arc, done) { tweens.push({ o, p0: o.position.clone(), p1, q0: o.quaternion.clone(), q1: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)), t0: now(), dur, arc, done }); }
  function stepTweens() {
    const t = now();
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i], k = Math.min(1, (t - w.t0) / w.dur), e = 1 - Math.pow(1 - k, 3);
      w.o.position.lerpVectors(w.p0, w.p1, e); w.o.position.y += Math.sin(Math.PI * k) * w.arc; w.o.quaternion.slerpQuaternions(w.q0, w.q1, e);
      if (k === 1) { tweens.splice(i, 1); w.done && w.done(); } }
  }
  const handOrigin = vi => vi === 0 ? new THREE.Vector3(0, 1.1, 1.2) : AV()[vi].localToWorld(new THREE.Vector3(0, 1.07, 0.33));
  const spotV = (vi, y = TY + 0.004) => new THREE.Vector3(SPOT[vi][0], y, SPOT[vi][1]);

  // table props: upcard, kitty, dealer chip, turn ring, score cards
  let upMesh = null, upKey = '';
  const kitty = new THREE.Group(); for (let i = 0; i < 3; i++) { const k = cardMesh({ r: '9', s: 'S' }); k.rotation.x = Math.PI; k.position.set(0.02 * i, TY + 0.003 + i * 0.004, 0.03 * i); scene.remove(k); kitty.add(k); } kitty.position.set(-0.12, 0, -0.02); scene.add(kitty);
  const chipTex = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#e8b04a'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a1a12'; x.font = 'bold 84px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('D', 64, 68); });
  const chip = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.016, 28), [std(0xc9902a), std(0xffffff, { map: chipTex }), std(0xc9902a)], 0, TY + 0.008, 0); scene.add(chip);
  const ring = mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffd35c }), 0, TY + 0.006, 0, false); ring.rotation.x = Math.PI / 2; scene.add(ring);
  function trackDraw(x, w, h, rank, red, lit, n) {
    x.fillStyle = '#fbf6e9'; x.beginPath(); x.roundRect(0, 0, w, h, 18); x.fill(); const col = red ? '#c9302c' : '#222';
    x.fillStyle = col; x.font = 'bold 64px system-ui,sans-serif'; x.textBaseline = 'top'; x.fillText(rank + (red ? '♥' : '♠'), 14, 10);
    for (let i = 0; i < n; i++) { x.globalAlpha = i < lit ? 1 : 0.22; x.beginPath(); x.arc(w / 2, 120 + i * 70, 26, 0, 7); x.fill(); } x.globalAlpha = 1;
  }
  const trackers = [0, 1].map(team => {
    const red = team === 0, g = new THREE.Group(), cards = [2, 3].map((rank, j) => { const tex = canvasTex(200, 330, () => {}); const m = mesh(new THREE.BoxGeometry(0.16, 0.003, 0.26), [edgeM, edgeM, std(0xffffff, { map: tex }), std(0xffffff, { map: backs.arcade }), edgeM, edgeM], j * 0.07, TY + 0.003 + j * 0.003, j * 0.04); g.add(m); return { tex, rank, m }; });
    g.position.set(team === 0 ? 0.62 : -0.66, 0, team === 0 ? 0.42 : -0.48); g.rotation.y = team === 0 ? -0.3 : 2.8; g.visible = false; scene.add(g); return { red, cards, score: -1, g };
  });
  function setScore(team, score) {
    const T = trackers[team]; T.g.visible = true; if (T.score === score) return; T.score = score;
    const lap2 = score > 5, n = lap2 ? score - 5 : score;
    T.cards.forEach(({ tex, rank }, j) => { const c = tex.userData.c, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); trackDraw(x, c.width, c.height, rank, T.red, Math.max(0, Math.min(rank, n - (j ? 2 : 0))), rank); tex.needsUpdate = true; });
    T.g.rotation.y = (team === 0 ? -0.3 : 2.8) + (lap2 ? Math.PI / 2 : 0);
  }

  // ---------- sync with game state ----------
  const trickMeshes = new Map(); let turnV = 0, lastTrump = null;
  function sync(S) {
    if (!S) return;
    const busyNow = typeof busy !== 'undefined' && busy;
    for (let vi = 1; vi <= 3; vi++) { const s = (vi + MY) % 4, out = S.sitOut === s; for (const set of [sets.cozy, sets.arcade]) { setFan(set[vi], out ? 0 : S.hands[s].length); set[vi].userData.out = out; } const av = AV()[vi];
      if (bub[s] && !av.userData.saying) av.userData.bounce = 1; av.userData.saying = !!bub[s]; }
    turnV = v(S.turn);
    ring.visible = S.phase !== 'gameOver' && !busyNow && !pending; const sp = spotV(turnV); ring.position.set(sp.x * 1.75, TY + 0.006, sp.z * 1.9);
    const dv = v(S.dealer), ds = spotV(dv); chip.position.set(ds.x * 1.6 + (dv % 2 ? 0 : 0.28), TY + 0.008, ds.z * 1.75 + (dv % 2 ? 0.25 : 0));
    // upcard + kitty
    const bidding = S.phase === 'bid1' || S.phase === 'bid2';
    kitty.visible = bidding;
    const key = bidding ? S.phase + S.upcard.r + S.upcard.s : '';
    if (key !== upKey) { upKey = key; if (upMesh) { scene.remove(upMesh); upMesh = null; }
      if (bidding) { upMesh = cardMesh(S.upcard); upMesh.position.set(0.16, TY + 0.02, 0.02); upMesh.rotation.set(S.phase === 'bid1' ? 0 : Math.PI, 0.1, 0); } }
    // trick cards
    if (S.trump) lastTrump = S.trump;
    const want = new Set();
    for (const p of S.trick) { const k = p.seat + p.card.r + p.card.s; want.add(k);
      if (!trickMeshes.has(k)) { const m = cardMesh(p.card), vi = v(p.seat); m.position.copy(handOrigin(vi)); m.rotation.set(0, vi * 0.6, 0);
        trickMeshes.set(k, { m, seat: p.seat, card: p.card }); tween(m, spotV(vi, TY + 0.004 + trickMeshes.size * 0.004), (Math.random() - 0.5) * 0.5, 380, 0.15); } }
    const gone = [...trickMeshes.entries()].filter(([k]) => !want.has(k));
    if (gone.length) { const t = lastTrump, led = effSuit(gone[0][1].card, t);
      const w = gone.reduce((b, g) => (t && power(g[1].card, t, led) > power(b[1].card, t, led) ? g : b))[1].seat;
      const dest = spotV(v(w)).multiplyScalar(2.4); dest.y = TY + 0.01;
      gone.forEach(([k, o]) => { trickMeshes.delete(k); tween(o.m, dest.clone(), 0, 450, 0.05, () => scene.remove(o.m)); }); }
    const sc = (pending || S).scores; setScore(0, sc[0]); setScore(1, sc[1]);
  }

  // ---------- labels / camera / loop ----------
  let mx = 0, my = 0; addEventListener('mousemove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; });
  function pos(vi) { if (vi === 0) return [50, 74]; const p = AV()[vi].localToWorld(new THREE.Vector3(0, 1.66, 0)).project(cam); return [(p.x + 1) * 50, (1 - p.y) * 50]; }
  function resize() { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 74 : 54; cam.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  const tmpQ = new THREE.Quaternion();
  function frame() {
    requestAnimationFrame(frame);
    if (cfg.view !== '3d' || cfg.theme === 'pixel' || cfg.theme === 'felt' || cfg.theme === 'desk') return;
    if (theme() !== curTheme) applyTheme();
    const t = now() / 1000;
    arcFloat.forEach((c, i) => { c.rotation.x += 0.003 + i * 0.0002; c.rotation.y += 0.004; c.position.y = c.userData.y + Math.sin(t * 0.6 + i) * 0.12; });
    cam.position.set(camBase.x + mx * 0.08, camBase.y - my * 0.05, camBase.z); cam.lookAt(look);
    candle.intensity = 1.1 + Math.sin(t * 13) * 0.15 + Math.sin(t * 7.3) * 0.1;
    for (let vi = 1; vi <= 3; vi++) { const a = AV()[vi], u = a.userData;
      u.body.scale.y = 1 + Math.sin(t * 1.8 + vi) * 0.015; u.bounce = Math.max(0, u.bounce - 0.03);
      a.position.y = Math.abs(Math.sin(u.bounce * Math.PI * 2)) * 0.06 * u.bounce - (u.out ? 0.05 : 0);
      a.rotation.x = u.out ? -0.12 : 0;
      const target = turnV === vi ? new THREE.Vector3(0, TY, 0) : turnV === 0 ? cam.position.clone() : AV()[turnV].localToWorld(new THREE.Vector3(0, 1.36, 0));
      tmpQ.copy(u.head.quaternion); u.head.lookAt(target); const q = u.head.quaternion.clone(); u.head.quaternion.copy(tmpQ).slerp(q, 0.06); }
    stepTweens(); renderer.render(scene, cam);
    document.querySelectorAll('.seat[data-v]').forEach(el => { const p = pos(+el.dataset.v); el.style.left = p[0] + '%'; el.style.top = p[1] + '%'; });
  }
  let curTheme = '';
  function applyTheme() {
    curTheme = theme(); const arcade = curTheme === 'arcade';
    cozy.visible = !arcade; arc.visible = arcade;
    for (let i = 1; i <= 3; i++) { sets.cozy[i].visible = !arcade; sets.arcade[i].visible = arcade; }
    scene.background = arcade ? skyArc : new THREE.Color(0x1c110b);
    scene.fog = arcade ? new THREE.Fog(0xe8f4fb, 9, 26) : new THREE.Fog(0x1c110b, 7, 15);
    renderer.toneMappingExposure = arcade ? 0.95 : 1.0;
    kitty.children.forEach(k => { k.material[3] = std(0xffffff, { map: back() }); });
  }
  applyTheme(); frame();
  return { sync, pos, renderer };
})();
if (typeof render === 'function') render();
