// Proposal B, "Exhibition". The home page is a gallery of the studio's own photographs. It opens on the
// title wall (their name in wide capitals, the four rooms as the wall directory) and one large print, and
// the visit goes on room by room: hospitality, homes, shops and airports, at sea. Each work opens once as
// it comes into view, with a wall label under or beside it. No simulated effects: the real pictures, the
// type, and the room lights coming up at the door.
import { boot, whileVisible } from '../src/shared/common.js';
import { SplitText } from 'gsap/SplitText';

const { gsap, ScrollTrigger, lenis, still, root } = boot({ variant: 'b2' });
gsap.registerPlugin(SplitText);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/* lines that rise out of their own mask; returned from onSplit so a re-split on resize keeps its place */
function riseLines(el, { trigger = null, delay = 0 } = {}) {
  if (!el || still) return;
  SplitText.create(el, {
    type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true,
    onSplit(self) {
      self.lines.forEach((l) => l.parentElement.classList.add('ln-mask'));
      return gsap.from(self.lines, {
        yPercent: 110, opacity: 0, duration: 1.15, ease: 'power3.out', stagger: 0.09, delay,
        scrollTrigger: trigger ? { trigger, start: 'top 86%', toggleActions: 'play none none none' } : undefined,
        onComplete: () => $$('.ln-mask', el).forEach((m) => m.classList.add('done')),
      });
    },
  });
}

/* ---------- header: a line under it once the page moves, and the name of the room you are in ---------- */
const markHead = () => root.classList.toggle('hd-line', scrollY > 8);
addEventListener('scroll', markHead, { passive: true });
markHead();

const roomLabel = $('[data-room-label]');
let room = '', roomTl = null;
function setRoom(name) {
  if (!roomLabel || name === room) return;
  room = name;
  if (still || !roomLabel.textContent) { roomLabel.textContent = name; return; }
  roomTl?.kill();
  roomTl = gsap.timeline()
    .to(roomLabel, { yPercent: -100, opacity: 0, duration: 0.22, ease: 'power2.in' })
    .add(() => { roomLabel.textContent = room; })
    .fromTo(roomLabel, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out' });
}
setRoom('The entrance');
$$('[data-room]').forEach((sec) => ScrollTrigger.create({
  trigger: sec, start: 'top 45%', end: 'bottom 45%',
  onToggle: (self) => { if (self.isActive) setRoom(sec.dataset.room); },
}));

/* ---------- 1. the title wall ---------- */
const title = $('[data-fit]');
const titleWords = $$('.t-w', title);
const narrow = matchMedia('(max-width: 760px)');
const textWidth = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };

// the name fills the content width exactly (on phones each word fills it on its own line); the
// last letter's spacing is left out, so the N sits on the right edge
function fitTitle() {
  const cs = getComputedStyle(title.parentElement);
  const avail = title.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  title.style.fontSize = '100px';
  const w = narrow.matches ? Math.max(...titleWords.map(textWidth)) : textWidth(title);
  title.style.fontSize = `${Math.floor(avail / (w / 100 - 0.16) * 100) / 100}px`;
}
fitTitle();
document.fonts.ready.then(fitTitle);
addEventListener('resize', fitTitle);

// the small pictures beside each room change in turn, one room at a time, only while in view
const thumbSets = $$('.d-thumbs').map((t) => $$('img', t));
thumbSets.forEach((set) => set[0].classList.add('on'));
if (!still) {
  let tick = 0, timer = null;
  const step = () => {
    const set = thumbSets[tick++ % thumbSets.length];
    const i = set.findIndex((im) => im.classList.contains('on'));
    set[i].classList.remove('on');
    set[(i + 1) % set.length].classList.add('on');
  };
  whileVisible($('.op-dir'), () => { clearInterval(timer); timer = setInterval(step, 1500); }, () => clearInterval(timer));
}

