// Shared start-up for A and B: theme, music, smooth scroll, anchor links, the small-screen
// menu and the rolling numbers. Each version calls boot() and then builds its own sections.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initTheme } from './theme.js';
import { initSound } from './sound.js';

gsap.registerPlugin(ScrollTrigger);

// eleven cells, 0 to 9 and 0 again, so a wheel can roll from 9 over to 0 without spinning back
const CELLS = '01234567890'.split('').map((d) => `<span>${d}</span>`).join('');

// Fonts without equal-width digits (B's Big Shoulders): with fit on, each wheel takes the width of
// the digit it shows, eased between two digits while it rolls, so "0.10" never reads "0.1 0".
const widthCache = new Map();
function digitWidths(el) {
  const cs = getComputedStyle(el);
  const key = `${cs.fontWeight}|${cs.fontFamily}|${cs.fontStretch}`;
  if (widthCache.has(key)) return widthCache.get(key);
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;';
  el.append(probe);
  const fs = parseFloat(cs.fontSize) || 16;
  const w = [...'0123456789'].map((d) => { probe.textContent = d; return probe.getBoundingClientRect().width / fs; });
  probe.remove();
  if (document.fonts.status === 'loaded') widthCache.set(key, w);
  return w;
}
function fitWheel(strip, w) {
  const d = parseFloat(strip.style.getPropertyValue('--d')) || 0;
  const i = Math.floor(d) % 10, f = d - Math.floor(d);
  const a = w[i], b = w[(i + 1) % 10];
  strip.parentNode.style.width = `${(a + (b - a) * f).toFixed(4)}em`;
}

export function boot({ variant }) {
  const root = document.documentElement;
  const still = root.classList.contains('still');
  initTheme({ still, variant });
  initSound();

  let lenis = null;
  if (!still) {
    lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // anchor links glide to their section, under the fixed header
  const headerH = () => parseFloat(getComputedStyle(root).getPropertyValue('--head-h')) || 0;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(el, { offset: -headerH(), duration: 1.3 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - headerH() });
    history.replaceState(null, '', `#${id}`);
  });

  // small-screen menu (a sheet under the header)
  const menuBtn = document.querySelector('[data-menu]');
  const sheet = menuBtn ? document.getElementById(menuBtn.getAttribute('aria-controls')) : null;
  function closeMenu() {
    if (!menuBtn || menuBtn.getAttribute('aria-expanded') !== 'true') return;
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
    root.classList.remove('menu-open');
    lenis?.start();
    setTimeout(() => { if (menuBtn.getAttribute('aria-expanded') === 'false') sheet.hidden = true; }, 380);
  }
  if (menuBtn && sheet) {
    menuBtn.addEventListener('click', () => {
      if (menuBtn.getAttribute('aria-expanded') === 'true') return closeMenu();
      sheet.hidden = false;
      requestAnimationFrame(() => root.classList.add('menu-open'));
      menuBtn.setAttribute('aria-expanded', 'true');
      menuBtn.setAttribute('aria-label', 'Close menu');
      lenis?.stop();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
    matchMedia('(min-width: 1000px)').addEventListener('change', closeMenu);
  }

  return { gsap, ScrollTrigger, lenis, still, root };
}

// Rolling numbers. The page text keeps the real value (read by screen readers and shown on a
// still page); each digit becomes a strip that already sits on its final number, and rolls up
// from zero when it first comes into view, so a half-seen counter never shows a wrong figure.
export function rollNumbers(scope, { still, fit = false }) {
  scope.querySelectorAll('[data-roll]').forEach((el) => {
    const txt = el.textContent.trim();
    el.classList.add('roll');
    if (still) return;
    el.textContent = '';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = txt;
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    const strips = [];
    for (const ch of txt) {
      if (/\d/.test(ch)) {
        const col = document.createElement('span');
        col.className = 'od';
        const strip = document.createElement('span');
        strip.className = 'od-strip';
        strip.style.setProperty('--d', ch);
        strip.innerHTML = CELLS;
        col.append(strip);
        vis.append(col);
        strips.push([strip, +ch]);
      } else {
        const s = document.createElement('span');
        s.textContent = ch;
        vis.append(s);
      }
    }
    el.append(sr, vis);
    let w = null;
    const fitAll = () => { if (!fit) return; w = digitWidths(el); strips.forEach(([s]) => fitWheel(s, w)); };
    if (fit) { vis.querySelectorAll('.od').forEach((c) => c.classList.add('fit')); fitAll(); document.fonts.ready.then(fitAll); }
    let rolled = false;
    ScrollTrigger.create({
      trigger: el, start: 'top 88%',
      onEnter: () => !rolled && (rolled = true) && strips.forEach(([s, d], i) => gsap.fromTo(s, { '--d': 0 }, {
        '--d': d, duration: 1.5 + i * 0.18, ease: 'power3.out', delay: 0.05 * i,
        onUpdate: fit ? () => fitWheel(s, w || digitWidths(el)) : undefined,
      })),
    });
  });
}

// A meter of rolling digit wheels, like a pump's gallons window: set(value) turns the wheels.
export function makeMeter(el, { whole = 2, decimals = 1, fit = false } = {}) {
  el.setAttribute('aria-hidden', 'true');
  el.classList.add('roll');
  const cols = [];
  const add = (cls) => {
    const col = document.createElement('span');
    col.className = `od ${cls || ''}${fit ? ' fit' : ''}`;
    const strip = document.createElement('span');
    strip.className = 'od-strip meter-strip';
    strip.innerHTML = CELLS;
    col.append(strip);
    el.append(col);
    cols.push(strip);
  };
  for (let i = 0; i < whole; i++) add();
  if (decimals) {
    const dot = document.createElement('span');
    dot.textContent = '.';
    el.append(dot);
    for (let i = 0; i < decimals; i++) add('od-dec');
  }
  // odometer: the last wheel turns with the value, each wheel above turns over only while the
  // wheel under it passes from 9 to 0, like the gallons window on a mechanical pump
  return {
    set(v) {
      const n = Math.max(0, v) * 10 ** decimals;
      for (let i = cols.length - 1, place = 1; i >= 0; i--, place *= 10) {
        let d;
        if (place === 1) d = n % 10;
        else {
          d = Math.floor(n / place) % 10;
          const rem = n % place;
          if (rem > place - 1) d += rem - (place - 1);
        }
        cols[i].style.setProperty('--d', d.toFixed(3));
        if (fit) fitWheel(cols[i], digitWidths(el));
      }
    },
  };
}

// Runs a loop only while its element is on screen (and the tab is visible): start() and stop()
// are called as it comes and goes, so nothing turns in the background.
export function whileVisible(el, start, stop, margin = '80px') {
  if (!el) return;
  let on = false, seen = false;
  const set = (v) => { if (v === on) return; on = v; (v ? start : stop)(); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; set(seen && !document.hidden); }, { rootMargin: margin }).observe(el);
  document.addEventListener('visibilitychange', () => set(seen && !document.hidden));
}
