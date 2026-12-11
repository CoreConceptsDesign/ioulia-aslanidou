// Light and dark. Each version opens in the look it was designed in (A light, their paper;
// B dark, the sea at night) unless the visitor chose the other one before on this device, or the
// link says ?theme=light / ?theme=dark. The head script sets it before the first paint, so nothing flashes.
// The swap opens as a circle that swells out of the button (View Transitions), the same switch as on
// earlier Core proposals. With reduced motion, ?calm or a browser without View Transitions it simply changes.
const root = document.documentElement;
const listeners = new Set();
let KEY = 'ioulia-theme';

export const theme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');
export const onTheme = (fn) => listeners.add(fn);

function apply(t) {
  root.dataset.theme = t;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(root).getPropertyValue(t === 'dark' ? '--meta-dark' : '--meta-light').trim() || (t === 'dark' ? '#141615' : '#E9E8E3');
  document.querySelectorAll('[data-theme-btn]').forEach((b) => {
    b.setAttribute('aria-pressed', String(t === 'dark'));
    b.title = t === 'dark' ? 'Light mode' : 'Dark mode';
  });
  listeners.forEach((fn) => fn(t));
}

function swap(btn, still) {
  const next = theme() === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(KEY, next); } catch { /* private mode */ }
  // colours change at once inside the swap, so the circle shows the finished page, not one half way through its fades
  root.classList.add('theme-swap');
  const settle = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-swap')));
  if (!document.startViewTransition || still) { apply(next); settle(); return; }
  const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const vt = document.startViewTransition(() => apply(next));
  vt.ready.then(() => root.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
    { duration: 760, easing: 'cubic-bezier(.65, 0, .35, 1)', pseudoElement: '::view-transition-new(root)' },
  )).catch(() => {});
  vt.finished.finally(settle);
}

export function initTheme({ still, variant }) {
  KEY = `ioulia-theme-${variant}`;
  document.querySelectorAll('[data-theme-btn]').forEach((b) => b.addEventListener('click', () => swap(b, still)));
  apply(theme());
}
