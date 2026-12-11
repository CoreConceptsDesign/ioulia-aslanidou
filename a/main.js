// Proposal A, "Fold". The page is a sheet of their paper: scrolling folds it away along the
// diagonal of their mark, corner first, and the Ennea rooftop is underneath. The same fold lifts
// the corner of every project print to show a second view.
import { boot, rollNumbers, whileVisible } from '../src/shared/common.js';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

const { gsap, ScrollTrigger, still, root } = boot({ variant: 'a' });
gsap.registerPlugin(SplitText, DrawSVGPlugin);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- fold geometry ----------
   A sheet W x H is folded along a line: every point P with (P - C)·u < s (the corner side) is
   turned over and lands mirrored across the line. C is the corner, u the unit direction from the
   corner into the sheet, s how far the crease sits from the corner. */
const side = (p, C, u, s) => (p[0] - C[0]) * u[0] + (p[1] - C[1]) * u[1] - s;
function clipHalf(poly, C, u, s, keepSheet) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const fa = keepSheet ? side(a, C, u, s) : -side(a, C, u, s);
    const fb = keepSheet ? side(b, C, u, s) : -side(b, C, u, s);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
const mirror = (p, C, u, s) => { const d = side(p, C, u, s); return [p[0] - 2 * d * u[0], p[1] - 2 * d * u[1]]; };
function fold(W, H, C, u, s) {
  const rect = [[0, 0], [W, 0], [W, H], [0, H]];
  const sheet = clipHalf(rect, C, u, s, true);
  const part = clipHalf(rect, C, u, s, false);
  const flap = part.map((p) => mirror(p, C, u, s));
  const crease = sheet.filter((p) => Math.abs(side(p, C, u, s)) < 0.01);
  return { sheet, part, flap, crease };
}
const pts = (poly) => poly.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
const cssPoly = (poly) => (poly.length > 2 ? `polygon(${poly.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})` : 'polygon(0 0, 0 0, 0 0)');

/* ---------- moods: one live ground, a tint per section ---------- */
const moods = [['.hero', 'paper'], ['.intro', 'paper'], ['.practices', 'cool'], ['.work', 'warm'], ['.yacht', 'sea'], ['.studio', 'paper'], ['.words', 'warm'], ['.contact', 'deep']];
moods.forEach(([sel, mood]) => {
  const el = $(sel);
  if (!el) return;
  ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (st) => st.isActive && root.style.setProperty('--ground', `var(--m-${mood})`) });
});

/* ---------- header: glass once it is over a photo or the page has moved on ---------- */
let heroProg = 0;
const setHead = () => root.classList.toggle('hd-solid', scrollY > 4 && !(heroProg < 0.34 && scrollY < innerHeight * 3));
addEventListener('scroll', setHead, { passive: true });

/* ---------- 1. hero: the sheet folds away ---------- */
const pin = $('.hero-pin');
const paper = $('[data-paper]');
const back = paper.cloneNode(true);
back.removeAttribute('data-paper');
back.classList.add('paper-back');
back.setAttribute('aria-hidden', 'true');
back.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
back.querySelectorAll('.sr-only').forEach((n) => n.remove());
$('.fold-under').after(back);

const shadowEl = $('.fold-shadow'), creaseEl = $('.fold-crease'), paperClip = $('.fold-paper-clip'), holeClip = $('.fold-hole-clip');
const holeGrad = $('#holeGrad');
const heroImg = $('.hero-photo img');
const heroCap = $('.hero-cap');
const U = [-Math.SQRT1_2, -Math.SQRT1_2];
let W = 0, H = 0, D = 0, breath = 0, pull = 0;
const rest = () => Math.max(56, Math.min(W, H) * 0.12);