/* the room lights come up, the name settles letter by letter, the first print opens from below */
const opTop = $('.op-top'), opLead = $('.op-lead'), opDirLinks = $$('.op-dir a');
const print = $('.op-print'), printPh = $('.op-print .ph');
let titleChars = [];
function intro(d = 0) {
  if (still) { root.classList.remove('b-intro'); return; }
  titleChars = SplitText.create(title, { type: 'chars', charsClass: 'ch' }).chars;
  gsap.set(titleChars, { opacity: 0, yPercent: -28 });
  gsap.set([opTop, $('.op-sub'), $('.label', print)], { opacity: 0, y: 14 });
  gsap.set(opDirLinks, { opacity: 0, y: 10 });
  gsap.set(printPh, { clipPath: 'inset(100% 0% 0% 0%)' });
  root.classList.remove('b-intro');
  gsap.to(titleChars, { opacity: 1, yPercent: 0, duration: 1.2, ease: 'power3.out', stagger: { each: 0.055, from: 'start' }, delay: d });
  gsap.to(opTop, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', delay: d + 0.1 });
  riseLines($('.op-h'), { delay: d + 0.55 });
  gsap.to($('.op-sub'), { opacity: 1, y: 0, duration: 1, ease: 'power3.out', delay: d + 0.75 });
  gsap.to(opDirLinks, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09, delay: d + 0.6 });
  gsap.to(printPh, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.7, ease: 'expo.out', delay: d + 0.85 });
  gsap.fromTo($('img', printPh), { scale: 1.1 }, { scale: 1, duration: 2.4, ease: 'expo.out', delay: d + 0.85, clearProps: 'transform' });
  gsap.to($('.label', print), { opacity: 1, y: 0, duration: 1, ease: 'power3.out', delay: d + 1.3 });
}

function runPre() {
  const pre = $('.pre');
  if (!root.classList.contains('preload') || !pre) { intro(0.05); return; }
  try { sessionStorage.setItem('ioulia-pre-b2', '1'); } catch (e) { /* private mode */ }
  lenis?.stop();
  gsap.set('.pre-mark', { y: 10 });
  gsap.timeline({ onComplete: () => { root.classList.remove('preload'); lenis?.start(); ScrollTrigger.refresh(); } })
    .to('.pre-spot', { opacity: 1, duration: 1.3, ease: 'power2.out' })
    .to('.pre-mark', { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0.3)
    .from('.pre-name span', { yPercent: 110, duration: 1, ease: 'power3.out' }, 0.45)
    .from('.pre-sub span', { yPercent: 110, duration: 0.9, ease: 'power3.out' }, 0.65)
    .to('.pre-card', { opacity: 0, duration: 0.5, ease: 'power2.in' }, 2.2)
    .add(() => intro(0.35), 2.4)
    .to(pre, { opacity: 0, duration: 1.1, ease: 'power2.inOut' }, 2.45);
}
document.fonts.ready.then(runPre);

/* ---------- 2. the rooms: each work opens once from below, its label follows ---------- */
function openWork(scope, trigger = scope) {
  const phs = $$('.ph', scope);
  if (!phs.length) return;
  const label = $(':scope > .label', scope);
  const tl = gsap.timeline({ scrollTrigger: { trigger, start: 'top 82%', toggleActions: 'play none none none' } });
  tl.fromTo(phs, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out', stagger: 0.14 })
    .fromTo(phs.map((p) => $('img', p)), { scale: 1.12 }, { scale: 1, duration: 1.9, ease: 'expo.out', stagger: 0.14, clearProps: 'transform' }, 0);
  if (label) tl.from(label, { opacity: 0, y: 14, duration: 0.9, ease: 'power3.out' }, 0.35);
}

if (!still) {
  $$('.room-h').forEach((h) => {
    riseLines($('.room-t', h), { trigger: h });
    gsap.from([$('.room-n', h), $('.room-lede', h)], { opacity: 0, y: 18, duration: 1, ease: 'power3.out', stagger: 0.14, scrollTrigger: { trigger: h, start: 'top 86%', toggleActions: 'play none none none' } });
  });
  $$('.work').forEach((w) => openWork(w));

  /* ---------- 3. studio, visitors' book, contact ---------- */
  openWork($('.st-portrait'));
  riseLines($('.st-h'), { trigger: $('.st-text') });
  gsap.from($('.st-text > p'), { opacity: 0, y: 16, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: $('.st-text'), start: 'top 86%', toggleActions: 'play none none none' } });
  gsap.from($$('.st-path li'), { opacity: 0, y: 12, duration: 0.8, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: $('.st-path'), start: 'top 88%', toggleActions: 'play none none none' } });
  $$('.side-label').forEach((s) => gsap.from(s, { opacity: 0, duration: 1, scrollTrigger: { trigger: s, start: 'top 90%', toggleActions: 'play none none none' } }));
  $$('.bk-list li').forEach((li) => gsap.from(li, { opacity: 0, y: 24, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 90%', toggleActions: 'play none none none' } }));
  riseLines($('.ct-h'), { trigger: $('.contact') });
  gsap.from([$('.ct-links'), $('.ct-join')], { opacity: 0, y: 16, duration: 1, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: $('.ct-links'), start: 'top 92%', toggleActions: 'play none none none' } });
  gsap.from($$('.dir > div'), { opacity: 0, y: 16, duration: 0.9, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: $('.dir'), start: 'top 92%', toggleActions: 'play none none none' } });
}
