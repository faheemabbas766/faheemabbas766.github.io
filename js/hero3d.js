/* Home hero in real-time 3D: phones and a TV running screens from Faheem's shipped apps,
   a holographic floor, glowing orbit rings and a particle field, rendered with three.js
   and a bloom pass. Hover or tap a device to bring it forward and open its project.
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

const SHOTS = 'assets/screens/';
const DEVICES = [
  { id: 'invoice-maker-easy-bill', name: 'Invoice Maker', line: 'iPhone + Android · invoices and PDF sharing', ios: true, tint: '#3b8bff', screens: ['invoice-1', 'invoice-2', 'invoice-3'],
    pos: [0, 0, 1.1], rot: [0.02, -0.22, 0.02], posN: [0, 0, 1.1] },
  { id: 'islamabad-club-app', name: 'Islamabad Club', line: 'Members, food orders and billing', tint: '#ffc21a', screens: ['club-2', 'club-3', 'club-1', 'club-4'],
    pos: [-2.4, -0.25, -0.8], rot: [0.03, 0.42, 0.05], posN: [-1.95, -0.2, -1.2] },
  { id: 'galore', name: 'Galore', line: 'iPhone + Android · food and parcel delivery', ios: true, tint: '#ff6a2b', screens: ['galore-1', 'galore-2'],
    pos: [2.4, -0.1, -0.9], rot: [-0.02, -0.5, -0.05], posN: [1.95, -0.1, -1.3] },
  { id: 'kiwi-live-stream-video-chat', name: 'Kiwi Live', line: 'Live rooms and video chat', tint: '#16f2b0', screens: ['kiwi-1'],
    pos: [-1.35, 1.6, -2.9], rot: [0.02, 0.3, 0.03], wide: true },
  { id: 'smartiptv', name: 'Smart IPTV', line: 'Android TV streaming app', tint: '#ff3b3b', screens: ['tv-1', 'tv-3', 'tv-2'], tv: true,
    pos: [1.6, 2.45, -4.6], rot: [0.06, -0.32, 0], posN: [0, 2.55, -4.6] }
];

async function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 720;
  const touch = matchMedia('(hover: none)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) { return 'no webgl: ' + e.message; }
  if (!renderer.getContext()) return 'no context';

  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.6 : 2));
  /* Neutral tone mapping keeps the app screens true to their real colours. */
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.setClearColor(0x040a16, 1);
  const canvas = renderer.domElement;
  canvas.className = 'hero-gl';
  canvas.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x040a16, 0.018);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 140);
  camera.position.set(0, 0, 13);

  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(90, 56), new THREE.MeshBasicMaterial({ map: glowTexture(['rgba(20,90,170,0.5)', 'rgba(6,24,52,0.32)', 'rgba(4,10,22,0)']), transparent: true, depthWrite: false, fog: false }));
  backdrop.position.z = -24;
  scene.add(backdrop);

  scene.add(new THREE.AmbientLight(0x6aa8ff, 0.3));
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(4, 6, 8); scene.add(key);
  const rimA = new THREE.PointLight(0x13b9fd, 70, 30); rimA.position.set(-6, 2, 2); scene.add(rimA);
  const rimB = new THREE.PointLight(0x00e0b0, 50, 30); rimB.position.set(6, -3, 1); scene.add(rimB);

  const world = new THREE.Group();
  const cluster = new THREE.Group();
  world.add(cluster);
  scene.add(world);

  /* Load every real app screen before the scene appears. */
  const loader = new THREE.TextureLoader();
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const names = [...new Set(DEVICES.flatMap(d => d.screens))];
  const tex = {};
  await Promise.all(names.map(n => loader.loadAsync(SHOTS + n + '.webp').then(t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; tex[n] = t;
  })));

  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x15233a, metalness: 0.9, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.4 });
  const phoneBody = new RoundedBoxGeometry(2.24, 4.6, 0.28, 8, 0.34);
  const phoneScreen = new THREE.PlaneGeometry(2.08, 4.44);
  const tvBody = new RoundedBoxGeometry(4.8, 2.78, 0.16, 4, 0.08);
  const tvScreen = new THREE.PlaneGeometry(4.62, 2.6);
  /* iPhones: titanium frame, rounder corners and a Dynamic Island. */
  const iosMat = new THREE.MeshPhysicalMaterial({ color: 0xa7a39b, metalness: 1, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 1.6 });
  const iosBody = new RoundedBoxGeometry(2.22, 4.58, 0.26, 10, 0.42);
  const islandShape = new THREE.Shape();
  { const w = 0.32, h = 0.095, r = 0.095; islandShape.moveTo(-w + r, -h); islandShape.lineTo(w - r, -h); islandShape.absarc(w - r, 0, r, -Math.PI / 2, Math.PI / 2); islandShape.lineTo(-w + r, h); islandShape.absarc(-w + r, 0, r, Math.PI / 2, Math.PI * 1.5); }
  const islandGeo = new THREE.ShapeGeometry(islandShape, 12);
  const islandMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const haloTex = glowTexture(['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']);

  const items = DEVICES.map((d, i) => {
    const g = new THREE.Group();
    const tint = new THREE.Color(d.tint);
    const body = new THREE.Mesh(d.tv ? tvBody : d.ios ? iosBody : phoneBody, d.ios ? iosMat : bodyMat);
    const sz = d.tv ? [4.62, 2.6, 0.06] : [2.08, 4.44, d.ios ? 0.36 : 0.27];
    const mat = screenMaterial(tex[d.screens[0]], tex[d.screens[1 % d.screens.length]], sz, tint);
    const screen = new THREE.Mesh(d.tv ? tvScreen : phoneScreen, mat);
    screen.position.z = d.tv ? 0.082 : 0.142;
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(d.tv ? 9 : 5.2, d.tv ? 6 : 8.4), new THREE.MeshBasicMaterial({ map: haloTex, color: tint, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    halo.position.z = -0.35;
    g.add(halo, body, screen);
    if (d.ios) { const island = new THREE.Mesh(islandGeo, islandMat); island.position.set(0, 2.0, 0.155); g.add(island); }
    cluster.add(g);
    return { d, g, body, screen, halo, mat, idx: 0, next: 1 % d.screens.length, swapAt: 2.8 + i * 0.85, swapT: -1, lift: 0, base: d.pos, delay: i * 0.13 };
  });

  /* A glossy, glowing Flutter mark floating in the back. */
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
  flutter.scale.setScalar(0.075);
  flutter.position.set(-2.7, 2.9, -1.6);
  cluster.add(flutter);

  /* Orbit rings with light packets travelling on them. */
  const ringMat = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: 0.85 });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.02, 12, 280), ringMat(0x4cc9ff));
  ring1.rotation.set(1.24, 0.16, 0); ring1.position.set(0, -0.2, -0.6);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.015, 12, 240), ringMat(0x00e0b0));
  ring2.rotation.set(1.4, -0.4, 0.3); ring2.position.set(0, -0.2, -0.6);
  cluster.add(ring1, ring2);
  const packets = [];
  const packetGeo = new THREE.SphereGeometry(0.06, 16, 16);
  for (let i = 0; i < 8; i++) {
    const ring = i % 2 ? ring2 : ring1;
    const m = new THREE.Mesh(packetGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? 0x7dffe0 : 0x9fe2ff).multiplyScalar(3), toneMapped: false }));
    ring.add(m);
    packets.push({ m, r: ring.geometry.parameters.radius, a: Math.random() * 6.283, s: 0.25 + Math.random() * 0.25 });
  }

  /* Holographic floor: a glowing grid with a pulse that ripples outward. */
  const floorMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0x2fb8ff) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy / 0.62; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec2 vP;
      void main(){
        vec2 g = abs(fract(vP - 0.5) - 0.5) / fwidth(vP);
        float line = 1.0 - min(min(g.x, g.y), 1.0);
        float dist = length(vP * vec2(0.62, 0.9));
        float fade = exp(-dist * 0.3);
        float k = (dist - mod(uTime * 1.6, 9.0)) * 1.8; float ring = exp(-k * k);
        float a = line * fade * (0.32 + ring * 1.4) + ring * fade * 0.06;
        gl_FragColor = vec4(uColor * a, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -2.85, -1.2);
  cluster.add(floor);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshBasicMaterial({ map: glowTexture(['rgba(76,201,255,0.5)', 'rgba(19,120,253,0.16)', 'rgba(0,0,0,0)']), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, -2.83, -0.3);
  cluster.add(pool);

  /* Particle field. */
  const count = small ? 700 : 1600;
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  const palette = [new THREE.Color(0x4cc9ff), new THREE.Color(0x00e0b0), new THREE.Color(0xffffff), new THREE.Color(0x2f7bff)];
  for (let i = 0; i < count; i++) {
    const r = 3 + Math.pow(Math.random(), 0.7) * 15, th = Math.random() * 6.283, y = (Math.random() - 0.5) * (2 + r * 0.6);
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
  const tags = [['Flutter', [-3.4, -2.3, 1.2]], ['Kotlin', [3.9, -1.9, 0.4]], ['Firebase', [-0.4, 3.0, -1.4]], ['Gemini AI', [4.0, 1.4, -0.6]], ['iOS', [-3.9, 0.9, 0.3]]].map(([t, p]) => {
    const el = document.createElement('span');
    el.className = 'hero-tag'; el.textContent = t; el.setAttribute('aria-hidden', 'true');
    hero.appendChild(el);
    return { el, p: new THREE.Vector3(...p) };
  });

  /* The card that names the device in focus. */
  const card = document.createElement('div');
  card.className = 'hero-app'; card.setAttribute('aria-hidden', 'true');
  card.innerHTML = '<b></b><span></span><em></em>';
  hero.appendChild(card);
  const hint = document.createElement('div');
  hint.className = 'hero-hint'; hint.setAttribute('aria-hidden', 'true');
  hint.textContent = touch ? 'Live app screens · tap a device' : 'Live app screens · hover to explore';
  hero.appendChild(hint);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), small ? 0.6 : 0.75, 0.5, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  hero.prepend(canvas);
  hero.classList.add('has-3d');

  let fit = 1, narrow = false;
  const anchor = new THREE.Vector3();
  const box = new THREE.Box3(), bsize = new THREE.Vector3(), bcenter = new THREE.Vector3();
  function resize() {
    const r = hero.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const s = slot.getBoundingClientRect();
    narrow = matchMedia('(max-width: 820px)').matches;
    /* Lay the devices out at rest, measure them and centre the cluster on the visual column. */
    world.position.set(0, 0, 0); world.rotation.set(0, 0, 0); world.scale.setScalar(1); cluster.position.set(0, 0, 0);
    items.forEach(it => {
      it.g.visible = !(narrow && it.d.wide);
      it.base = narrow && it.d.posN ? it.d.posN : it.d.pos;
      it.g.position.set(...it.base); it.g.rotation.set(...it.d.rot); it.g.scale.setScalar(1);
    });
    world.updateMatrixWorld(true);
    box.makeEmpty();
    items.forEach(it => { if (it.g.visible) box.expandByObject(it.body); });
    box.getSize(bsize); box.getCenter(bcenter);
    cluster.position.set(-bcenter.x, -bcenter.y, 0);
    const nx = ((s.left + s.width / 2 - r.left) / w) * 2 - 1;
    const ny = -(((s.top + s.height / 2 - r.top) / h) * 2 - 1);
    const v = new THREE.Vector3(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
    anchor.copy(camera.position).add(v.multiplyScalar(-camera.position.z / v.z));
    const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const wantH = (s.height / h) * viewH, wantW = (s.width / w) * viewH * camera.aspect;
    fit = Math.min(wantH / (bsize.y * 1.12), wantW / (bsize.x * 1.04), 1.3);
    world.scale.setScalar(fit);
    world.position.copy(anchor);
  }
  resize();
  new ResizeObserver(resize).observe(hero);

  /* Pointer: parallax everywhere, and picking a device to bring it forward. */
  let mx = 0, my = 0, tx = 0, ty = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(-9, -9);
  let hovered = null, pinned = null, lastMove = -99;
  const pickables = items.flatMap(it => [it.body, it.screen]);
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false).find(h => h.object.parent.visible);
    return hit ? items.find(it => it.body === hit.object || it.screen === hit.object) : null;
  }
  const blocked = e => e.target.closest && e.target.closest('a,button,input,.hero-copy');
  if (!reduce) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  hero.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    hovered = blocked(e) ? null : pick(e);
    if (hovered) lastMove = clock.getElapsedTime();
    hero.style.cursor = hovered ? 'pointer' : '';
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { hovered = null; hero.style.cursor = ''; });
  hero.addEventListener('click', e => {
    if (blocked(e)) return;
    const it = pick(e);
    if (!it) { pinned = null; return; }
    if (touch && pinned !== it) { pinned = it; lastMove = clock.getElapsedTime(); return; }
    location.href = 'projects.html#' + it.d.id;
  });

  let visible = true, running = false;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) loop(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });

  const clock = new THREE.Clock();
  const proj = new THREE.Vector3(), top = new THREE.Vector3();
  let spot = 0, spotAt = 6;
  function render(t, intro, dt) {
    tx += (mx - tx) * 0.05; ty += (my - ty) * 0.05;
    const r = hero.getBoundingClientRect();
    const scroll = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
    const ei = easeInOut(Math.min(1, intro / 1.5));
    world.rotation.y = tx * 0.45 + scroll * 0.6 + (1 - ei) * 0.9;
    world.rotation.x = ty * 0.2 + scroll * 0.15 + (1 - ei) * 0.25;
    world.position.set(anchor.x, anchor.y + scroll * 1.2, anchor.z - (1 - ei) * 14);

    /* A slow showcase picks one device at a time when nobody is pointing at one. */
    if (t > spotAt) { spot = (spot + 1) % items.length; while (!items[spot].g.visible) spot = (spot + 1) % items.length; spotAt = t + 4.2; }
    const idle = t - lastMove > 5;
    const focus = hovered || pinned || (idle && intro > 2.6 && !reduce ? items[spot] : null);

    items.forEach((it, i) => {
      const d = it.d, e = easeOut(Math.min(1, Math.max(0, (intro - 0.3 - it.delay) / 1.1)));
      const want = focus === it ? 1 : 0;
      it.lift += (want - it.lift) * Math.min(1, dt * 6);
      const L = easeInOut(it.lift), spread = 1 + scroll * 0.35;
      const bob = Math.sin(t * 0.9 + i * 1.7) * 0.12;
      it.g.position.set(it.base[0] * spread, it.base[1] + bob + L * 0.2, it.base[2] - (1 - e) * 10 + L * (d.tv ? 1.6 : 1.3));
      it.g.rotation.set(
        THREE.MathUtils.lerp(d.rot[0] + Math.sin(t * 0.6 + i) * 0.03, 0, L),
        THREE.MathUtils.lerp(d.rot[1] + Math.sin(t * 0.45 + i) * 0.06, -world.rotation.y * 0.6, L) + (1 - e) * 1.4,
        THREE.MathUtils.lerp(d.rot[2], 0, L));
      it.g.scale.setScalar((0.5 + 0.5 * e) * (1 + L * 0.06));
      it.halo.material.opacity = 0.16 + L * 0.5;
      const u = it.mat.uniforms;
      u.uPower.value = Math.min(1, Math.max(0, (intro - 1.0 - it.delay * 2) / 0.8));
      u.uGlare.value = ((t * 0.12 + i * 0.37) % 1.6) * 1.4 - 0.4 + world.rotation.y * 0.4;
      /* Swipe to the next real screen every few seconds. */
      if (d.screens.length > 1 && !reduce) {
        if (it.swapT < 0 && t > it.swapAt) it.swapT = 0;
        if (it.swapT >= 0) {
          it.swapT += dt / 0.9;
          u.uMix.value = Math.min(1, it.swapT);
          if (it.swapT >= 1) {
            it.idx = it.next; it.next = (it.next + 1) % d.screens.length;
            u.uA.value = tex[d.screens[it.idx]]; u.uB.value = tex[d.screens[it.next]];
            u.uMix.value = 0; it.swapT = -1; it.swapAt = t + 3.4 + (i % 3) * 0.6;
          }
        }
      }
    });
    flutter.rotation.y = t * 0.55;
    flutter.position.y = 2.9 + Math.sin(t * 0.8) * 0.12;
    ring1.rotation.z = t * 0.08; ring2.rotation.z = -t * 0.11;
    packets.forEach(p => { const a = p.a + t * p.s; p.m.position.set(Math.cos(a) * p.r, Math.sin(a) * p.r, 0); });
    floorMat.uniforms.uTime.value = t;
    rimA.position.x = -6 + Math.sin(t * 0.35) * 2.5;
    rimB.position.y = -3 + Math.cos(t * 0.3) * 2;
    dust.rotation.y = t * 0.02 + tx * 0.2;
    dust.rotation.x = ty * 0.08;
    bloom.strength = (small ? 0.6 : 0.75) + (1 - Math.min(1, intro / 2.2)) * 0.9;
    composer.render();

    tags.forEach(({ el, p }) => {
      proj.copy(p).applyMatrix4(cluster.matrixWorld).project(camera);
      el.style.transform = `translate(${(proj.x * 0.5 + 0.5) * r.width}px,${(-proj.y * 0.5 + 0.5) * r.height}px) translate(-50%,-50%)`;
      el.style.opacity = intro > 2.2 ? '' : '0';
    });
    if (focus && focus.lift > 0.5) {
      const d = focus.d;
      top.set(0, d.tv ? -1.55 : 2.5, 0.2);
      focus.g.localToWorld(top);
      proj.copy(top).project(camera);
      const cardKey = d.id + (pinned === focus ? ':pinned' : '');
      if (card.dataset.key !== cardKey) {
        card.dataset.key = cardKey;
        card.style.setProperty('--app', d.tint);
        card.children[0].textContent = d.name;
        card.children[1].textContent = d.line;
        card.children[2].textContent = touch ? (pinned === focus ? 'Tap again to open' : 'Tap to explore') : 'Click to view project';
      }
      card.style.transform = `translate(${(proj.x * 0.5 + 0.5) * r.width}px,${(-proj.y * 0.5 + 0.5) * r.height}px) translate(-50%,${d.tv ? '18px' : '-100%'})`;
      card.classList.add('on');
    } else card.classList.remove('on');
    hint.classList.toggle('on', intro > 3);
  }

  let last = 0;
  function loop() {
    if (running) return;
    running = true;
    last = clock.getElapsedTime();
    const tick = () => {
      if (!visible || document.hidden) { running = false; return; }
      const t = clock.getElapsedTime(), dt = Math.min(0.05, t - last);
      last = t;
      render(t, t, dt);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  if (reduce) {
    const still = () => render(0, 4, 1);
    still();
    new ResizeObserver(still).observe(hero);
  } else {
    loop();
  }
  hero.classList.add('has-3d-ready');
}

/* Screen shader: rounded corners, a light sweep that swipes to the next real screenshot,
   a power-on scan when the device arrives, and a moving glass glare. */
function screenMaterial(a, b, [w, h, radius], tint) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uA: { value: a }, uB: { value: b }, uMix: { value: 0 }, uPower: { value: 0 }, uGlare: { value: -1 },
      uSize: { value: new THREE.Vector2(w, h) }, uRadius: { value: radius }, uTint: { value: tint }
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uA; uniform sampler2D uB; uniform float uMix; uniform float uPower; uniform float uGlare;
      uniform vec2 uSize; uniform float uRadius; uniform vec3 uTint; varying vec2 vUv;
      float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + vec2(r); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
      void main(){
        vec2 p = (vUv - 0.5) * uSize;
        float d = sdBox(p, uSize * 0.5, uRadius);
        float aa = fwidth(d);
        float alpha = 1.0 - smoothstep(-aa, aa, d);
        if (alpha <= 0.0) discard;
        float edge = 1.0 - uMix * 1.1;
        float m = smoothstep(edge - 0.012, edge + 0.012, vUv.y);
        vec3 col = mix(texture2D(uA, vUv).rgb, texture2D(uB, vUv).rgb, m) * 0.86;
        float sk = (vUv.y - edge) * 70.0; float sweep = exp(-sk * sk) * step(0.0001, uMix) * step(uMix, 0.9999);
        col += uTint * sweep * 1.6;
        float band = abs(vUv.y - 0.5), open = uPower * 0.52;
        float shown = 1.0 - smoothstep(open - 0.01, open, band);
        col = mix(vec3(0.004, 0.008, 0.016), col, shown);
        float bk = (band - open) * 90.0; col += uTint * exp(-bk * bk) * (1.0 - uPower) * 2.5 * step(0.001, uPower);
        float glare = (1.0 - smoothstep(0.0, 0.14, abs(vUv.x * 0.55 + vUv.y - uGlare))) * 0.09;
        col += vec3(glare) * uPower;
        col *= mix(0.7, 1.0, smoothstep(0.0, 0.035, -d));
        gl_FragColor = vec4(col, alpha);
      }`,
    transparent: true
  });
}

function easeOut(x) { return 1 - Math.pow(1 - x, 3); }
function easeInOut(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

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

/* Start last, so every constant above is ready before the scene is built. */
if (hero && slot) start().then(r => note(r || 'started')).catch(e => { hero.classList.remove('has-3d', 'has-3d-ready'); note('error ' + (e && e.message)); });
