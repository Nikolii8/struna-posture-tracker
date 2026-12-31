// Connects scrolling, text and language to the scene in scene.js
(function () {
  'use strict';
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  // ---------- Contacts ----------
  const C = window.STRUNA_CONTACT || {}, links = $('#links');
  const addLink = (href, text, key) => {
    const li = document.createElement('li'), a = document.createElement('a');
    a.className = 'btn'; a.href = href; a.textContent = text;
    if (key) a.dataset.i18n = key;
    li.append(a); links.append(li);
  };
  if (C.email) addLink('mailto:' + C.email, C.email);
  if (C.github) addLink(C.github, 'Проектът в GitHub', 'contact.github');

  // ---------- Language ----------
  const EN = window.STRUNA_EN, BG = { title: document.title }, words = $('#words'), langBtn = $('#lang');
  $$('[data-i18n]').forEach(el => { BG[el.dataset.i18n] = el.textContent; });
  $$('[data-i18n-label]').forEach(el => { BG[el.dataset.i18nLabel] = el.getAttribute('aria-label'); });
  let wordSpans = [];
  function splitWords() {
    const text = words.textContent.trim().split(/\s+/);
    words.textContent = '';
    wordSpans = text.map((w, i) => {
      const s = document.createElement('span'); s.textContent = w;
      if (i) words.append(' ');
      words.append(s); return s;
    });
  }
  function setLang(lang) {
    const t = lang === 'en' ? EN : BG;
    root.lang = lang; document.title = t.title;
    $$('[data-i18n]').forEach(el => { el.textContent = t[el.dataset.i18n]; });
    $$('[data-i18n-label]').forEach(el => { el.setAttribute('aria-label', t[el.dataset.i18nLabel]); });
    langBtn.textContent = lang === 'en' ? 'БГ' : 'EN';
    langBtn.lang = lang === 'en' ? 'bg' : 'en';
    langBtn.setAttribute('aria-label', lang === 'en' ? 'Превключи на български' : 'Switch to English');
    try { localStorage.setItem('struna-lang', lang); } catch (e) { /* not remembered */ }
    splitWords(); measure();
  }
  langBtn.addEventListener('click', () => setLang(root.lang === 'en' ? 'bg' : 'en'));

  // ---------- Key poses: how the spine looks at each point of the page ----------
  const scene = new window.StrunaScene($('#spine'), $('#lines'), reduced);
  if (!scene.ok) root.classList.add('no-gl');
  const sec = id => document.getElementById(id);
  const HOW = [0, .33, .64, 1], PARTS = 7;
  let W, H, keys = [], pins = {}, max = 1;
  const base = { cx: .5, cy: .5, k: 100, yaw: 0, pitch: 0, bend: 0, ex: 0, sil: 0, sens: 0, meas: 0, vib: 0, str: 0, word: 0 };

  function measure() {
    const stage = $('.stage');
    W = stage.clientWidth; H = stage.clientHeight;
    const vh = innerHeight, m = W < 860, u = m ? Math.min(H, W * 1.9) : Math.min(H, W * .72);
    max = Math.max(1, root.scrollHeight - vh);
    const top = id => sec(id).getBoundingClientRect().top + scrollY;
    ['problem', 'how', 'inside'].forEach(id => { pins[id] = [top(id), top(id) + sec(id).offsetHeight - vh]; });
    const at = (id, p) => pins[id][0] + (pins[id][1] - pins[id][0]) * p;

    const body = m ? { cx: .4, cy: .31, k: u * .068, sil: 1 } : { cx: .69, cy: .57, k: u * .119, sil: 1 };
    const hero = m ? { cx: .62, cy: .3, k: u * .088, yaw: -.5, pitch: .1, str: 1 } : { cx: .76, cy: .52, k: u * .158, yaw: -.5, pitch: .1, str: 1 };
    const ins = m ? { cx: .42, cy: .33, k: u * .072, yaw: -.62, pitch: .5, ex: 1 } : { cx: .68, cy: .52, k: u * .135, yaw: -.62, pitch: .5, ex: 1 };
    const turn = Math.PI * 2;
    const about = m ? { cx: .5, cy: .3, k: u * .082, yaw: turn - .9, pitch: .12, str: 1 } : { cx: .78, cy: .52, k: u * .15, yaw: turn - .9, pitch: .12, str: 1 };
    const logo = m ? { cx: .36, cy: .32, k: u * .082, yaw: turn, word: 1 } : { cx: .66, cy: .47, k: u * .13, yaw: turn, word: 1 };

    keys = [
      [0, hero],
      [at('problem', 0), body],
      [at('problem', .1), body],
      [at('problem', .85), { ...body, bend: 1 }],
      [at('problem', 1), { ...body, bend: 1 }],
      [at('how', 0), { ...body, sens: 1 }],
      [at('how', .27), { ...body, sens: 1 }],
      [at('how', .33), { ...body, bend: .25 }],
      [at('how', .46), { ...body, bend: 1, meas: 1 }],
      [at('how', .6), { ...body, bend: 1, meas: 1 }],
      [at('how', .68), { ...body, bend: 1, vib: 1 }],
      [at('how', .76), { ...body, bend: 1, vib: 1 }],
      [at('how', .9), body],
      [at('how', 1), body],
      [at('inside', 0), ins],
      [at('inside', 1), { ...ins, yaw: -.3 }],
      [Math.min(top('about'), max - 2), about],
      [max, logo]
    ].map(([y, s]) => [y, { ...base, ...s }]);
  }

  const target = {};
  function poseAt(y) {
    let i = 0;
    while (i < keys.length - 2 && y > keys[i + 1][0]) i++;
    const [y0, a] = keys[i], [y1, b] = keys[i + 1];
    let t = clamp((y - y0) / Math.max(1, y1 - y0)); t = t * t * (3 - 2 * t);
    for (const n in base) target[n] = a[n] + (b[n] - a[n]) * t;
    return target;
  }

  // ---------- Steps and components ----------
  const seqs = $$('.seq').map(el => {
    const id = el.dataset.seq, items = $$('li', el);
    const stops = id === 'how' ? HOW : Array.from({ length: PARTS + 1 }, (_, i) => i / PARTS);
    items.forEach((li, i) => $('button', li).addEventListener('click', () => {
      const [a, b] = pins[id];
      // for the third step, stop while it is vibrating
      const inside = id === 'how' ? [.12, .5, .72][i] : (i + .5) / PARTS;
      scrollTo({ top: a + (b - a) * inside, behavior: reduced ? 'auto' : 'smooth' });
    }));
    return { id, items, stops, on: -1 };
  });
  const partNames = $$('[data-part]').map(li => li.dataset.part);
  const progress = (id, y) => clamp((y - pins[id][0]) / (pins[id][1] - pins[id][0]));

  function updateText(y) {
    const p = clamp((progress('problem', y) - .04) / .7), lit = Math.round(p * wordSpans.length);
    wordSpans.forEach((s, i) => s.classList.toggle('lit', i < lit));
    seqs.forEach(q => {
      const p = progress(q.id, y);
      let on = 0;
      while (on < q.items.length - 1 && p >= q.stops[on + 1]) on++;
      if (on !== q.on) { q.on = on; q.items.forEach((li, i) => li.classList.toggle('on', i === on)); }
      q.items.forEach((li, i) => li.style.setProperty('--p', clamp((p - q.stops[i]) / (q.stops[i + 1] - q.stops[i])).toFixed(3)));
    });
  }

  // ---------- Navigation and reveals ----------
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .2 });
  $$('.rise').forEach(el => io.observe(el));
  const nav = $('.nav'), navLinks = $$('.nav nav a');
  let lastY = scrollY;
  function updateNav(y) {
    nav.classList.toggle('solid', y > 60);
    if (Math.abs(y - lastY) > 6) { nav.classList.toggle('away', y > lastY && y > innerHeight * .5); lastY = y; }
    navLinks.forEach(a => {
      const r = sec(a.hash.slice(1)).getBoundingClientRect();
      a.classList.toggle('on', r.top <= innerHeight * .5 && r.bottom > innerHeight * .5);
    });
  }

  // ---------- Mouse: rotates the scene slightly and plucks the string ----------
  const mouse = { x: 0, y: 0, sx: 0, sy: 0, px: null };
  let stringX = 0;
  if (!reduced) addEventListener('pointermove', e => {
    mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5;
    if (mouse.px !== null && (mouse.px - stringX) * (e.clientX - stringX) < 0) scene.pluck(clamp(Math.abs(e.clientX - mouse.px) / 60, .15, .9));
    mouse.px = e.clientX;
  }, { passive: true });

  // ---------- Main loop ----------
  const tags = { upper: $('#tag-upper'), stretch: $('#tag-stretch'), lower: $('#tag-lower') };
  const tagPart = $('#tag-part'), wordmark = $('#wordmark');
  const place = (el, x, y, a) => { el.style.opacity = a < .02 ? 0 : a.toFixed(3); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateY(-50%)`; };
  let cur = null, focus = 0, last = 0, start = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    if (!start) start = last = now;
    const dt = Math.min(.1, (now - last) / 1000), time = (now - start) / 1000; last = now;
    const y = scrollY, t = poseAt(y);
    const ease = reduced ? 1 : 1 - Math.exp(-dt * 6);
    if (!cur) cur = { ...t };
    for (const n in t) cur[n] += (t[n] - cur[n]) * ease;
    const f = clamp(Math.floor(progress('inside', y) * PARTS), 0, PARTS - 1);
    focus += (f - focus) * ease;
    mouse.sx += (mouse.x - mouse.sx) * ease * .6; mouse.sy += (mouse.y - mouse.sy) * ease * .6;

    const free = (1 - cur.sil) * (1 - cur.word * .75);   // the silhouette and the logo stay still
    const out = scene.draw({ ...cur, focus, yaw: cur.yaw + mouse.sx * .7 * free, pitch: cur.pitch + mouse.sy * .3 * free },
      time, dt, reduced ? 1.2 : clamp(time / 1.9, 0, 1.2));
    stringX = out.stringX;

    for (const n in tags) place(tags[n], ...out.tags[n]);
    if (tagPart.textContent !== partNames[out.part[3]]) tagPart.textContent = partNames[out.part[3]];
    place(tagPart, out.part[0], out.part[1], out.part[2]);
    const [wx, wy, ws] = out.word, wa = clamp(cur.word * 2.5 - 1.5);
    wordmark.style.opacity = wa;
    // Arial: capitals are 0.716em; in the logo they are 24px tall and the word is 153px wide
    wordmark.style.fontSize = '33.5px';
    wordmark.style.transform = `translate(${wx + (1 - wa) * 60}px,${wy}px) scale(${ws}) translateY(-86%)`;

    updateText(y);
  }

  let saved = 'bg';
  try { saved = localStorage.getItem('struna-lang') || 'bg'; } catch (e) { /* use the default */ }
  scene.resize();
  if (saved === 'en') setLang('en'); else { splitWords(); measure(); }

  let rw = innerWidth, rh = innerHeight;
  addEventListener('resize', () => {
    // On phones the address bar changes the height; do not resize the canvases for that
    if (innerWidth !== rw || Math.abs(innerHeight - rh) > 120) { rw = innerWidth; rh = innerHeight; scene.resize(); }
    measure();
  });
  addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  addEventListener('scroll', () => updateNav(scrollY), { passive: true });
  updateNav(scrollY);
  requestAnimationFrame(frame);
})();
