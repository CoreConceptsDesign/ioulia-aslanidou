// Music: one quiet track under the whole page and one button that turns it on or off
// (in the top bar of A and B, on every screen size).
//
// Track: /media/music.mp3, "Lounging By Moonlight" by Ahjay Stelino (Mixkit Stock Music Free License),
// slow night lounge jazz in A minor, about 70 bpm, evened out in loudness (-20 LUFS).
//
// Rules:
// - Nothing plays before the visitor's first click, tap or key (a browser rule).
// - On by default on computers; off by default on phones, with reduced motion, with
//   data saver and under ?calm. The button remembers the visitor's choice.
// - The music pauses while the tab is hidden.

export function initSound() {
  const buttons = [...document.querySelectorAll('[data-sound]')];
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!buttons.length) return;
  if (!AC || !window.fetch) { buttons.forEach(b => { b.hidden = true; }); return; }

  const SRC = '/media/music.mp3';
  const LEVEL = 0.22; // the music sits low under the page
  const KEY = 'ioulia-sound'; // "on" or "off", the visitor's choice
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const write = v => { try { localStorage.setItem(KEY, v); } catch { /* private mode */ } };

  const calm = new URLSearchParams(location.search).has('calm');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const quiet = innerWidth < 768 || reduce || calm || !!navigator.connection?.saveData;
  const choice = calm ? null : read();
  let on = choice ? choice === 'on' : !quiet;

  let ctx = null, gain = null, analyser = null, buffer = null, loading = null;
  let source = null, startedAt = 0, offset = 0, started = false, raf = 0;

  const build = () => {
    ctx = new AC();
    gain = ctx.createGain();
    gain.gain.value = 0;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.55;
    gain.connect(analyser);
    analyser.connect(ctx.destination);
  };
  const load = () => loading ||= fetch(SRC)
    .then(r => r.arrayBuffer())
    .then(data => new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail)))
    .then(b => { buffer = b; });
  const live = () => on && started && ctx && ctx.state === 'running';
  const position = () => (source && buffer ? (ctx.currentTime - startedAt) % buffer.duration : offset);
  const ramp = (to, s) => {
    const t = ctx.currentTime, g = gain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(to, t + s);
  };

  function play() {
    if (!on) return;
    if (!ctx) build();
    const waking = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
    waking.then(load).then(() => {
      if (!on || ctx.state !== 'running') return;
      if (!source) {
        source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain);
        const at = offset % buffer.duration;
        source.start(0, at);
        startedAt = ctx.currentTime - at;
      }
      ramp(LEVEL, started ? 0.6 : 2.4);
      started = true;
      paint();
    }).catch(() => { /* blocked until a click, or the file failed */ });
  }

  function stop() {
    paint();
    if (!ctx || !started) return;
    ramp(0, 0.4);
    setTimeout(() => {
      if (on || !ctx) return;
      offset = position();
      if (source) { try { source.stop(); } catch { /* already stopped */ } source = null; }
      started = false;
      ctx.suspend().then(paint);
    }, 450);
  }

  // the four bars follow four bands of the music, each against its own recent average,
  // so they move whether the track is loud or soft
  function meter() {
    const data = new Uint8Array(analyser.frequencyBinCount);
    const bands = [[1, 3], [3, 8], [8, 22], [22, 64]];
    const avg = [0, 0, 0, 0];
    const step = () => {
      const bars = document.querySelectorAll('[data-sound] .sound-bars i');
      if (!live() || document.hidden) {
        raf = 0;
        bars.forEach(b => b.style.removeProperty('--lv'));
        return;
      }
      analyser.getByteFrequencyData(data);
      bars.forEach((b, i) => {
        const [from, to] = bands[i % 4];
        let sum = 0;
        for (let k = from; k < to; k++) sum += data[k];
        const m = sum / (to - from);
        avg[i % 4] = avg[i % 4] ? avg[i % 4] * 0.94 + m * 0.06 : m;
        b.style.setProperty('--lv', Math.max(0.16, Math.min(1, 0.55 + (m - avg[i % 4]) / 22)).toFixed(3));
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  function paint() {
    const isLive = live();
    buttons.forEach(b => {
      b.setAttribute('aria-pressed', String(on));
      b.title = on ? b.dataset.offLabel : b.dataset.onLabel;
      b.classList.toggle('is-live', isLive);
    });
    if (isLive && !raf && !reduce) meter();
  }

  buttons.forEach(b => b.addEventListener('click', () => {
    on = !on;
    write(on ? 'on' : 'off');
    paint(); // the button shows the choice at once, even before the browser lets the music start
    if (on) play(); else stop();
  }));

  // the first click, tap or key anywhere starts the music (if it is on)
  const wake = e => {
    if (started || !on) return;
    if (e.target?.closest?.('[data-sound]')) return;
    play();
  };
  ['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(t => document.addEventListener(t, wake, { capture: true, passive: true }));

  document.addEventListener('visibilitychange', () => {
    if (!ctx || !started) return;
    if (document.hidden) ctx.suspend();
    else if (on) ctx.resume().then(paint);
  });

  paint();
}
