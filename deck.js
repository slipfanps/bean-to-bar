// From bean to bar — slide engine and per-slide animations (Web Animations API, no libraries, works offline).
// Keys: → / Space / PageDown / click = next, ← / PageUp = back, Home / End, F = fullscreen. #5 or #5.2 opens slide 5 (step 2).
(() => {
  const W = 1600, H = 900;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = document.getElementById('stage');
  const slides = [...document.querySelectorAll('.slide')];
  const pg = document.getElementById('pg');
  let cur = -1, step = 0, live = [];

  // ---------- helpers ----------
  const $ = (s, k) => s.querySelector(`[data-k="${k}"]`);
  function A(el, kf, o = {}) {
    o = { fill: 'both', easing: 'cubic-bezier(.25,.8,.3,1)', ...o };
    if (RM) { if (o.iterations === Infinity) return null; o.duration = 1; o.delay = 0; o.endDelay = 0; }
    const a = el.animate(kf, o);
    live.push(a);
    return a;
  }
  function make(parent, tag, cls, style = {}, src) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    Object.assign(e.style, style);
    if (src) { e.src = src; e.alt = ''; }
    e.dataset.dyn = '1';
    parent.appendChild(e);
    return e;
  }
  const img = (parent, name, style) => make(parent, 'img', 'sp', style, `img/${name}.webp`);
  // Hop along an arc from the element's place by (dx, dy).
  function hop(el, dx, dy, delay, dur = 800, lift = 220, spin = 0) {
    return A(el, [
      { transform: 'translate(0,0) rotate(0deg)' },
      { transform: `translate(${dx * 0.5}px,${Math.min(0, dy) - lift}px) rotate(${spin / 2}deg)`, offset: 0.5, easing: 'ease-in' },
      { transform: `translate(${dx}px,${dy}px) rotate(${spin}deg)` },
    ], { duration: dur, delay, easing: 'ease-out' });
  }
  const pop = (el, delay, from = 0.6) => A(el, [
    { opacity: 0, transform: `scale(${from}) rotate(-6deg)` },
    { opacity: 1, transform: 'scale(1.06) rotate(1deg)', offset: 0.7 },
    { opacity: 1, transform: 'scale(1) rotate(0deg)' },
  ], { duration: 650, delay });
  const dropIn = (el, delay, from = -520, rot = 0) => A(el, [
    { transform: `translateY(${from}px) rotate(${rot - 20}deg)`, opacity: 0 },
    { transform: `translateY(18px) rotate(${rot + 3}deg)`, opacity: 1, offset: 0.75 },
    { transform: `translateY(0) rotate(${rot}deg)`, opacity: 1 },
  ], { duration: 900, delay, easing: 'ease-in-out' });
  const squash = (el, delay) => A(el, [
    { transform: 'scale(1,1)' }, { transform: 'scale(1.06,.9)', offset: 0.4 }, { transform: 'scale(1,1)' },
  ], { duration: 380, delay, fill: 'none', easing: 'ease-out' });
  const noteIn = (s) => s.querySelectorAll(':scope > .note').forEach((n, i) => {
    if (n.style.opacity === '0') return;
    A(n, [{ opacity: 0, transform: 'translateY(-30px) rotate(-3deg)' }, { opacity: 1, transform: 'translateY(0) rotate(-.6deg)' }],
      { duration: 600, delay: 100 + i * 150 });
  });
  // Truck/van bumps while driving.
  const rumble = (el, delay, dur) => A(el, [
    { transform: 'translateY(0)' }, { transform: 'translateY(-3px)' }, { transform: 'translateY(0)' },
  ], { duration: 180, delay, iterations: Math.max(1, Math.round(dur / 180)), fill: 'none', easing: 'linear', composite: 'add' });

  // Sine-like paper waves: one layer per colour, period 400px, svg 3200×440, filled to the bottom.
  function waves(svg, colors, ys, amp = 18) {
    svg.innerHTML = '';
    colors.forEach((c, i) => {
      const y = ys[i];
      let d = `M0 ${y}`;
      for (let x = 0; x < 3200; x += 400) d += ` Q ${x + 100} ${y - amp} ${x + 200} ${y} T ${x + 400} ${y}`;
      d += ' L3200 440 L0 440 Z';
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.innerHTML = `<path d="${d}" fill="${c}"/>`;
      g.style.filter = 'drop-shadow(0 -4px 3px rgba(20,30,60,.25))';
      svg.appendChild(g);
      A(g, [{ transform: 'translateX(0)' }, { transform: `translateX(-${800}px)` }],
        { duration: 9000 - i * 2200, iterations: Infinity, easing: 'linear', delay: -i * 700 });
    });
  }

  // ---------- per-slide scenes ----------
  const scenes = [
    // 1 Title
    (s) => {
      A(s.querySelector('.note'), [{ opacity: 0, transform: 'scale(.9) rotate(-4deg)' }, { opacity: 1, transform: 'scale(1) rotate(-1.2deg)' }], { duration: 700, delay: 100 });
      dropIn($(s, 'bar'), 600, -620, 10);
    },
    // 2 Chain at a glance
    (s) => {
      noteIn(s);
      const path = s.querySelector('.thread path');
      const len = path.getTotalLength();
      path.style.strokeDasharray = len;
      A(path, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 1300, delay: 300, easing: 'ease-in-out' });
      const items = [['pod', 'Farm'], ['sack', 'Co-op'], ['truck', 'Port'], ['ship', 'Ship'],
        ['bar-open', 'Factory'], ['box', 'Warehouse'], ['basket', 'Shop'], ['bar', 'You']];
      const box = s.querySelector('.chain');
      items.forEach(([pic, label], i) => {
        const t = (i + 0.5) / items.length, x = 40 + 1520 * t, y = 420 + 220 * t * (1 - t);
        const tag = make(box, 'div', 'tag', { left: x - 80 + 'px', top: y + 4 + 'px' });
        tag.innerHTML = `<img class="pin" src="img/pin.webp" alt=""><div class="paper"><img src="img/${pic}.webp" alt=""></div><p>${label}</p>`;
        const rot = (i % 2 ? 2.5 : -2.5);
        A(tag, [
          { transform: 'translateY(-700px) rotate(0deg)', opacity: 0 },
          { transform: `translateY(0) rotate(${rot * 3}deg)`, opacity: 1, offset: 0.55 },
          { transform: `translateY(0) rotate(${-rot * 1.5}deg)`, offset: 0.8 },
          { transform: `translateY(0) rotate(${rot}deg)`, opacity: 1 },
        ], { duration: 1100, delay: 900 + i * 170, easing: 'ease-out' });
      });
    },
    // 3 Farms: the pod opens, beans fly into the sack
    (s) => {
      noteIn(s);
      const pod = $(s, 'pod'), open = $(s, 'podOpen'), sack = $(s, 'sack');
      dropIn(pod, 300, -560, 0);
      A(pod, [{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], { duration: 500, delay: 1300, composite: 'add', fill: 'none' });
      A(pod, [{ opacity: 1 }, { opacity: 0 }], { duration: 250, delay: 1850 });
      A(open, [{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 350, delay: 1850 });
      A(sack, [{ opacity: 0, transform: 'translateX(300px)' }, { opacity: 1, transform: 'translateX(0)' }], { duration: 700, delay: 500 });
      const sx = 690 - 27, sy = 720, tx = 1180 - 27, ty = 585;
      for (let i = 0; i < 7; i++) {
        const b = img(s, 'bean', { left: sx + (i % 3 - 1) * 30 + 'px', top: sy - (i % 2) * 20 + 'px', width: '46px', zIndex: 3, opacity: 0 });
        const d = 2200 + i * 240;
        A(b, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: 900, delay: d, easing: 'linear' });
        b.style.filter = 'drop-shadow(0 0 2px #fbf4e6) drop-shadow(0 0 2px #fbf4e6) drop-shadow(3px 6px 4px rgba(30,18,10,.3))';
        hop(b, tx - parseFloat(b.style.left), ty - parseFloat(b.style.top), d, 900, 70 + (i % 3) * 25, 360);
      }
      squash(sack, 2200 + 6 * 240 + 900);
    },
    // 4 Co-ops: sacks hop onto the truck, the truck leaves for the port
    (s) => {
      noteIn(s);
      const grp = $(s, 'truck');
      const spots = [[30, 0], [165, 0], [98, -62]]; // flatbed spots (truck coords, truck.webp at 520px)
      spots.forEach(([x, y], i) => {
        const sk = img(grp, 'sack', { left: -560 + i * 140 + 'px', top: '129px', width: '110px', zIndex: 2 + (i === 2 ? 1 : 0) });
        const d = 700 + i * 520;
        A(sk, [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 400, delay: 200 + i * 120, fill: 'backwards' });
        hop(sk, x - (-560 + i * 140), y - 129, d, 750, 160, i === 1 ? -6 : 5);
      });
      const go = 700 + 3 * 520 + 500;
      A(grp, [{ transform: 'translateX(0)' }, { transform: 'translateX(-24px)', offset: 0.12 }, { transform: 'translateX(1400px)' }],
        { duration: 1900, delay: go, easing: 'cubic-bezier(.5,0,.8,.6)' });
      rumble(grp.querySelector('img'), go, 1900);
    },
    // 5 Sea, then the river (step 2)
    (s, st) => {
      const grp = $(s, 'ship'), shipImg = $(s, 'shipImg');
      const back = s.querySelector('.waves.back'), front = s.querySelector('.waves.front');
      if (st === 0) {
        noteIn(s);
        waves(back, ['#2a4f9e'], [110]);
        waves(front, ['#24489a', '#1d3b80'], [160, 235], 20);
        A(grp, [{ transform: 'translateX(-1500px)' }, { transform: 'translateX(0)' }], { duration: 3200, delay: 200, easing: 'cubic-bezier(.2,.7,.3,1)' });
        A(shipImg, [{ transform: 'translateY(0) rotate(-1.2deg)' }, { transform: 'translateY(-8px) rotate(1.2deg)' }],
          { duration: 1900, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
        return;
      }
      A(s.querySelector('.bg2'), [{ opacity: 0 }, { opacity: 1 }], { duration: 1200, delay: 900 });
      A($(s, 'noteA'), [{ opacity: 1 }, { opacity: 0 }], { duration: 400 });
      A($(s, 'noteB'), [{ opacity: 0, transform: 'translateY(-20px) rotate(-.6deg)' }, { opacity: 1, transform: 'translateY(0) rotate(-.6deg)' }], { duration: 600, delay: 350 });
      [back, front].forEach((w) => A(w, [{ opacity: 1 }, { opacity: 0 }], { duration: 900, delay: 700 }));
      const river = make(s, 'div', '', { position: 'absolute', left: 0, top: '480px', width: '1600px', height: '440px', zIndex: 5, overflow: 'hidden' });
      const rs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      rs.setAttribute('viewBox', '0 0 3200 440'); rs.setAttribute('width', '3200'); rs.setAttribute('height', '440');
      river.appendChild(rs);
      waves(rs, ['#7f9bb0', '#6a879d'], [165, 235], 10);
      A(river, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 900 });
      grp.style.transformOrigin = '50% 100%';
      A(grp, [
        { transform: 'translateX(0) scale(1)' },
        { transform: 'translateX(1400px) scale(1)', offset: 0.38, easing: 'steps(1, end)' },
        { transform: 'translateX(-1300px) scale(.62)', offset: 0.39, easing: 'cubic-bezier(.2,.7,.3,1)' },
        { transform: 'translateX(-60px) scale(.62)' },
      ], { duration: 4600, easing: 'cubic-bezier(.5,0,.8,.6)' });
    },
    // 6 Factory: beans → chocolate → wrapped bars on a belt, into the box
    (s) => {
      noteIn(s);
      const belt = s.querySelector('.belt');
      A(belt, [{ backgroundPosition: '0 0' }, { backgroundPosition: '52px 0' }], { duration: 520, iterations: Infinity, easing: 'linear', fill: 'none' });
      s.querySelectorAll('.hood').forEach((h, i) => dropIn(h, 300 + i * 200, -500, 0));
      const N = 3, T = 7800;
      const a = 0.375, b = 0.69; // fractions where items pass under the two machines
      for (let i = 0; i < N; i++) {
        const it = make(s, 'div', 'item', { top: '574px' });
        const beans = make(it, 'div', 'beans');
        [[0, 3], [38, -6], [76, 3]].forEach(([x, y]) => img(beans, 'bean', { left: x + 'px', top: y + 'px', width: '36px', position: 'absolute' }));
        const open = img(it, 'bar-open', { opacity: 0 }), bar = img(it, 'bar', { opacity: 0 });
        const o = { duration: T, iterations: Infinity, easing: 'linear', delay: -i * T / N };
        const sw = (from, to) => [{ opacity: 0, offset: 0 }, { opacity: 0, offset: from }, { opacity: 1, offset: from + 0.001 }, { opacity: 1, offset: to }, { opacity: 0, offset: Math.min(1, to + 0.001) }, { opacity: 0, offset: 1 }];
        A(beans, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: a }, { opacity: 0, offset: a + 0.001 }, { opacity: 0, offset: 1 }], o);
        A(open, sw(a, b), o);
        A(bar, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: b }, { opacity: 1, offset: b + 0.001 }, { opacity: 1, offset: 1 }], o);
        A(it, [
          { transform: 'translate(-120px,0)', opacity: 0, offset: 0 },
          { opacity: 1, offset: 0.04 },
          { transform: 'translate(1240px,0)', opacity: 1, offset: 0.9 },
          { transform: 'translate(1240px,70px)', opacity: 0, offset: 1 },
        ], o);
        if (RM) it.style.transform = `translate(${[150, 640, 1060][i]}px,0)`, [beans, open, bar][i].style.opacity = 1;
      }
    },
    // 7 Distribution: boxes onto the truck, truck leaves, a van follows
    (s) => {
      noteIn(s);
      const grp = $(s, 'truck');
      const spots = [[8, 43], [108, 43], [58, -40]]; // on the flatbed of truck-b at 520px
      spots.forEach(([x, y], i) => {
        const bx = img(grp, 'box', { left: -540 + i * 140 + 'px', top: '150px', width: '100px', zIndex: i === 2 ? 2 : 1 });
        A(bx, [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 400, delay: 200 + i * 120 });
        hop(bx, x - (-540 + i * 140), y - 150, 700 + i * 480, 700, 150, i === 1 ? 6 : -5);
      });
      const go = 700 + 3 * 480 + 450;
      A(grp, [{ transform: 'translateX(0)' }, { transform: 'translateX(-24px)', offset: 0.12 }, { transform: 'translateX(1300px)' }],
        { duration: 1800, delay: go, easing: 'cubic-bezier(.5,0,.8,.6)' });
      rumble(grp.querySelector('img'), go, 1800);
      const van = $(s, 'van');
      A(van, [{ transform: 'translateX(0)' }, { transform: 'translateX(2100px)' }], { duration: 2600, delay: go + 1300, easing: 'cubic-bezier(.3,.2,.6,.9)' });
      rumble(van, go + 1300, 2600);
    },
    // 8 Customers: the van arrives, bars hop into the basket
    (s) => {
      noteIn(s);
      const van = $(s, 'van'), basket = $(s, 'basket');
      A(van, [{ transform: 'translateX(-760px)' }, { transform: 'translateX(12px)', offset: 0.85 }, { transform: 'translateX(0)' }], { duration: 1500, delay: 200, easing: 'ease-out' });
      rumble(van, 200, 1300);
      pop(basket, 1300);
      for (let i = 0; i < 3; i++) {
        const b = img(s, 'bar', { left: 330 + i * 40 + 'px', top: '660px', width: '70px', zIndex: 3, opacity: 0 });
        const d = 1900 + i * 380;
        A(b, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 800, delay: d, easing: 'linear' });
        hop(b, 1165 - (330 + i * 40), 610 - 660, d, 800, 240, 300);
        squash(basket, d + 760);
      }
    },
    // 9 Reverse logistics: a truck drives back, the four ideas pop in
    (s) => {
      noteIn(s);
      s.querySelectorAll('.card').forEach((c, i) => pop(c, 500 + i * 380));
      A(s.querySelector('.recall'), [{ opacity: 0, transform: 'translateY(40px) rotate(.8deg)' }, { opacity: 1, transform: 'translateY(0) rotate(.8deg)' }], { duration: 600, delay: 500 + 4 * 380 });
      const grp = $(s, 'truck');
      A(grp, [{ transform: 'translateX(0)' }, { transform: 'translateX(-2150px)' }], { duration: 4200, delay: 300, easing: 'cubic-bezier(.3,.2,.6,.9)' });
      rumble(grp, 300, 4200);
    },
    // 10 Wrap-up
    (s) => {
      A(s.querySelector('.note'), [{ opacity: 0, transform: 'scale(.9) rotate(-4deg)' }, { opacity: 1, transform: 'scale(1) rotate(-1.2deg)' }], { duration: 700, delay: 100 });
      dropIn($(s, 'bar'), 600, -620, 10);
    },
  ];

  // ---------- engine ----------
  slides.forEach((s) => {
    const bg = document.createElement('div');
    bg.className = 'bg';
    bg.style.backgroundColor = s.dataset.fallback || '#eee';
    bg.style.backgroundImage = `url(img/bg-${s.dataset.bg}.webp)`;
    s.prepend(bg);
    if (s.dataset.bg2) {
      const b2 = document.createElement('div');
      b2.className = 'bg bg2';
      b2.style.backgroundImage = `url(img/bg-${s.dataset.bg2}.webp)`;
      bg.after(b2);
    }
  });

  function clean(s) {
    s.querySelectorAll('[data-dyn]').forEach((e) => e.remove());
    s.querySelectorAll('svg.waves').forEach((e) => (e.innerHTML = ''));
  }
  function stopAll() { live.forEach((a) => a.cancel()); live = []; }

  function show(n, st = 0) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    const prev = slides[cur];
    const next = slides[n];
    if (n !== cur) {
      stopAll();
      if (prev) {
        prev.classList.remove('on');
        prev.classList.add('off');
        const f = prev.animate([{ opacity: 1 }, { opacity: 0 }], { duration: RM ? 1 : 350, fill: 'both' });
        f.onfinish = () => { f.cancel(); if (slides[cur] === prev) return; prev.classList.remove('off'); clean(prev); };
      }
      slides.forEach((s) => s !== prev && s !== next && clean(s));
      next.getAnimations().forEach((a) => a.cancel()); // a fade-out still running if we come straight back
      next.classList.remove('off');
      clean(next);
      next.classList.add('on');
      next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: RM ? 1 : 450 });
      cur = n; step = 0;
      scenes[n](next, 0);
      for (let k = 1; k <= st; k++) { step = k; scenes[n](next, k); }
    } else if (st !== step) {
      step = st;
      scenes[n](next, st);
    }
    pg.textContent = `${cur + 1} / ${slides.length}`;
    history.replaceState(null, '', `#${cur + 1}${step ? '.' + (step + 1) : ''}`);
  }
  const steps = (n) => +(slides[n].dataset.steps || 1);
  function next() { if (step + 1 < steps(cur)) show(cur, step + 1); else if (cur < slides.length - 1) show(cur + 1); }
  function back() { if (cur > 0) show(cur - 1); else show(0); }

  addEventListener('keydown', (e) => {
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); back(); }
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(slides.length - 1);
    else if (e.key === 'f' || e.key === 'F' || e.key === 'а' || e.key === 'А') toggleFs();
    else if (e.key === 'r' || e.key === 'R') { const c = cur; cur = -1; show(c); } // replay the slide
  });
  addEventListener('click', (e) => { if (e.button === 0) next(); });
  addEventListener('contextmenu', (e) => { e.preventDefault(); back(); });
  function toggleFs() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }
  document.addEventListener('fullscreenchange', () => document.body.classList.toggle('fs', !!document.fullscreenElement));

  function fit() {
    const k = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `scale(${k})`;
  }
  addEventListener('resize', fit);
  fit();

  // Warm the cache so every slide is ready offline.
  const urls = new Set([...document.querySelectorAll('img')].map((i) => i.getAttribute('src')));
  slides.forEach((s) => { urls.add(`img/bg-${s.dataset.bg}.webp`); if (s.dataset.bg2) urls.add(`img/bg-${s.dataset.bg2}.webp`); });
  ['bean', 'bar', 'bar-open', 'box', 'sack', 'pod', 'truck', 'ship', 'basket', 'pin'].forEach((n) => urls.add(`img/${n}.webp`));
  urls.forEach((u) => { const i = new Image(); i.src = u; });

  function fromHash() {
    const m = location.hash.match(/^#(\d+)(?:\.(\d+))?/);
    const n = m ? +m[1] - 1 : 0, st = m && m[2] ? +m[2] - 1 : 0;
    if (n !== cur || st !== step) { cur = -1; show(n, st); }
  }
  addEventListener('hashchange', fromHash);
  fromHash();
  // For checking frames: deck.at(1500) freezes every running animation at 1.5 s.
  const at = (ms) => {
    slides.forEach((s) => s.getAnimations().forEach((a) => a.finish())); // slide cross-fades
    live.forEach((a) => { a.pause(); a.currentTime = ms; });
  };
  window.deck = { show, next, back, at };
})();
