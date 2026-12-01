/* 3D pizza on a wooden board, built with three.js r149 (UMD build, global THREE).
   Exposes window.Pizza3D.create(host, options) -> { update(state), celebrate() } or null. */
(function () {
  'use strict';

  const R = 2.1;                 // pizza radius in scene units for the 35 cm size
  const BOARD_R = 2.55;
  const MAX_CM = 35;

  const BASE_LOOK = {
    thin:    { dough: 0.06, tube: 0.075, color: '#E8B46C', spots: 0.55 },
    classic: { dough: 0.09, tube: 0.18,  color: '#DFA35A', spots: 0.35 },
    whole:   { dough: 0.09, tube: 0.15,  color: '#A8703C', spots: 0.2, bran: true }
  };

  /* ---------- small utils ---------- */
  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function easeOutBounce(x) {
    const n1 = 7.5625, d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
    return n1 * (x -= 2.625 / d1) * x + 0.984375;
  }
  const easeInCubic = (x) => x * x * x;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));

  function canvasTexture(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  /* ---------- textures ---------- */
  function woodTexture() {
    return canvasTexture(1024, 1024, (g, w, h) => {
      g.fillStyle = '#9A6434'; g.fillRect(0, 0, w, h);
      const r = rng(7);
      for (let i = 0; i < 140; i++) { // planks grain
        const y = r() * h;
        g.strokeStyle = r() > 0.5 ? 'rgba(70,38,16,' + (0.08 + r() * 0.18) + ')' : 'rgba(214,160,104,' + (0.05 + r() * 0.12) + ')';
        g.lineWidth = 1 + r() * 4;
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.006 + i) * 6 + (r() - 0.5) * 2);
        g.stroke();
      }
      g.fillStyle = 'rgba(60,30,12,.5)'; // plank seams
      [256, 512, 768].forEach((y) => g.fillRect(0, y - 1, w, 3));
      // worn ring in the middle where pizzas sit
      const grad = g.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.5);
      grad.addColorStop(0, 'rgba(255,220,170,.10)'); grad.addColorStop(1, 'rgba(40,20,8,.35)');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
    });
  }

  function crustTexture(look, seed) {
    return canvasTexture(1024, 128, (g, w, h) => {
      g.fillStyle = look.color; g.fillRect(0, 0, w, h);
      const r = rng(seed);
      // lighter flour dust
      for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(255,240,210,' + r() * 0.12 + ')'; g.fillRect(r() * w, r() * h, 2, 2); }
      if (look.bran) for (let i = 0; i < 1400; i++) { g.fillStyle = 'rgba(90,50,20,' + (0.2 + r() * 0.4) + ')'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 1 + r() * 2); }
      // leopard char spots
      const n = Math.round(260 * look.spots);
      for (let i = 0; i < n; i++) {
        const x = r() * w, y = r() * h, rad = 2 + r() * 9;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, 'rgba(48,22,8,.85)'); gr.addColorStop(1, 'rgba(90,45,15,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
      }
    });
  }

  function sauceTexture() {
    return canvasTexture(1024, 1024, (g, w, h) => {
      const r = rng(11), cx = w / 2, cy = h / 2;
      g.clearRect(0, 0, w, h);
      // uneven sauce outline
      g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) {
        const rad = w * 0.47 + Math.sin(a * 5) * 6 + Math.sin(a * 13 + 1) * 5 + (r() - 0.5) * 6;
        const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
        if (a === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
      const base = g.createRadialGradient(cx, cy, 0, cx, cy, w * 0.5);
      base.addColorStop(0, '#C9341C'); base.addColorStop(0.85, '#B92D17'); base.addColorStop(1, '#9E2412');
      g.fillStyle = base; g.fill();
      g.save(); g.clip();
      for (let i = 0; i < 380; i++) { // tomato pulp and herbs
        const x = r() * w, y = r() * h, rad = 3 + r() * 16;
        g.fillStyle = r() > 0.5 ? 'rgba(230,80,45,' + r() * 0.35 + ')' : 'rgba(120,22,10,' + r() * 0.3 + ')';
        g.beginPath(); g.ellipse(x, y, rad, rad * (0.5 + r() * 0.5), r() * 3, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 220; i++) { g.fillStyle = 'rgba(40,70,25,' + (0.4 + r() * 0.4) + ')'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 1.5); }
      g.restore();
    });
  }

  function pepperoniTexture() {
    return canvasTexture(256, 256, (g, w) => {
      const r = rng(3), c = w / 2;
      const gr = g.createRadialGradient(c, c, 0, c, c, c);
      gr.addColorStop(0, '#C23A22'); gr.addColorStop(0.82, '#A82B18'); gr.addColorStop(1, '#6E170B');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
      for (let i = 0; i < 46; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * c * 0.8;
        g.fillStyle = 'rgba(245,200,180,' + (0.35 + r() * 0.4) + ')';
        g.beginPath(); g.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, 2 + r() * 5, 0, Math.PI * 2); g.fill();
      }
    });
  }

  function baconTexture() {
    return canvasTexture(256, 64, (g, w, h) => {
      const rows = [['#C0574A', 0.3], ['#F3D6C4', 0.18], ['#D46C5D', 0.22], ['#F6E0CF', 0.12], ['#B44B3F', 0.18]];
      let y = 0;
      rows.forEach(([col, part]) => { g.fillStyle = col; g.fillRect(0, y, w, h * part + 1); y += h * part; });
      const r = rng(5);
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(90,25,15,' + r() * 0.3 + ')'; g.fillRect(r() * w, r() * h, 6 + r() * 20, 1); }
    });
  }

  function tomatoCutTexture() {
    return canvasTexture(128, 128, (g, w) => {
      const c = w / 2;
      g.fillStyle = '#D9341E'; g.beginPath(); g.arc(c, c, c, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#F0705A'; g.beginPath(); g.arc(c, c, c * 0.82, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#F7A07E';
      for (let i = 0; i < 3; i++) { // seed chambers
        const a = i * Math.PI * 2 / 3;
        g.beginPath(); g.ellipse(c + Math.cos(a) * c * 0.42, c + Math.sin(a) * c * 0.42, c * 0.28, c * 0.18, a, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#F3E3A8';
      for (let i = 0; i < 12; i++) { const a = i * 0.52; g.beginPath(); g.arc(c + Math.cos(a) * c * 0.45, c + Math.sin(a) * c * 0.45, 3, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#E95B44'; g.beginPath(); g.arc(c, c, c * 0.16, 0, Math.PI * 2); g.fill();
    });
  }

  function mozzarellaTexture() {
    return canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#FBEFD2'; g.fillRect(0, 0, w, h);
      const r = rng(21);
      for (let i = 0; i < 70; i++) { // golden blisters, drawn tileable
        const x = r() * w, y = r() * h, rad = 3 + r() * 12;
        for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
          const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
          gr.addColorStop(0, 'rgba(206,140,52,' + (0.25 + r() * 0.35) + ')'); gr.addColorStop(1, 'rgba(230,180,90,0)');
          g.fillStyle = gr; g.beginPath(); g.arc(x + dx, y + dy, rad, 0, Math.PI * 2); g.fill();
        }
      }
    });
  }

  function puffTexture() {
    return canvasTexture(64, 64, (g, w) => {
      const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    });
  }

  /* ---------- topping kinds: geometry + materials + layout ---------- */
  function std(color, extra) { return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.6, metalness: 0 }, extra || {})); }

  function buildKinds() {
    const kinds = {};

    kinds.mozzarella = { count: 9, gap: 0.55, lift: -0.012, make() {
      // soft melted blobs: irregular outline, rounded by the extrude bevel
      const tex = mozzarellaTexture();
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2.2, 2.2);
      const top = std('#ffffff', { map: tex, roughness: 0.4 });
      const side = std('#F6E7C4', { roughness: 0.45 });
      const r0 = rng(99);
      const geos = [0, 1, 2].map(() => {
        const s = new THREE.Shape();
        const n = 14, base = 0.2;
        for (let i = 0; i <= n; i++) {
          const a = i / n * Math.PI * 2;
          const rad = base * (0.8 + r0() * 0.4);
          const x = Math.cos(a) * rad, y = Math.sin(a) * rad * 0.85;
          if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
        }
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.05, bevelSegments: 4, curveSegments: 6 });
        g.rotateX(-Math.PI / 2);
        return g;
      });
      return (r) => { const m = new THREE.Mesh(geos[Math.floor(r() * 3)], [top, side]); m.scale.setScalar(0.85 + r() * 0.35); return m; };
    } };

    kinds.parmesan = { count: 26, gap: 0.2, lift: 0.03, make() {
      const geo = new THREE.BoxGeometry(0.12, 0.022, 0.06);
      const mat = std('#F1DC9B', { roughness: 0.75 });
      return (r) => { const m = new THREE.Mesh(geo, mat); m.rotation.set((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4); m.scale.setScalar(0.8 + r() * 0.5); return m; };
    } };

    kinds.pepperoni = { count: 10, gap: 0.44, lift: 0.035, make() {
      const geo = new THREE.CylinderGeometry(0.23, 0.22, 0.04, 36);
      const top = std('#ffffff', { map: pepperoniTexture(), roughness: 0.38 });
      const side = std('#7E1C0E', { roughness: 0.5 });
      return (r) => { const m = new THREE.Mesh(geo, [side, top, side]); m.rotation.set((r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12); m.scale.setScalar(0.9 + r() * 0.2); return m; };
    } };

    kinds.bacon = { count: 7, gap: 0.52, lift: 0.04, make() {
      const geo = new THREE.PlaneGeometry(0.64, 0.15, 24, 1);
      geo.rotateX(-Math.PI / 2);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 17) * 0.024);
      geo.computeVertexNormals();
      const mat = std('#ffffff', { map: baconTexture(), roughness: 0.5, side: THREE.DoubleSide });
      return () => new THREE.Mesh(geo, mat);
    } };

    kinds.chicken = { count: 11, gap: 0.32, lift: 0.03, make() {
      const geo = new THREE.DodecahedronGeometry(0.11, 1);
      const mats = [std('#D6A066', { roughness: 0.8 }), std('#C08548', { roughness: 0.8 })];
      return (r) => { const m = new THREE.Mesh(geo, mats[r() > 0.5 ? 1 : 0]); m.scale.set(1.3 + r() * 0.3, 0.5, 0.85 + r() * 0.2); return m; };
    } };

    kinds.mushroom = { count: 9, gap: 0.4, lift: 0.0, make() {
      const s = new THREE.Shape();
      s.moveTo(-0.055, -0.17); s.lineTo(0.055, -0.17);
      s.quadraticCurveTo(0.05, -0.05, 0.075, 0); s.lineTo(0.2, 0);
      s.absarc(0, 0, 0.2, 0, Math.PI, false);
      s.lineTo(-0.075, 0); s.quadraticCurveTo(-0.05, -0.05, -0.055, -0.17);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 18 });
      geo.rotateX(-Math.PI / 2);
      const mats = [std('#EFE3CD', { roughness: 0.7 }), std('#8A6544', { roughness: 0.7 })];
      return () => new THREE.Mesh(geo, mats);
    } };

    kinds.tomato = { count: 9, gap: 0.34, lift: 0.055, make() {
      const dome = new THREE.SphereGeometry(0.14, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
      const cut = new THREE.CircleGeometry(0.14, 28); cut.rotateX(-Math.PI / 2);
      const skin = std('#D2301B', { roughness: 0.25 });
      const flesh = std('#ffffff', { map: tomatoCutTexture(), roughness: 0.3 });
      return () => { const g = new THREE.Group(); g.add(new THREE.Mesh(dome, skin), new THREE.Mesh(cut, flesh)); return g; };
    } };

    kinds.olive = { count: 14, gap: 0.26, lift: 0.035, make() {
      const geo = new THREE.TorusGeometry(0.072, 0.036, 12, 28); geo.rotateX(Math.PI / 2);
      const mat = std('#211C19', { roughness: 0.22 });
      return () => new THREE.Mesh(geo, mat);
    } };

    kinds.jalapeno = { count: 12, gap: 0.26, lift: 0.03, make() {
      const ring = new THREE.TorusGeometry(0.085, 0.026, 10, 28); ring.rotateX(Math.PI / 2);
      const core = new THREE.CircleGeometry(0.065, 20); core.rotateX(-Math.PI / 2); core.translate(0, 0.012, 0);
      const skin = std('#3F8A2B', { roughness: 0.3 });
      const flesh = std('#CFE3A0', { roughness: 0.6 });
      return () => { const g = new THREE.Group(); g.add(new THREE.Mesh(ring, skin), new THREE.Mesh(core, flesh)); return g; };
    } };

    kinds.pepper = { count: 9, gap: 0.42, lift: 0.035, make() {
      const geo = new THREE.TorusGeometry(0.2, 0.026, 8, 20, Math.PI * 0.6); geo.rotateX(Math.PI / 2);
      geo.scale(1, 1.4, 1);
      const mats = [std('#F0A21C', { roughness: 0.3 }), std('#D8361C', { roughness: 0.3 })];
      return (r) => new THREE.Mesh(geo, mats[r() > 0.45 ? 0 : 1]);
    } };

    kinds.pineapple = { count: 10, gap: 0.36, lift: 0.04, make() {
      const geo = new THREE.CylinderGeometry(0.2, 0.2, 0.07, 14, 1, false, 0, Math.PI / 2.6);
      geo.translate(0, 0, 0);
      const mat = std('#F5CF4A', { roughness: 0.4 });
      const rind = std('#E0A92C', { roughness: 0.5 });
      return () => new THREE.Mesh(geo, [rind, mat, mat]);
    } };

    kinds.basil = { count: 7, gap: 0.45, lift: 0.07, make() {
      const s = new THREE.Shape();
      s.moveTo(0, -0.2); s.quadraticCurveTo(0.17, -0.04, 0, 0.23); s.quadraticCurveTo(-0.17, -0.04, 0, -0.2);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 14 });
      geo.rotateX(-Math.PI / 2);
      const p = geo.attributes.position; // cup the leaf along its spine
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + p.getX(i) * p.getX(i) * 1.6);
      geo.computeVertexNormals();
      const mats = [std('#2E7A2F', { roughness: 0.35 }), std('#245F25', { roughness: 0.4 })];
      return (r) => { const m = new THREE.Mesh(geo, mats); m.rotation.x = (r() - 0.5) * 0.25; m.scale.setScalar(0.85 + r() * 0.3); return m; };
    } };

    return kinds;
  }

  /* ---------- main ---------- */
  function create(host, options) {
    let renderer;
    try {
      const probe = document.createElement('canvas');
      if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return null;
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
      return null;
    }

    if (THREE.ColorManagement && 'legacyMode' in THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

    /* lights: warm key, cool fill, oven rim */
    scene.add(new THREE.HemisphereLight(0xFFF1DC, 0x3A2418, 0.75));
    const key = new THREE.DirectionalLight(0xFFE3BD, 1.55);
    key.position.set(3.2, 7.5, 3.4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -3.4; key.shadow.camera.right = 3.4;
    key.shadow.camera.top = 3.4; key.shadow.camera.bottom = -3.4;
    key.shadow.camera.near = 1; key.shadow.camera.far = 20;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    key.shadow.radius = 4;
    scene.add(key);
    const rim = new THREE.PointLight(0xFF7A38, 1.1, 14, 2);
    rim.position.set(-3.5, 2.2, -3.2);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0xCFE0FF, 0.25);
    fill.position.set(-4, 3, 4);
    scene.add(fill);

    /* ground shadow catcher */
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.45 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.09; ground.receiveShadow = true;
    scene.add(ground);

    /* root (drag-rotated) -> board + pizza */
    const root = new THREE.Group();
    scene.add(root);

    const wood = woodTexture();
    const board = new THREE.Mesh(
      new THREE.CylinderGeometry(BOARD_R, BOARD_R * 0.985, 0.14, 120),
      [std('#5E3818', { roughness: 0.7 }), std('#ffffff', { map: wood, roughness: 0.62 }), std('#4A2A12')]
    );
    board.position.y = -0.07;
    board.receiveShadow = true; board.castShadow = true;
    root.add(board);

    const pizza = new THREE.Group();     // scaled by size
    root.add(pizza);
    const pop = new THREE.Group();       // squash on base change
    pizza.add(pop);

    let dough = null, crust = null;
    const sauce = new THREE.Mesh(new THREE.CircleGeometry(R - 0.2, 96), std('#ffffff', { map: sauceTexture(), transparent: true, roughness: 0.45, depthWrite: true, alphaTest: 0.02 }));
    sauce.geometry.rotateX(-Math.PI / 2);
    sauce.receiveShadow = true;
    pop.add(sauce);
    const toppingsLayer = new THREE.Group();
    pop.add(toppingsLayer);

    function buildCrust(baseId) {
      const look = BASE_LOOK[baseId] || BASE_LOOK.classic;
      if (dough) { pop.remove(dough); dough.geometry.dispose(); dough.material.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); }
      if (crust) { pop.remove(crust); crust.geometry.dispose(); crust.material.map.dispose(); crust.material.dispose(); }

      const tex = crustTexture(look, hash(baseId));
      const doughTop = std(look.color, { roughness: 0.85 });
      dough = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.05, R - 0.08, look.dough, 96), [std('#ffffff', { map: tex, roughness: 0.85 }), doughTop, doughTop]);
      dough.position.y = look.dough / 2;
      dough.castShadow = true; dough.receiveShadow = true;

      // puffy rim: torus with angle-based bumps
      const ringR = R - look.tube * 0.95;
      const geo = new THREE.TorusGeometry(ringR, look.tube, 20, 160);
      geo.rotateX(Math.PI / 2);
      const p = geo.attributes.position;
      const v = new THREE.Vector3(), c = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const a = Math.atan2(v.z, v.x);
        c.set(Math.cos(a) * ringR, 0, Math.sin(a) * ringR);
        const k = 1 + 0.12 * Math.sin(a * 7 + 0.6) + 0.07 * Math.sin(a * 17 + 2.1) + 0.04 * Math.sin(a * 31);
        v.sub(c);
        v.y *= 0.82;                    // a little flatter than round
        v.multiplyScalar(k).add(c);
        p.setXYZ(i, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();
      crust = new THREE.Mesh(geo, std('#ffffff', { map: tex, roughness: 0.8 }));
      crust.position.y = look.dough * 0.75;
      crust.castShadow = true; crust.receiveShadow = true;
      pop.add(dough, crust);

      sauce.position.y = look.dough + 0.003;
      targetLayerY = look.dough + 0.006;
    }

    /* toppings: pieces placed once with a seeded dart throw */
    const kinds = buildKinds();
    const pieces = {};        // id -> [{ obj, rest, state, t, delay }]
    const pickables = [];
    const placed = [];        // all positions, to keep different toppings apart a bit
    const rMax = R - 0.42;
    let targetLayerY = 0.1;

    options.ingredients.forEach((item, layer) => {
      const kind = kinds[item.id];
      if (!kind) return;
      const r = rng(hash(item.id));
      const factory = kind.make();
      const list = [];
      const own = [];
      for (let n = 0; n < kind.count; n++) {
        let best = null;
        for (let attempt = 0; attempt < 300; attempt++) {
          const rad = rMax * Math.sqrt(r()), ang = r() * Math.PI * 2;
          const x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;
          const okOwn = own.every((q) => Math.hypot(q.x - x, q.z - z) > kind.gap);
          const okAll = placed.every((q) => Math.hypot(q.x - x, q.z - z) > 0.16);
          if (okOwn && okAll) { best = { x, z }; break; }
          if (okOwn && !best) best = { x, z };
        }
        if (!best) continue;
        own.push(best); placed.push(best);
        const obj = factory(r);
        obj.position.set(best.x, 0, best.z);
        obj.rotation.y = r() * Math.PI * 2;
        obj.visible = false;
        obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.toppingId = item.id; pickables.push(o); } });
        toppingsLayer.add(obj);
        list.push({ obj, rest: kind.lift + layer * 0.0035, state: 'hidden', t: 0, delay: 0, spin: (r() - 0.5) * 2, baseScale: obj.scale.clone() });
      }
      pieces[item.id] = list;
    });

    /* steam */
    const puffs = [];
    if (!reduced) {
      const puffMat = new THREE.SpriteMaterial({ map: puffTexture(), transparent: true, opacity: 0, depthWrite: false, color: 0xFFF4E8 });
      for (let i = 0; i < 14; i++) {
        const s = new THREE.Sprite(puffMat.clone());
        s.userData = { life: Math.random() * 4, speed: 0.25 + Math.random() * 0.2, x: (Math.random() - 0.5) * 2.4, z: (Math.random() - 0.5) * 2.4 };
        scene.add(s); puffs.push(s);
      }
    }

    /* ---------- state from the app ---------- */
    let targetScale = 30 / MAX_CM;
    let currentBase = null;
    let popT = 1;
    let spinBoost = 0;
    let jumpT = 1;

    function update(s) {
      targetScale = s.size / MAX_CM;
      const baseId = s.base || 'classic';
      if (baseId !== currentBase) {
        const first = currentBase === null;
        currentBase = baseId;
        buildCrust(baseId);
        if (!first) popT = 0;
      }
      // pieces stay hidden until a base is chosen (toppings require it in the app too)
      const wanted = new Set(s.base ? s.toppings : []);
      Object.keys(pieces).forEach((id) => {
        const on = wanted.has(id);
        pieces[id].forEach((pc, i) => {
          if (on && (pc.state === 'hidden' || pc.state === 'leaving')) {
            pc.state = 'dropping'; pc.t = 0; pc.delay = reduced ? 0 : i * 0.04; pc.obj.visible = true;
          } else if (!on && (pc.state === 'shown' || pc.state === 'dropping')) {
            pc.state = 'leaving'; pc.t = 0; pc.delay = reduced ? 0 : i * 0.02;
          }
        });
      });
    }

    function celebrate() { if (!reduced) { spinBoost = Math.PI * 2; jumpT = 0; } }

    /* ---------- interaction: drag to rotate, hover and click on pieces ---------- */
    const canvas = renderer.domElement;
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let dragging = false, moved = 0, lastX = 0, lastY = 0, velocity = 0, idleTimer = 0;
    let tilt = 0.08, targetTilt = 0.08;

    function pick(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(pickables.filter((m) => {
        let o = m; while (o && o !== toppingsLayer) { if (!o.visible) return false; o = o.parent; } return true;
      }), false);
      return hits.length ? { id: hits[0].object.userData.toppingId, x: clientX - rect.left, y: clientY - rect.top } : null;
    }

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
      host.classList.add('is-dragging');
      if (options.onHover) options.onHover(null);
    });
    window.addEventListener('pointermove', (e) => {
      if (dragging) {
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        moved += Math.abs(dx) + Math.abs(dy);
        root.rotation.y += dx * 0.009;
        velocity = dx * 0.009;
        targetTilt = clamp(targetTilt + dy * 0.004, -0.2, 0.55);
        lastX = e.clientX; lastY = e.clientY;
        idleTimer = 0;
        return;
      }
      if (e.target !== canvas || e.pointerType === 'touch') return;
      const hit = pick(e.clientX, e.clientY);
      host.classList.toggle('is-pointing', !!hit);
      if (options.onHover) options.onHover(hit ? hit.id : null, hit && hit.x, hit && hit.y);
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      host.classList.remove('is-dragging');
      if (moved < 6 && e.type === 'pointerup') {
        const hit = pick(e.clientX, e.clientY);
        if (hit && options.onPick) options.onPick(hit.id);
      }
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', () => { host.classList.remove('is-pointing'); if (!dragging && options.onHover) options.onHover(null); });

    /* ---------- sizing ---------- */
    function resize() {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // fit the board: take the tighter of the vertical and horizontal half-angles
      const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
      const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
      const fit = Math.min(vHalf, hHalf * 1.05);
      const dist = (BOARD_R + 0.35) / Math.sin(fit);
      const elev = THREE.MathUtils.degToRad(camera.aspect < 0.9 ? 52 : 46);
      camera.position.set(0, Math.sin(elev) * dist, Math.cos(elev) * dist);
      camera.lookAt(0, 0.15, 0);
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(host);
    resize();

    /* ---------- loop ---------- */
    const clock = new THREE.Clock();
    let visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }).observe(host);
    }

    pizza.scale.setScalar(targetScale);
    toppingsLayer.position.y = targetLayerY;

    function frame() {
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!visible || document.hidden) return;
      const time = clock.elapsedTime;

      // size: smooth scale toward the target
      const sc = damp(pizza.scale.x, targetScale, 7, dt);
      pizza.scale.set(sc, sc, sc);
      toppingsLayer.position.y = damp(toppingsLayer.position.y, targetLayerY, 10, dt);

      // base change squash-and-stretch
      if (popT < 1) {
        popT = Math.min(1, popT + dt / 0.6);
        const k = Math.sin(popT * Math.PI * 2.5) * (1 - popT) * 0.35;
        pop.scale.set(1 + k * 0.15, 1 - k, 1 + k * 0.15);
      } else pop.scale.set(1, 1, 1);

      // rotation: inertia after drag, idle spin otherwise
      if (!dragging) {
        idleTimer += dt;
        velocity *= Math.exp(-3 * dt);
        root.rotation.y += velocity;
        if (!reduced && idleTimer > 2) root.rotation.y += dt * 0.12;
      }
      if (spinBoost > 0) { const step = Math.min(spinBoost, dt * 7); root.rotation.y += step; spinBoost -= step; }
      if (jumpT < 1) { jumpT = Math.min(1, jumpT + dt / 0.7); root.position.y = Math.sin(jumpT * Math.PI) * 0.35; } else root.position.y = 0;
      tilt = damp(tilt, targetTilt, 6, dt);
      root.rotation.x = tilt;

      // topping pieces
      Object.keys(pieces).forEach((id) => {
        pieces[id].forEach((pc) => {
          if (pc.state === 'dropping') {
            pc.t += dt;
            const p = reduced ? 1 : clamp((pc.t - pc.delay) / 0.6, 0, 1);
            pc.obj.position.y = pc.rest + 1.8 * (1 - easeOutBounce(p));
            const s = 0.6 + 0.4 * Math.min(1, p * 1.6);
            pc.obj.scale.copy(pc.baseScale).multiplyScalar(s);
            if (p >= 1) { pc.state = 'shown'; pc.obj.position.y = pc.rest; pc.obj.scale.copy(pc.baseScale); }
          } else if (pc.state === 'leaving') {
            pc.t += dt;
            const p = reduced ? 1 : clamp((pc.t - pc.delay) / 0.4, 0, 1);
            pc.obj.position.y = pc.rest + 1.2 * easeInCubic(p);
            pc.obj.scale.copy(pc.baseScale).multiplyScalar(Math.max(0.001, 1 - p));
            if (p >= 1) { pc.state = 'hidden'; pc.obj.visible = false; pc.obj.scale.copy(pc.baseScale); }
          }
        });
      });

      // steam rising from the pizza
      puffs.forEach((s) => {
        const u = s.userData;
        u.life += dt * u.speed;
        if (u.life > 1.6) { u.life = 0; u.x = (Math.random() - 0.5) * 2.4 * sc; u.z = (Math.random() - 0.5) * 2.4 * sc; }
        const k = u.life / 1.6;
        s.position.set(u.x + Math.sin(time + u.z) * 0.15, 0.3 + k * 2.2, u.z);
        s.scale.setScalar(0.5 + k * 1.3);
        s.material.opacity = Math.sin(k * Math.PI) * 0.07;
      });

      renderer.render(scene, camera);
    }
    renderer.setAnimationLoop(frame);

    return { update, celebrate };
  }

  window.Pizza3D = { create };
})();
