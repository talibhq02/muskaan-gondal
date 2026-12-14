/* Muskaan Gondal — portfolio runtime */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* Chromium can refract the backdrop through an SVG filter. Safari/Firefox get frosted glass. */
  const ua = navigator.userAgent;
  if (/Chrome|Chromium|Edg\//.test(ua) && !/Mobile|Android/.test(ua) && CSS.supports('backdrop-filter', 'url(#lg)')) {
    document.documentElement.classList.add('lg-svg');
  }

  /* ---------------- wallpaper ---------------- */
  const cvs = $('#wall'), ctx = cvs.getContext('2d');
  const pages = $$('.page');
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const palettes = pages.map(p => (p.dataset.pal || '#ff2e88,#ff7a1a,#7b2cff,#ffd23f').split(',').map(hex));
  let cur = palettes[0].map(c => c.slice());
  let target = palettes[0];
  const blobs = [
    { x: .2, y: .25, r: .42, sx: .00011, sy: .00017, p: 0 },
    { x: .8, y: .3, r: .38, sx: .00014, sy: .0001, p: 2 },
    { x: .35, y: .85, r: .45, sx: .00009, sy: .00013, p: 4 },
    { x: .85, y: .8, r: .32, sx: .00016, sy: .00012, p: 1 }
  ];
  let W, H, mx = .5, my = .5;
  function size() { W = cvs.width = Math.ceil(innerWidth / 6); H = cvs.height = Math.ceil(innerHeight / 6); }
  size(); addEventListener('resize', size);
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; }, { passive: true });
  function paint(t) {
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) cur[i][k] += (target[i][k] - cur[i][k]) * .035;
    ctx.fillStyle = '#08070b'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    blobs.forEach((b, i) => {
      const tt = reduce ? 0 : t;
      const x = (b.x + Math.sin(tt * b.sx + b.p) * .18 + (mx - .5) * .06 * (i % 2 ? 1 : -1)) * W;
      const y = (b.y + Math.cos(tt * b.sy + b.p) * .16 + (my - .5) * .06) * H;
      const r = b.r * Math.max(W, H);
      const [R, G, B] = cur[i];
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${R|0},${G|0},${B|0},.62)`);
      g.addColorStop(1, `rgba(${R|0},${G|0},${B|0},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    });
    ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);

  /* ---------------- dissolve on scroll ---------------- */
  const inners = pages.map(p => $('.in', p));
  let active = -1;
  function onScroll() {
    const vh = innerHeight;
    pages.forEach((p, i) => {
      const r = p.getBoundingClientRect();
      const inn = inners[i];
      // how far this page has left the screen through the top (0 → 1)
      const out = clamp((vh * .62 - r.bottom) / (vh * .62), 0, 1);
      const isLast = i === pages.length - 1;
      if (out > 0.001 && !isLast && !reduce) {
        const e = out * out * (3 - 2 * out);
        p.classList.add('dissolving');
        const cell = innerWidth < 680 ? 12 : 16;
        inn.style.setProperty('--cell', cell + 'px');
        inn.style.setProperty('--r', (cell * .75 * Math.pow(1 - e, 1.15)).toFixed(2) + 'px');
        inn.style.transform = `translateY(${(e * vh * .22).toFixed(1)}px) scale(${(1 - e * .07).toFixed(4)})`;
        inn.style.filter = `blur(${(e * 6).toFixed(2)}px)`;
        inn.style.opacity = (1 - e * .35).toFixed(3);
      } else if (p.classList.contains('dissolving')) {
        p.classList.remove('dissolving');
        inn.style.transform = inn.style.filter = inn.style.opacity = '';
      }
      if (r.top < vh * .72 && r.bottom > vh * .2) p.classList.add('seen');
    });
    // which page owns the middle of the screen
    let best = 0;
    pages.forEach((p, i) => { const r = p.getBoundingClientRect(); if (r.top <= innerHeight * .45) best = i; });
    if (best !== active) { active = best; target = palettes[best]; setDock(p2id(pages[best])); }
    dock && dock.classList.toggle('hide', false);
  }
  const p2id = p => p.dataset.nav || p.id;
  addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
  addEventListener('resize', onScroll);

  /* ---------------- dock with liquid blob ---------------- */
  const dock = $('.dock');
  let blob, bx = 0, bw = 60, vx = 0, vw = 0, tx = 0, tw = 60;
  function setDock(id) {
    if (!dock) return;
    const links = $$('a', dock);
    const a = links.find(l => l.getAttribute('href') === '#' + id) || links[0];
    links.forEach(l => l.classList.toggle('on', l === a));
    tx = a.offsetLeft; tw = a.offsetWidth;
  }
  if (dock) {
    blob = document.createElement('i'); blob.className = 'blob'; dock.prepend(blob);
    const loop = () => {
      // spring
      const k = .16, d = .72;
      vx = (vx + (tx - bx) * k) * d; bx += vx;
      vw = (vw + (tw - bw) * k) * d; bw += vw;
      const stretch = Math.min(Math.abs(vx) * 1.6, 40);
      blob.style.transform = `translateX(${bx - stretch / 2}px)`;
      blob.style.width = (bw + stretch) + 'px';
      blob.style.height = '';
      requestAnimationFrame(loop);
    };
    loop();
    $$('a', dock).forEach(a => a.addEventListener('click', e => {
      const t = $(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      tx = a.offsetLeft; tw = a.offsetWidth;
      t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    }));
  }

  /* ---------------- glass: specular + magnetic ---------------- */
  if (fine) {
    document.addEventListener('pointermove', e => {
      const g = e.target.closest && e.target.closest('.glass');
      if (!g) return;
      const r = g.getBoundingClientRect();
      g.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      g.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
    $$('.btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width / 2) / r.width, dy = (e.clientY - r.top - r.height / 2) / r.height;
        b.style.translate = `${dx * 10}px ${dy * 8}px`;
      });
      b.addEventListener('pointerleave', () => { b.style.translate = '0 0'; b.style.transition += ''; });
    });
    // tilt
    $$('[data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 14 + 'deg');
        el.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * 10 + 'deg');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
    });
  }

  /* ---------------- hero name ---------------- */
  $$('.name .row').forEach(row => {
    row.innerHTML = [...row.textContent].map(c => `<span class="ch">${c}</span>`).join('');
  });
  const chs = $$('.name .ch');
  if (fine && chs.length) {
    addEventListener('pointermove', e => {
      chs.forEach(c => {
        const r = c.getBoundingClientRect();
        const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        const f = clamp(1 - d / 260, 0, 1);
        c.style.fontVariationSettings = `"wdth" ${80 + f * 40}`;
        c.style.transform = `translateY(${-f * 10}px)`;
      });
    }, { passive: true });
  }
  // occasional sparkle letter
  if (chs.length && !reduce) setInterval(() => {
    const c = chs[Math.random() * chs.length | 0];
    c.classList.add('hot'); setTimeout(() => c.classList.remove('hot'), 900);
  }, 1400);

  /* ---------------- role swap ---------------- */
  const swap = $('.role .swap');
  if (swap) {
    const words = swap.dataset.words.split('|'); let i = 0;
    swap.innerHTML = `<span>${words[0]}</span>`;
    setInterval(() => {
      const s = $('span', swap); s.classList.add('out');
      setTimeout(() => { i = (i + 1) % words.length; s.textContent = words[i]; s.classList.remove('out'); }, 420);
    }, 2300);
  }

  /* ---------------- notifications ---------------- */
  const nbox = $('.notifs');
  if (nbox) {
    const items = JSON.parse($('#notif-data').textContent);
    let k = 0;
    const make = n => {
      const el = document.createElement('div');
      el.className = 'notif glass';
      el.innerHTML = `<div class="ic" style="background:${n.c}">${n.i}</div><div class="t"><b>${n.h}</b><span>${n.s}</span></div><time>${n.t}</time>`;
      return el;
    };
    const max = innerWidth < 680 ? 2 : 4;
    for (; k < max; k++) { const el = make(items[k]); el.style.animationDelay = (.6 + k * .35) + 's'; nbox.append(el); }
    if (!reduce) setInterval(() => {
      const last = nbox.lastElementChild;
      last.classList.add('leave');
      setTimeout(() => { last.remove(); const el = make(items[k++ % items.length]); nbox.prepend(el); }, 550);
    }, 3200);
  }

  /* ---------------- count-up + sparks ---------------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; io.unobserve(el);
    const n = $('.num', el), to = +n.dataset.to, t0 = performance.now();
    const step = t => { const p = clamp((t - t0) / 1600, 0, 1); n.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    $$('.spark i', el).forEach((b, j) => setTimeout(() => b.style.height = (20 + Math.random() * 80) + '%', j * 50));
  }), { threshold: .4 });
  $$('.stat').forEach(s => {
    const sp = $('.spark', s);
    if (sp) sp.innerHTML = '<i></i>'.repeat(14);
    io.observe(s);
  });

  /* ---------------- story viewer ---------------- */
  const viewer = $('.viewer');
  const dataEl = $('#stories');
  if (viewer && dataEl) {
    const S = JSON.parse(dataEl.textContent);
    const slidesBox = $('.slides', viewer), prog = $('.prog', viewer);
    const whoB = $('.vb', viewer), whoS = $('.vs', viewer), openBtn = $('.open-deck', viewer);
    let story = 0, idx = 0, timer = 0, t0 = 0, raf, paused = false, pausedAt = 0;
    const DUR = 6500;
    function render() {
      const s = S[story];
      whoB.textContent = s.who; whoS.textContent = s.tag;
      openBtn.href = s.link;
      $('span', openBtn).textContent = s.cta || 'Open the deck';
      slidesBox.innerHTML = s.slides.map(sl => `
        <div class="slide ${sl.img ? 'shade' : ''}" style="background:${sl.bg || s.bg};color:${sl.fg || s.fg || '#fff'}">
          ${sl.img ? `<div class="bg ${sl.contain ? 'contain' : ''}"><img src="${sl.img}" alt="${sl.alt || ''}" loading="lazy"></div>` : ''}
          ${sl.eyebrow ? `<div class="eyebrow">${sl.eyebrow}</div>` : ''}
          ${sl.h ? `<h4>${sl.h}</h4>` : ''}
          ${sl.p ? `<p>${sl.p}</p>` : ''}
          ${sl.q ? `<blockquote>${sl.q}</blockquote>` : ''}
          ${sl.list ? `<ul>${sl.list.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
        </div>`).join('');
      prog.innerHTML = s.slides.map(() => '<i><b></b></i>').join('');
      go(0);
    }
    function go(i) {
      const s = S[story];
      if (i >= s.slides.length) { if (story < S.length - 1) { story++; return render(); } return close(); }
      if (i < 0) { if (story > 0) { story--; render(); return go(S[story].slides.length - 1); } i = 0; }
      idx = i;
      $$('.slide', slidesBox).forEach((el, j) => el.classList.toggle('on', j === i));
      $$('.prog b', viewer).forEach((b, j) => b.style.width = j < i ? '100%' : '0%');
      t0 = performance.now(); pausedAt = 0;
    }
    function tick(t) {
      if (!viewer.classList.contains('open')) return;
      if (!paused) {
        const p = clamp((t - t0) / DUR, 0, 1);
        const b = $$('.prog b', viewer)[idx]; if (b) b.style.width = (p * 100) + '%';
        if (p >= 1) go(idx + 1);
      }
      raf = requestAnimationFrame(tick);
    }
    function open(n) {
      story = n; render(); viewer.classList.add('open'); document.body.style.overflow = 'hidden';
      dock && dock.classList.add('hide');
      cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    }
    function close() {
      viewer.classList.remove('open'); document.body.style.overflow = '';
      dock && dock.classList.remove('hide'); cancelAnimationFrame(raf);
    }
    const pause = v => { if (v) { paused = true; pausedAt = performance.now(); } else if (paused) { t0 += performance.now() - pausedAt; paused = false; } };
    $$('[data-story]').forEach(b => b.addEventListener('click', () => open(+b.dataset.story)));
    $('.tapL', viewer).addEventListener('click', () => go(idx - 1));
    $('.tapR', viewer).addEventListener('click', () => go(idx + 1));
    $('.prev', viewer).addEventListener('click', () => go(idx - 1));
    $('.next', viewer).addEventListener('click', () => go(idx + 1));
    $('.x', viewer).addEventListener('click', close);
    $('.scrim', viewer).addEventListener('click', close);
    const frame = $('.frame', viewer);
    frame.addEventListener('pointerdown', () => pause(true));
    frame.addEventListener('pointerup', () => pause(false));
    frame.addEventListener('pointerleave', () => pause(false));
    // swipe down to close
    let sy = null;
    frame.addEventListener('touchstart', e => sy = e.touches[0].clientY, { passive: true });
    frame.addEventListener('touchend', e => { if (sy !== null && e.changedTouches[0].clientY - sy > 110) close(); sy = null; });
    addEventListener('keydown', e => {
      if (!viewer.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') go(idx + 1);
      if (e.key === 'ArrowLeft') go(idx - 1);
    });
  }

  /* fizz bubbles on the Coca-Cola cover */
  $$('.c-coke').forEach(c => {
    for (let i = 0; i < 9; i++) {
      const b = document.createElement('i'); b.className = 'bub';
      const s = 6 + Math.random() * 14;
      Object.assign(b.style, { width: s + 'px', height: s + 'px', left: (8 + Math.random() * 84) + '%', bottom: '0', animationDuration: (3 + Math.random() * 4) + 's', animationDelay: (-Math.random() * 6) + 's' });
      c.append(b);
    }
  });

  /* DM box → mailto */
  const dm = $('.dm');
  if (dm) dm.addEventListener('submit', e => {
    e.preventDefault();
    const v = $('input', dm).value.trim();
    location.href = `mailto:muskaangondal9@gmail.com?subject=${encodeURIComponent('Hello Muskaan')}&body=${encodeURIComponent(v)}`;
  });

  onScroll();
  setTimeout(onScroll, 60);
})();
