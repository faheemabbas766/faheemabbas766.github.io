/* Immersive 3D layer: a rotating constellation field, pointer-driven tilt and depth reveals.
   Everything here is decorative; the page reads the same without it. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const small = innerWidth < 720;

  /* 1. Constellation field: points in a 3D volume, projected with perspective. */
  const canvas = document.createElement('canvas');
  canvas.id = 'fx-space';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1;
  const count = small ? 70 : 150;
  const pts = Array.from({ length: count }, () => ({
    x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: (Math.random() - 0.5) * 2,
    s: Math.random() * 1.2 + 0.4, hue: Math.random() < 0.18 ? 165 : 198
  }));
  const stars = Array.from({ length: small ? 90 : 220 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 0.9 + 0.2, t: Math.random() * 6.28 }));
  let mx = 0, my = 0, tx = 0, ty = 0, angle = 0, scrollY0 = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(time) {
    ctx.clearRect(0, 0, w, h);
    tx += (mx - tx) * 0.04; ty += (my - ty) * 0.04;
    angle += reduce ? 0 : 0.0009;
    const scrollTilt = (scrollY - scrollY0) * 0.0004;
    for (const s of stars) {
      const a = 0.25 + 0.35 * Math.sin(time * 0.0012 + s.t);
      ctx.fillStyle = `rgba(200,225,255,${a})`;
      ctx.beginPath(); ctx.arc(s.x * w + tx * 6, (s.y * h - scrollY * 0.05 % h + h) % h, s.r, 0, 6.283); ctx.fill();
    }
    const ca = Math.cos(angle + tx * 0.25), sa = Math.sin(angle + tx * 0.25);
    const cb = Math.cos(0.35 + ty * 0.2 + scrollTilt), sb = Math.sin(0.35 + ty * 0.2 + scrollTilt);
    const fov = Math.min(w, h) * 0.9, cx = w * 0.5, cy = h * 0.5;
    const proj = pts.map(p => {
      let x = p.x * ca - p.z * sa, z = p.x * sa + p.z * ca;
      let y = p.y * cb - z * sb; z = p.y * sb + z * cb;
      const k = fov / (z + 2.6);
      return { x: cx + x * k * 1.25, y: cy + y * k, z, k, p };
    });
    const linkDist = small ? 90 : 130;
    ctx.lineWidth = 0.6;
    for (let i = 0; i < proj.length; i++) {
      const a = proj[i];
      for (let j = i + 1; j < proj.length; j++) {
        const b = proj[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
        if (d < linkDist * linkDist) {
          const o = (1 - Math.sqrt(d) / linkDist) * 0.22 * (1.4 - (a.z + b.z) * 0.3);
          ctx.strokeStyle = `rgba(76,201,255,${o})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    for (const q of proj) {
      const depth = Math.max(0.15, 1 - (q.z + 1) / 2.4);
      const r = q.p.s * q.k / 260;
      const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 4);
      g.addColorStop(0, `hsla(${q.p.hue},100%,75%,${0.9 * depth})`);
      g.addColorStop(1, `hsla(${q.p.hue},100%,60%,0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, r * 4, 0, 6.283); ctx.fill();
    }
    if (!reduce && !document.hidden) requestAnimationFrame(frame);
  }

  resize();
  addEventListener('resize', resize, { passive: true });
  addEventListener('pointermove', e => { mx = e.clientX / w - 0.5; my = e.clientY / h - 0.5; }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !reduce) requestAnimationFrame(frame); });
  requestAnimationFrame(frame);

  /* 2. Hero stage: the portrait and orbiting app icons lean toward the pointer. */
  const stage = document.querySelector('.stage3d');
  const hero = document.querySelector('.hero');
  if (stage && hero && finePointer && !reduce) {
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      stage.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
      stage.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 10}deg`);
    });
    hero.addEventListener('pointerleave', () => { stage.style.setProperty('--ry', '0deg'); stage.style.setProperty('--rx', '0deg'); });
  }

  /* 3. Tilt cards in 3D with a moving light. */
  const tiltSel = '.work-card,.pr-card,.service-grid article,.contact-card,.value-card,.stat-card,.profile-summary,.work-end,.contact-banner';
  if (finePointer && !reduce) {
    document.querySelectorAll(tiltSel).forEach(el => {
      el.setAttribute('data-tilt', '');
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', `${(px - 0.5) * 9}deg`);
        el.style.setProperty('--rx', `${-(py - 0.5) * 9}deg`);
        el.style.setProperty('--gx', `${px * 100}%`);
        el.style.setProperty('--gy', `${py * 100}%`);
        el.classList.add('is-tilting');
      });
      el.addEventListener('pointerleave', () => el.classList.remove('is-tilting'));
    });
  }

  /* 4. Sections rise out of depth as they scroll into view. */
  if (!reduce && 'IntersectionObserver' in window) {
    const targets = document.querySelectorAll('main > section:not(.hero):not(.story), .work-card, .pr-card, .service-grid article, .timeline-card, .contact-card, .value-card');
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        el.classList.add('fx-in');
        io.unobserve(el);
        setTimeout(() => el.classList.remove('fx-reveal', 'fx-in'), 700);
      });
    }, { rootMargin: '0px 0px 10% 0px' });
    targets.forEach((el, i) => {
      if (el.getBoundingClientRect().top < innerHeight * 1.05) return;
      el.classList.add('fx-reveal');
      el.style.transitionDelay = `${(i % 3) * 50}ms`;
      io.observe(el);
    });
  }
  /* 5. A soft light that follows the cursor across the page. */
  if (finePointer && !reduce) {
    const light = document.createElement('div');
    light.className = 'cursor-light';
    light.setAttribute('aria-hidden', 'true');
    document.body.appendChild(light);
    let lx = innerWidth / 2, ly = innerHeight / 3, cx = lx, cy = ly;
    addEventListener('pointermove', e => { lx = e.clientX; ly = e.clientY; }, { passive: true });
    const follow = () => { cx += (lx - cx) * 0.12; cy += (ly - cy) * 0.12; light.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(follow); };
    requestAnimationFrame(follow);
  }
})();