function drawHero() {
  const C = [W, H];
  let s;
  if (still) s = Math.min(W, H) * 0.34;
  else {
    const e = gsap.parseEase('power1.inOut')(Math.min(1, heroProg / 0.8));
    const r = rest();
    s = r + (breath + pull) * (1 - Math.min(1, heroProg * 6)) + (D + 60 - r) * e;
  }
  const { sheet, part, flap, crease } = fold(W, H, C, U, s);
  paper.style.clipPath = cssPoly(sheet);
  paperClip.setAttribute('points', pts(sheet));
  holeClip.setAttribute('points', pts(part));
  // the shadow the lifted flap throws on the sheet, a little further out than the flap itself
  const lift = Math.min(1, s / 260);
  shadowEl.setAttribute('points', pts(part.map((p) => mirror(p, C, U, s - 10 * lift))));
  shadowEl.style.opacity = (0.35 + 0.25 * lift).toFixed(2);
  // the back of the sheet: the same page mirrored across the crease, cut to the folded part
  const t = (W + H) - Math.SQRT2 * s;
  back.style.transform = `matrix(0,-1,-1,0,${t.toFixed(1)},${t.toFixed(1)})`;
  back.style.clipPath = cssPoly(part);
  const g0 = D - s; // the crease, along the 135deg gradient line of the box (0 at top left, D at C)
  back.style.backgroundImage = `linear-gradient(135deg, transparent ${(g0 - 1).toFixed(0)}px, var(--flap-a) ${g0.toFixed(0)}px, var(--flap-b) ${(g0 + s * 0.16).toFixed(0)}px, var(--flap-c) ${(g0 + s * 0.62).toFixed(0)}px, var(--flap-d) ${D.toFixed(0)}px)`;
  // shade on the photo along the crease, and the teal hairline of their mark
  const q = [C[0] + U[0] * s, C[1] + U[1] * s];
  holeGrad.setAttribute('x1', q[0]); holeGrad.setAttribute('y1', q[1]);
  holeGrad.setAttribute('x2', q[0] - U[0] * 90); holeGrad.setAttribute('y2', q[1] - U[1] * 90);
  if (crease.length === 2) {
    creaseEl.setAttribute('x1', crease[0][0]); creaseEl.setAttribute('y1', crease[0][1]);
    creaseEl.setAttribute('x2', crease[1][0]); creaseEl.setAttribute('y2', crease[1][1]);
    creaseEl.style.opacity = 1;
  } else creaseEl.style.opacity = 0;
}
function measureHero() { W = pin.clientWidth; H = pin.clientHeight; D = (W + H) / Math.SQRT2; drawHero(); }
measureHero();
addEventListener('resize', measureHero);

if (still) {
  gsap.set(heroCap, { autoAlpha: 1 });
} else {
  ScrollTrigger.create({
    trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: (st) => {
      heroProg = st.progress;
      drawHero();
      setHead();
      heroImg.style.setProperty('--ph-s', (1.1 - 0.1 * Math.min(1, heroProg / 0.85)).toFixed(4));
      const capOn = heroProg > 0.74;
      if (capOn !== heroCap._on) { heroCap._on = capOn; gsap.to(heroCap, { autoAlpha: capOn ? 1 : 0, y: capOn ? 0 : 10, duration: 0.6, ease: 'power2.out' }); }
    },
  });
  // at rest the corner breathes, and on a desktop the pointer near the corner lifts it
  const tick = () => { if (heroProg < 0.2) { breath = Math.sin(performance.now() / 900) * 5 + 5; drawHero(); } };
  whileVisible(pin, () => gsap.ticker.add(tick), () => gsap.ticker.remove(tick));
  if (fine) {
    const toPull = gsap.quickTo({ get v() { return pull; }, set v(x) { pull = x; } }, 'v', { duration: 0.7, ease: 'power3.out' });
    pin.addEventListener('pointermove', (e) => {
      const r = pin.getBoundingClientRect();
      const d = Math.hypot(r.right - e.clientX, r.bottom - e.clientY);
      toPull(d < 420 ? (420 - d) * 0.42 : 0);
    });
    pin.addEventListener('pointerleave', () => toPull(0));
  }
}

