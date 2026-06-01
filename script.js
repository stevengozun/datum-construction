// ===== Datum Construction — interactions =====

// Year
document.getElementById('year').textContent = new Date().getFullYear();

// Sticky nav shadow
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 10);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Mobile menu
const toggle = document.getElementById('navToggle');
const links = document.getElementById('navLinks');
toggle.addEventListener('click', () => links.classList.toggle('open'));
links.querySelectorAll('a').forEach(a =>
  a.addEventListener('click', () => links.classList.remove('open'))
);

// Animated stat counters
const animateCount = (el) => {
  const target = +el.dataset.count;
  const dur = 1400;
  const start = performance.now();
  const tick = (now) => {
    const p = Math.min((now - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

// Reveal-on-scroll + counters
const revealEls = document.querySelectorAll('[data-reveal]');
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.15 });
revealEls.forEach(el => io.observe(el));

const statObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.querySelectorAll('[data-count]').forEach(animateCount);
      statObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.4 });
const statsRow = document.querySelector('.hero__stats');
if (statsRow) statObserver.observe(statsRow);

// Lightbox
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');
document.querySelectorAll('[data-lightbox]').forEach(item => {
  item.addEventListener('click', (ev) => {
    const img = item.querySelector('img');
    // Skip if image failed to load (placeholder shown)
    if (item.classList.contains('ph') || !img.complete || img.naturalWidth === 0) {
      ev.preventDefault();
      return;
    }
    ev.preventDefault();
    lightboxImg.src = item.getAttribute('href');
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
  });
});
const closeLightbox = () => {
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  lightboxImg.src = '';
};
lightboxClose.addEventListener('click', closeLightbox);
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

// Contact form (front-end demo)
function handleSubmit(e) {
  e.preventDefault();
  const note = document.getElementById('formNote');
  const name = e.target.name.value.trim();
  note.textContent = `Thanks${name ? ', ' + name : ''} — we'll be in touch within one business day.`;
  e.target.reset();
  return false;
}

// ===== Hero 3D construction scene (Three.js) =====
(function () {
  const canvas = document.getElementById('heroCanvas');
  if (!canvas || !window.THREE) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xeef2f7, 16, 40);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 8.5, 13);
  camera.lookAt(0, 1.4, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);

  // Lighting
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc4d0de, 0.95));
  const key = new THREE.DirectionalLight(0xffffff, 0.7);
  key.position.set(7, 14, 9);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x2e9fe0, 0.28); // logo blue rim
  fill.position.set(-9, 6, -6);
  scene.add(fill);

  // "Blueprint city" — buildings under construction
  const city = new THREE.Group();
  city.rotation.y = Math.PI / 7;
  scene.add(city);

  const palette = [0xcdd8e4, 0xb7c4d4, 0xa9b7c9, 0x2e9fe0, 0xffffff]; // steel + logo blue
  const GRID = 9, S = 1.35;
  const geo = new THREE.BoxGeometry(0.92, 1, 0.92);
  const edgeGeo = new THREE.EdgesGeometry(geo);
  const buildings = [];

  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const dist = Math.hypot(i - (GRID - 1) / 2, j - (GRID - 1) / 2);
      const h = Math.max(0.5, 3.6 - dist * 0.5 + Math.random() * 1.6);
      const isGold = Math.random() < 0.08; // gold accent buildings
      const color = isGold ? 0xf5c518 : palette[(Math.random() * palette.length) | 0];

      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
      const x = (i - (GRID - 1) / 2) * S, z = (j - (GRID - 1) / 2) * S;
      mesh.position.set(x, h / 2, z);
      mesh.scale.y = h;

      const edge = new THREE.LineSegments(
        edgeGeo,
        new THREE.LineBasicMaterial({ color: 0x1f7fbe, transparent: true, opacity: 0.22 })
      );
      edge.position.copy(mesh.position);
      edge.scale.copy(mesh.scale);

      city.add(mesh, edge);
      buildings.push({ mesh, edge, baseH: h, phase: Math.random() * Math.PI * 2, amp: 0.12 + Math.random() * 0.4 });
    }
  }

  // Blueprint ground grid
  const grid = new THREE.GridHelper(GRID * S * 1.5, GRID * 2, 0x2e9fe0, 0x9fb6cc);
  grid.material.transparent = true;
  grid.material.opacity = 0.18;
  grid.position.y = 0.002;
  city.add(grid);

  // Pointer parallax
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  window.addEventListener('pointermove', (e) => {
    tmx = e.clientX / window.innerWidth - 0.5;
    tmy = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  function resize() {
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || canvas.parentElement.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (reduce) renderer.render(scene, camera);
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize);
  resize();

  const start = performance.now();
  function frame(now) {
    const t = (now - start) / 1000;
    city.rotation.y = Math.PI / 7 + t * 0.05;
    mx += (tmx - mx) * 0.04;
    my += (tmy - my) * 0.04;
    camera.position.x = mx * 3.5;
    camera.position.y = 8.5 - my * 2;
    camera.lookAt(0, 1.4, 0);
    for (const b of buildings) {
      const h = b.baseH + Math.sin(t * 0.8 + b.phase) * b.amp;
      b.mesh.scale.y = h; b.mesh.position.y = h / 2;
      b.edge.scale.y = h; b.edge.position.y = h / 2;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  if (reduce) renderer.render(scene, camera);
  else requestAnimationFrame(frame);
})();

// ===== Interactions: scroll progress, reveal stagger, scrollspy =====
(function () {
  // Scroll progress bar
  const bar = document.getElementById('scrollProgress');
  const onProg = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const p = max > 0 ? (window.scrollY || h.scrollTop) / max : 0;
    if (bar) bar.style.width = (p * 100) + '%';
  };
  onProg();
  window.addEventListener('scroll', onProg, { passive: true });
  window.addEventListener('resize', onProg);

  // Stagger reveal among siblings (cascade effect)
  document.querySelectorAll('[data-reveal]').forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.hasAttribute('data-reveal'));
    const idx = sibs.indexOf(el);
    if (idx > 0) el.style.transitionDelay = Math.min(idx * 70, 350) + 'ms';
  });

  // Scrollspy — highlight the nav link of the section in view
  const links = [...document.querySelectorAll('.nav__links a:not(.nav__cta)')];
  const map = new Map();
  links.forEach(a => {
    const id = a.getAttribute('href');
    if (id && id.startsWith('#')) {
      const sec = document.querySelector(id);
      if (sec) map.set(sec, a);
    }
  });
  if (map.size && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          links.forEach(l => l.classList.remove('active'));
          const a = map.get(e.target);
          if (a) a.classList.add('active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((a, sec) => spy.observe(sec));
  }
})();
