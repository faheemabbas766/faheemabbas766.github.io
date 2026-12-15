/* Home hero in real-time 3D: floating phones running Faheem's apps, a glass Flutter mark,
   glowing orbit rings and a particle field, rendered with three.js and a bloom pass.
   If WebGL is not available the original portrait hero stays exactly as it was. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const hero = document.querySelector('body[data-page=home] .hero');
const slot = hero && hero.querySelector('.hero-visual');
const debug = /[?&]gldebug/.test(location.search);
function note(msg) { if (!debug) return; const el = document.createElement('p'); el.className = 'gl-debug'; el.textContent = 'gl: ' + msg; document.body.prepend(el); }
if (hero && slot) start().then(r => note(r || 'started')).catch(e => { hero.classList.remove('has-3d'); note('error ' + (e && e.message)); });

async function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 720;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) { return 'no webgl: ' + e.message; }
  if (!renderer.getContext()) return 'no context';

  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.6 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x040a16, 1);
  const canvas = renderer.domElement;
  canvas.className = 'hero-gl';
  canvas.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x040a16, 0.02);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
  camera.position.set(0, 0, 13);

  /* Backdrop: a deep radial glow far behind everything. */
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(80, 50), new THREE.MeshBasicMaterial({ map: glowTexture(['rgba(20,90,170,0.55)', 'rgba(6,24,52,0.35)', 'rgba(4,10,22,0)']), transparent: true, depthWrite: false, fog: false }));
  backdrop.position.z = -22;
  scene.add(backdrop);

  /* Lights for the glossy bodies, on top of the studio environment. */
  scene.add(new THREE.AmbientLight(0x6aa8ff, 0.25));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 8); scene.add(key);
  const rimA = new THREE.PointLight(0x13b9fd, 60, 30); rimA.position.set(-6, 2, 2); scene.add(rimA);
  const rimB = new THREE.PointLight(0x00e0b0, 45, 30); rimB.position.set(6, -3, 1); scene.add(rimB);

  const world = new THREE.Group();
  scene.add(world);

  await Promise.all([
    document.fonts ? document.fonts.load('700 64px Sora') : 0,
    document.fonts ? document.fonts.load('500 32px "DM Sans"') : 0
  ]).catch(() => 0);

  const apps = [
    { name: 'Invoice Maker', line: 'Invoices in seconds', icon: 'assets/store/invoice-maker-icon.png', c: ['#3b7bff', '#0a2a8a'], pos: [0, 0.05, 0.9], rot: [0.02, -0.28, 0.02] },
    { name: 'Galore', line: 'Food & grocery delivery', icon: 'assets/store/galore-icon.png', c: ['#ff6a2b', '#9c1c00'], pos: [-2.55, -0.35, -0.7], rot: [0.04, 0.42, 0.06] },
    { name: 'Kiwi Live', line: 'Live rooms & chat', icon: 'assets/store/kiwi-icon.png', c: ['#6a3bff', '#1b0a78'], pos: [2.5, 0.45, -1.0], rot: [-0.02, -0.55, -0.05] }
  ];
  const phones = [];
  const screens = await Promise.all(apps.map(a => screenTexture(a, renderer)));
  const bodyGeo = new RoundedBoxGeometry(2.24, 4.6, 0.28, 8, 0.34);
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x15233a, metalness: 0.92, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.4 });
  const screenGeo = new THREE.PlaneGeometry(2.06, 4.42);
  apps.forEach((a, i) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(bodyGeo, bodyMat));
    const screen = new THREE.Mesh(screenGeo, new THREE.MeshBasicMaterial({ map: screens[i], transparent: true, toneMapped: false, fog: false }));
    screen.position.z = 0.142;
    g.add(screen);
    const glass = new THREE.Mesh(screenGeo, new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.08, roughness: 0.05, metalness: 0, clearcoat: 1, envMapIntensity: 2 }));
    glass.position.z = 0.146;
    g.add(glass);
    g.position.set(...a.pos);
    g.rotation.set(...a.rot);
    g.userData = { base: a.pos.slice(), rot: a.rot.slice(), phase: i * 1.7 };
    world.add(g);
    phones.push(g);
  });

  /* A glossy, glowing Flutter mark floating behind the phones. */
  const flutter = new THREE.Group();
  const fMat = new THREE.MeshPhysicalMaterial({ color: 0x3fb6ff, metalness: 0.35, roughness: 0.12, clearcoat: 1, emissive: 0x0b5fae, emissiveIntensity: 0.9 });
  const fMatDark = fMat.clone(); fMatDark.color.set(0x0a63b8); fMatDark.emissive.set(0x063a74);
  const extrude = { depth: 1.6, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.4, bevelSegments: 6, curveSegments: 4 };
  const polyA = [[14.314, 0], [2.3, 12], [6, 15.7], [21.684, 0.013]];
  const polyB = [[14.328, 11.072], [7.857, 17.53], [14.327, 24], [21.7, 24], [15.24, 17.532], [21.7, 11.072]];
  [[polyA, fMat], [polyB, fMatDark]].forEach(([pts, m]) => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x - 12, 12 - y)));
    flutter.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, extrude), m));
  });
  flutter.children.forEach(m => m.geometry.translate(0, 0, -0.8));
  flutter.scale.setScalar(0.085);
  flutter.position.set(1.15, 2.55, -2.4);
  world.add(flutter);

  /* Two glowing orbit rings and light packets travelling on them. */
  const ringMat = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: 0.9 });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.022, 12, 260), ringMat(0x4cc9ff));
  ring1.rotation.set(1.22, 0.18, 0); ring1.position.z = -0.6;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.016, 12, 220), ringMat(0x00e0b0));
  ring2.rotation.set(1.38, -0.42, 0.3); ring2.position.z = -0.6;
  world.add(ring1, ring2);
  const packets = [];
  const packetGeo = new THREE.SphereGeometry(0.06, 16, 16);
  for (let i = 0; i < 7; i++) {
    const ring = i % 2 ? ring2 : ring1;
    const m = new THREE.Mesh(packetGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? 0x7dffe0 : 0x9fe2ff).multiplyScalar(3), toneMapped: false }));
    ring.add(m);
    packets.push({ m, r: ring.geometry.parameters.radius, a: Math.random() * 6.283, s: 0.25 + Math.random() * 0.25 });
  }

  /* Soft light pool under the phones. */
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(11, 5), new THREE.MeshBasicMaterial({ map: glowTexture(['rgba(76,201,255,0.55)', 'rgba(19,120,253,0.18)', 'rgba(0,0,0,0)']), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, -3.1, -0.2);
  world.add(pool);

  /* Particle field. */
  const count = small ? 700 : 1600;
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  const palette = [new THREE.Color(0x4cc9ff), new THREE.Color(0x00e0b0), new THREE.Color(0xffffff), new THREE.Color(0x2f7bff)];
  for (let i = 0; i < count; i++) {
    const r = 3 + Math.pow(Math.random(), 0.7) * 14, th = Math.random() * 6.283, y = (Math.random() - 0.5) * (2 + r * 0.6);
    pos.set([Math.cos(th) * r, y, Math.sin(th) * r - 4], i * 3);
    const c = palette[(Math.random() * palette.length) | 0];
    col.set([c.r, c.g, c.b], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dust = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.07, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 }));
  scene.add(dust);

  /* Crisp HTML tags pinned to points in the scene. */
  const tags = [['Flutter', [-3.6, 2.2, 0]], ['Kotlin', [3.9, -1.7, 0.2]], ['Firebase', [-3.9, -2.4, 0.4]], ['Gemini AI', [3.6, 2.6, -0.4]]].map(([t, p]) => {
    const el = document.createElement('span');
    el.className = 'hero-tag'; el.textContent = t; el.setAttribute('aria-hidden', 'true');
    hero.appendChild(el);
    return { el, p: new THREE.Vector3(...p) };
  });

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), small ? 0.7 : 0.85, 0.55, 0.78);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  hero.prepend(canvas);
  hero.classList.add('has-3d');

  let fit = 1;
  const anchor = new THREE.Vector3();
  function resize() {
    const r = hero.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    /* Centre the cluster on the visual column and size it to fit. */
    const s = slot.getBoundingClientRect();
    const nx = ((s.left + s.width / 2 - r.left) / w) * 2 - 1;
    const ny = -(((s.top + s.height / 2 - r.top) / h) * 2 - 1);
    const v = new THREE.Vector3(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
    anchor.copy(camera.position).add(v.multiplyScalar(-camera.position.z / v.z));
    const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const wantH = (s.height / h) * viewH, wantW = (s.width / w) * viewH * camera.aspect;
    fit = Math.min(wantH / 7.4, wantW / 8.6, 1.25);
    world.scale.setScalar(fit);
    world.position.copy(anchor);
  }
  resize();
  new ResizeObserver(resize).observe(hero);

  let mx = 0, my = 0, tx = 0, ty = 0;
  if (!reduce) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

  let visible = true, running = false;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) loop(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });

  const clock = new THREE.Clock();
  const proj = new THREE.Vector3();
  function render(t, intro) {
    tx += (mx - tx) * 0.05; ty += (my - ty) * 0.05;
    const r = hero.getBoundingClientRect();
    const scroll = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
    world.rotation.y = tx * 0.5 + scroll * 0.6;
    world.rotation.x = ty * 0.22 + scroll * 0.15;
    world.position.y = anchor.y + scroll * 1.2;
    phones.forEach((g, i) => {
      const d = g.userData, e = easeOut(Math.min(1, Math.max(0, intro - i * 0.12)));
      g.position.set(d.base[0], d.base[1] + Math.sin(t * 0.9 + d.phase) * 0.13, d.base[2] - (1 - e) * 9);
      g.rotation.set(d.rot[0] + Math.sin(t * 0.6 + d.phase) * 0.03, d.rot[1] + Math.sin(t * 0.45 + d.phase) * 0.06 + (1 - e) * 1.2, d.rot[2]);
      g.scale.setScalar(0.6 + 0.4 * e);
    });
    flutter.rotation.y = t * 0.55;
    flutter.position.y = 2.55 + Math.sin(t * 0.8) * 0.12;
    ring1.rotation.z = t * 0.08; ring2.rotation.z = -t * 0.11;
    packets.forEach(p => { const a = p.a + t * p.s; p.m.position.set(Math.cos(a) * p.r, Math.sin(a) * p.r, 0); });
    dust.rotation.y = t * 0.02 + tx * 0.2;
    dust.rotation.x = ty * 0.08;
    composer.render();
    tags.forEach(({ el, p }) => {
      proj.copy(p).applyMatrix4(world.matrixWorld).project(camera);
      el.style.transform = `translate(${(proj.x * 0.5 + 0.5) * r.width}px,${(-proj.y * 0.5 + 0.5) * r.height}px) translate(-50%,-50%)`;
      el.style.opacity = intro > 1.2 ? '' : '0';
    });
  }

  function loop() {
    if (running) return;
    running = true;
    const tick = () => {
      if (!visible || document.hidden) { running = false; return; }
      const t = clock.getElapsedTime();
      render(t, t / 1.6);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  if (reduce) {
    const still = () => render(0, 2);
    still();
    new ResizeObserver(still).observe(hero);
    hero.classList.add('has-3d-ready');
  } else {
    loop();
    hero.classList.add('has-3d-ready');
  }
}

function easeOut(x) { return 1 - Math.pow(1 - x, 3); }

function glowTexture(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach((s, i) => grad.addColorStop(i / (stops.length - 1), s));
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.25, 'rgba(255,255,255,.7)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }

/* Each phone screen is drawn at high resolution, so it stays sharp up close. */
async function screenTexture(app, renderer) {
  const W = 1024, H = Math.round(W * 4.42 / 2.06);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  rr(g, 0, 0, W, H, 118); g.save(); g.clip();
  const bg = g.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, app.c[0]); bg.addColorStop(1, app.c[1]);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W * 0.5, H * 0.33, 0, W * 0.5, H * 0.33, W * 0.9);
  glow.addColorStop(0, 'rgba(255,255,255,.28)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  g.fillStyle = '#000'; rr(g, W / 2 - 130, 40, 260, 72, 36); g.fill();
  g.fillStyle = 'rgba(255,255,255,.95)'; g.font = '600 40px "DM Sans", sans-serif'; g.textBaseline = 'middle';
  g.fillText('9:41', 92, 78);
  [0, 1, 2, 3].forEach(i => { rr(g, W - 210 + i * 22, 92 - i * 9 - 18, 14, 18 + i * 9, 4); g.fill(); });
  rr(g, W - 112, 62, 62, 32, 9); g.fill();

  const img = new Image(); img.src = app.icon;
  try { await img.decode(); } catch (e) { /* draw without the icon */ }
  const s = 360, ix = (W - s) / 2, iy = H * 0.2;
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 80; g.shadowOffsetY = 30;
  g.fillStyle = '#fff'; rr(g, ix, iy, s, s, 84); g.fill(); g.restore();
  g.save(); rr(g, ix, iy, s, s, 84); g.clip();
  if (img.naturalWidth) g.drawImage(img, ix, iy, s, s);
  g.restore();

  g.textAlign = 'center'; g.fillStyle = '#fff';
  g.font = '700 92px Sora, sans-serif'; g.fillText(app.name, W / 2, iy + s + 130);
  g.fillStyle = 'rgba(255,255,255,.78)'; g.font = '500 46px "DM Sans", sans-serif'; g.fillText(app.line, W / 2, iy + s + 215);

  const top = iy + s + 300;
  [0, 1, 2].forEach(i => {
    const y = top + i * 150;
    g.fillStyle = 'rgba(255,255,255,.12)'; rr(g, 96, y, W - 192, 118, 34); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; rr(g, 130, y + 30, 58, 58, 18); g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)'; rr(g, 222, y + 36, 360 - i * 60, 20, 10); g.fill();
    g.fillStyle = 'rgba(255,255,255,.32)'; rr(g, 222, y + 72, 240 + i * 40, 16, 8); g.fill();
  });
  const by = H - 300;
  const btn = g.createLinearGradient(96, 0, W - 96, 0);
  btn.addColorStop(0, '#ffffff'); btn.addColorStop(1, 'rgba(255,255,255,.82)');
  g.fillStyle = btn; rr(g, 96, by, W - 192, 128, 64); g.fill();
  g.fillStyle = app.c[1]; g.font = '700 50px Sora, sans-serif'; g.fillText('Get started', W / 2, by + 66);
  g.fillStyle = 'rgba(255,255,255,.55)'; rr(g, W / 2 - 150, H - 62, 300, 14, 7); g.fill();
  g.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