/* ---------- lines that rise from behind their own mask (widened so no letter is cut) ---------- */
function riseLines(el, opts = {}) {
  const split = new SplitText(el, { type: 'lines', linesClass: 'ln' });
  split.lines.forEach((l) => { const m = document.createElement('span'); m.className = 'ln-mask'; l.before(m); m.append(l); });
  gsap.set(split.lines, { yPercent: 108 });
  return gsap.to(split.lines, { yPercent: 0, duration: 1.15, ease: 'expo.out', stagger: 0.09, ...opts, onComplete: () => el.querySelectorAll('.ln-mask').forEach((m) => m.classList.add('done')) });
}

/* ---------- preloader, then the wordmark ---------- */
function heroIn() {
  if (still) return;
  const lines = $$('.mark-word .mw-l', paper);
  lines.forEach((l) => { const i = document.createElement('span'); i.className = 'mw-inner'; i.append(...l.childNodes); const m = document.createElement('span'); m.className = 'ln-mask'; m.append(i); l.append(m); });
  gsap.fromTo($$('.mw-inner', paper), { yPercent: 110 }, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.1, onComplete: () => $$('.ln-mask', paper).forEach((m) => m.classList.add('done')) });
  gsap.fromTo($$('.paper-foot > *', paper), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power2.out', delay: 0.55, stagger: 0.1 });
  // the back of the sheet shows the same wordmark through the paper, already in place
}
function runPre() {
  const pre = $('.pre');
  if (!root.classList.contains('preload') || !pre) return heroIn();
  try { sessionStorage.setItem('ioulia-pre-a', '1'); } catch (e) { /* private mode */ }
  const mark = $('.pre-mark'), flap = $('.pre-flap');
  // the corner of the mark folds away along its own hairline: a squash across that line
  const n = [Math.SQRT1_2, Math.SQRT1_2], Q = [30.685, 10.695];
  const foldTo = (k) => {
    const a = 1 + (k - 1) * n[0] * n[0], b = (k - 1) * n[0] * n[1], d = 1 + (k - 1) * n[1] * n[1];
    const e = Q[0] - (a * Q[0] + b * Q[1]), f = Q[1] - (b * Q[0] + d * Q[1]);
    flap.setAttribute('transform', `matrix(${a} ${b} ${b} ${d} ${e} ${f})`);
  };
  const k = { v: 1 };
  const tl = gsap.timeline({ onComplete: () => { root.classList.remove('preload'); gsap.set(pre, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
  tl.fromTo('.pre-hair', { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.9, ease: 'power2.inOut' })
    .fromTo('.pre-sheet, .pre-hole, .pre-flap', { scaleX: 0, svgOrigin: '60 20' }, { scaleX: 1, svgOrigin: '60 20', duration: 0.8, ease: 'expo.out' }, '-=0.3')
    .to(k, { v: 0, duration: 0.6, ease: 'power2.in', onUpdate: () => foldTo(k.v) }, '+=0.1')
    .set(flap, { autoAlpha: 0 })
    .add(() => {
      const logo = $('.hd-logo svg').getBoundingClientRect();
      const m = mark.getBoundingClientRect();
      const unit = m.width / 64; // the mark's viewBox is 64 wide (60 plus a margin)
      const tw = logo.width * (60 / 190);
      const sc = tw / (60 * unit);
      gsap.to(mark, { x: logo.left - m.left - 2 * unit * sc, y: logo.top - m.top - 2 * unit * sc, scale: sc, transformOrigin: '0% 0%', duration: 0.9, ease: 'expo.inOut' });
      const bg = getComputedStyle(pre).backgroundColor.replace(/^rgba?\(([^,]+),([^,]+),([^,)]+).*$/, 'rgba($1,$2,$3,0)');
      gsap.to(pre, { backgroundColor: bg, duration: 0.6, delay: 0.35 });
      gsap.delayedCall(0.45, heroIn);
    }, '+=0.25')
    .to({}, { duration: 1 });
}
if (document.fonts?.ready) document.fonts.ready.then(runPre); else runPre();

/* ---------- 2. intro: the sketch turns into its render ---------- */
if (!still) riseLines($('.intro-h'), { scrollTrigger: { trigger: '.intro-h', start: 'top 82%' } });
const duo = $('[data-duo]');
if (duo) {
  const frame = $('.duo-frame', duo), states = $$('.duo-state b', duo);
  const set = (p) => { // p 0..1: the diagonal wipe from the sketch to the render
    const a = -12 + p * 124, b = a - 24;
    frame.style.setProperty('--wa', `${a}%`); frame.style.setProperty('--wb', `${b}%`);
    frame.style.setProperty('--wm', `${(a + b) / 2}%`); frame.style.setProperty('--wo', p > 0.02 && p < 0.98 ? 1 : 0);
    states[0].classList.toggle('on', p < 0.5); states[1].classList.toggle('on', p >= 0.5);
  };
  if (still) set(0);
  else {
    const st = { p: 0 };
    const loop = gsap.timeline({ repeat: -1, paused: true, onUpdate: () => set(st.p) })
      .to(st, { p: 1, duration: 2.2, ease: 'power2.inOut' }, 1.4)
      .to(st, { p: 0, duration: 2.2, ease: 'power2.inOut' }, '+=3.2');
    set(0);
    whileVisible(duo, () => loop.play(), () => loop.pause());
  }
}

/* ---------- 3. practices: the leaflet opens flat ---------- */
const leaflet = $('[data-leaflet]');
const leaves = $$('.leaf', leaflet);
const faces = $$('.leaf-face', leaflet);
const wide = matchMedia('(min-width: 900px)');
// each practice mark: a faint printed copy, and a pen that traces it line by line, lifts and starts again
$$('.pr-ico', leaflet).forEach((svg, k) => {
  const base = svg.querySelector('g');
  base.classList.add('pr-base');
  base.querySelectorAll('*').forEach((p) => p.setAttribute('vector-effect', 'non-scaling-stroke'));
  if (still) return;
  const pen = base.cloneNode(true);
  pen.classList.replace('pr-base', 'pr-pen');
  const vb = svg.viewBox.baseVal;
  pen.setAttribute('stroke-width', (1.5 / Math.min(60 / vb.width, 60 / vb.height)).toFixed(2));
  svg.append(pen);
  const parts = [...pen.children];
  parts.forEach((p) => { p.removeAttribute('vector-effect'); const L = p.getTotalLength(); p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = L; p._L = L; });
  const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.6, delay: k * 0.7 });
  parts.forEach((p) => tl.to(p, { strokeDashoffset: 0, duration: Math.max(0.28, p._L / 170), ease: 'power1.inOut' }, '>-0.12'));
  tl.to(pen, { opacity: 0, duration: 0.9, ease: 'power1.in' }, '+=1.4')
    .set(parts, { strokeDashoffset: (i, p) => p._L })
    .set(pen, { opacity: 1 });
  whileVisible(svg.closest('.leaf-face'), () => tl.play(), () => tl.pause());
});
function setLeaflet(a) {
  const pw = leaves[0].offsetWidth;
  const rad = (a * Math.PI) / 180;
  const shift = (4 * pw - 4 * pw * Math.cos(rad)) / 2;
  leaves.forEach((l, i) => {
    const ang = i === 0 ? a : i % 2 ? -2 * a : 2 * a;
    l.style.transform = i === 0 ? `translateX(${shift.toFixed(1)}px) rotateY(${ang.toFixed(2)}deg)` : `rotateY(${ang.toFixed(2)}deg)`;
  });
  const sn = Math.sin(rad);
  faces.forEach((f, i) => {
    const lit = i % 2 === 0;
    f.style.setProperty('--sh-a', (lit ? 0.02 : 0.1) * sn * 2);
    f.style.setProperty('--sh-b', (lit ? 0.12 : 0.34) * sn);
  });
}
let leafCtx = null;
function buildLeaflet() {
  leafCtx?.revert();
  leafCtx = gsap.context(() => {
    if (still) { setLeaflet(0); return; }
    if (wide.matches) {
      // no pin: it opens while it rises up the screen and lies flat by the time it is fully in view
      const st = { a: 62 };
      setLeaflet(st.a);
      gsap.to(st, { a: 0, ease: 'power2.out', onUpdate: () => setLeaflet(st.a), scrollTrigger: { trigger: leaflet, start: 'top 92%', end: 'top 32%', scrub: 0.5 } });
    } else {
      leaves.forEach((l) => { l.style.transform = ''; });
      faces.forEach((f) => {
        gsap.fromTo(f, { rotateX: -78, autoAlpha: 0.4, transformPerspective: 1200 }, { rotateX: 0, autoAlpha: 1, ease: 'none', scrollTrigger: { trigger: f, start: 'top 96%', end: 'top 55%', scrub: 0.5 } });
      });
    }
  }, leaflet);
}
buildLeaflet();
wide.addEventListener('change', () => { buildLeaflet(); ScrollTrigger.refresh(); });

/* ---------- 4. work: every print has a lifted corner ---------- */
$$('[data-print]').forEach((pr, idx) => {
  const front = $('.pr-front', pr), svg = $('.pr-fold', pr), flap = $('.pr-flap', pr);
  const NS = 'http://www.w3.org/2000/svg';
  const grad = document.createElementNS(NS, 'linearGradient');
  grad.id = `pg${idx}`;
  grad.setAttribute('gradientUnits', 'userSpaceOnUse');
  [['0', 'var(--flap-a)'], ['.2', 'var(--flap-b)'], ['.75', 'var(--flap-c)'], ['1', 'var(--flap-d)']].forEach(([o, c]) => {
    const st = document.createElementNS(NS, 'stop'); st.setAttribute('offset', o); st.style.stopColor = c; grad.append(st);
  });
  const defs = document.createElementNS(NS, 'defs'); defs.append(grad); svg.prepend(defs);
  flap.setAttribute('fill', `url(#pg${idx})`);
  let w = 0, h = 0;
  const pos = { x: 0, y: 0 }; // where the corner is pulled to, measured from the corner
  let breathe = 0;
  const draw = () => {
    const px = pos.x + breathe, py = pos.y + breathe;
    const len = Math.hypot(px, py);
    if (!w || len < 0.5) { front.style.clipPath = ''; flap.setAttribute('points', ''); return; }
    // the corner (w, h) is pulled to (w - px, h - py): the crease is the line halfway between
    const uu = [-px / len, -py / len];
    const s = len / 2;
    const { sheet, flap: fl } = fold(w, h, [w, h], uu, s);
    front.style.clipPath = cssPoly(sheet);
    flap.setAttribute('points', pts(fl));
    grad.setAttribute('x1', w + uu[0] * s); grad.setAttribute('y1', h + uu[1] * s);
    grad.setAttribute('x2', w + uu[0] * 2 * s); grad.setAttribute('y2', h + uu[1] * 2 * s);
  };
  const measure = () => { w = pr.clientWidth; h = pr.clientHeight; draw(); };
  new ResizeObserver(measure).observe(pr);
  const restR = () => Math.max(18, Math.min(w, h) * 0.07);
  pos.x = pos.y = 30;
  const toX = gsap.quickTo(pos, 'x', { duration: 0.6, ease: 'power3.out', onUpdate: draw });
  const toY = gsap.quickTo(pos, 'y', { duration: 0.6, ease: 'power3.out', onUpdate: draw });
  if (still) { measure(); return; }
  let hover = false;
  const home = () => { toX(restR()); toY(restR()); };
  if (fine) {
    pr.addEventListener('pointerenter', () => { hover = true; });
    pr.addEventListener('pointermove', (e) => {
      const r = pr.getBoundingClientRect();
      const lim = Math.min(w, h) * 0.95;
      const dx = Math.min(lim, Math.max(8, r.right - e.clientX)), dy = Math.min(lim, Math.max(8, r.bottom - e.clientY));
      // the corner is pulled toward the pointer, but never all the way past the middle
      toX(dx * 0.82); toY(dy * 0.82);
    });
    pr.addEventListener('pointerleave', () => { hover = false; home(); });
  }
  // a first lift when the print comes into view, then a slow breath while it is on screen
  let lifted = false;
  ScrollTrigger.create({ trigger: pr, start: 'top 78%', onEnter: () => {
    if (lifted) return;
    lifted = true;
    gsap.timeline().to(pos, { x: Math.min(w, h) * 0.42, y: Math.min(w, h) * 0.36, duration: 1.1, ease: 'power3.inOut', onUpdate: draw })
      .to(pos, { x: restR(), y: restR(), duration: 1.2, ease: 'power3.inOut', onUpdate: draw }, '+=0.5');
  } });
  const tick = () => { if (!hover) { breathe = Math.sin(performance.now() / 1100 + idx) * 4; draw(); } };
  whileVisible(pr, () => gsap.ticker.add(tick), () => gsap.ticker.remove(tick));
});

/* ---------- 5. yachting ---------- */
rollNumbers(document, { still });
if (!still) {
  gsap.fromTo('.y-shot img', { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.y-shot', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.y-d67 img', { scale: 1.08 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.y-d67', start: 'top bottom', end: 'bottom 40%', scrub: true } });
}
const sketch = $('[data-sketch]');
if (sketch && !still) {
  const frame = $('.ys-frame', sketch);
  const st = { d: 0, pen: 0 };
  const apply = () => { frame.style.setProperty('--draw', `${st.d}%`); frame.style.setProperty('--pen', st.pen); };
  apply();
  const loop = gsap.timeline({ repeat: -1, paused: true, onUpdate: apply })
    .set(st, { pen: 1 })
    .to(st, { d: 100, duration: 3.2, ease: 'power1.inOut' })
    .to(st, { pen: 0, duration: 0.3 })
    .to(st, { d: 100, duration: 6 })
    .to(frame, { autoAlpha: 0, duration: 0.6 })
    .set(st, { d: 0 })
    .to(frame, { autoAlpha: 1, duration: 0.01 });
  whileVisible(sketch, () => loop.play(), () => loop.pause());
}

/* ---------- 6. studio: her path, one place at a time ---------- */
const route = $$('[data-route] li');
if (route.length) {
  let i = route.length - 1;
  const show = () => route.forEach((li, k) => li.classList.toggle('on', k === i));
  show();
  if (!still) {
    let timer = null;
    whileVisible($('[data-route]'), () => { timer = setInterval(() => { i = (i + 1) % route.length; show(); }, 2400); }, () => clearInterval(timer));
  }
}

/* ---------- 7. words: one at a time, with a hairline that runs out ---------- */
const qs = $$('.q'), bar = $('.q-bar i'), count = $('.q-count b');
let qi = 0, barTween = null;
function showQ(n) {
  qi = (n + qs.length) % qs.length;
  qs.forEach((q, k) => q.classList.toggle('is-on', k === qi));
  count.textContent = qi + 1;
  if (still) return;
  barTween?.kill();
  barTween = gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 8, ease: 'none', onComplete: () => showQ(qi + 1) });
  if (!qVisible) barTween.pause();
}
let qVisible = false;
$$('[data-q]').forEach((b) => b.addEventListener('click', () => showQ(qi + Number(b.dataset.q))));
showQ(0);
whileVisible($('.words'), () => { qVisible = true; barTween?.play(); }, () => { qVisible = false; barTween?.pause(); });

/* ---------- 8. contact ---------- */
if (!still) riseLines($('.c-h'), { scrollTrigger: { trigger: '.c-h', start: 'top 85%' } });

/* soft entrances for the rest */
if (!still) {
  $$('.sec-h:not(.intro-h), .sec-p, .work-head, .pc-cap, .tblock, .st-photo, .route, .c-list, .c-act').forEach((el) => {
    gsap.from(el, { autoAlpha: 0, y: 24, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
}
document.fonts?.ready.then(() => ScrollTrigger.refresh());
