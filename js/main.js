/* ===========================================================
   Randy Aryee — site behaviour

   The page is a stack of full-screen "scenes" that snap into place.
   One rAF loop drives everything that depends on scroll position:
   which scene is active, the nav + dot highlight, the progress bar,
   and the soft parallax on headings. Running it from a single loop
   keeps scrolling smooth; separate scroll listeners would not.
   =========================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Current year ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Theme toggle ---------- */
  var themeBtn = document.getElementById('theme-btn');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      if (window.heroScene) window.heroScene.recolor();
    });
  }

  /* ---------- Mobile nav ---------- */
  var navToggle = document.getElementById('nav-toggle');
  var navLinks  = document.getElementById('nav-links');

  function closeNav() {
    if (!navLinks) return;
    navLinks.classList.remove('open');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
  }

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') closeNav();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav();
    });
  }

  /* ---------- Placeholder links ---------- */
  // Links still marked data-todo have no real URL yet; keep them from jumping.
  document.querySelectorAll('a[data-todo]').forEach(function (a) {
    if (a.getAttribute('href') === '#') {
      a.addEventListener('click', function (e) { e.preventDefault(); });
      a.setAttribute('title', 'Link not set yet — add the URL in index.html');
    }
  });

  /* =========================================================
     Scenes
     ========================================================= */
  var scenes   = [].slice.call(document.querySelectorAll('.scene'));
  var dots     = [].slice.call(document.querySelectorAll('.scene-dots a'));
  var navAs    = [].slice.call(document.querySelectorAll('.nav-links a'));
  var bar      = document.getElementById('progress-bar');
  var nav      = document.getElementById('nav');
  var current  = -1;

  // Each scene's own reveal elements, in document order, so the
  // stagger follows reading order.
  var sceneReveals = scenes.map(function (sc) {
    return [].slice.call(sc.querySelectorAll('.reveal'));
  });

  // Headings drift against the scroll. These sit *inside* .sec-head,
  // never on a .reveal element itself — otherwise the inline transform
  // here would fight the reveal transition.
  var drifters = [].slice.call(document.querySelectorAll('.sec-head h2, .sec-head .eyebrow'))
    .map(function (el) {
      return { el: el, factor: el.tagName === 'H2' ? 0.045 : 0.075 };
    });

  function activate(index) {
    if (index === current) return;

    if (current > -1 && scenes[current]) {
      scenes[current].classList.remove('is-active');
      // Clear delays so leaving and returning replays cleanly.
      sceneReveals[current].forEach(function (el) { el.style.transitionDelay = ''; });
    }

    current = index;
    var scene = scenes[index];
    if (!scene) return;

    sceneReveals[index].forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i * 85, 520) + 'ms';
    });
    scene.classList.add('is-active');

    var id = scene.id;
    dots.forEach(function (d) {
      d.classList.toggle('active', d.getAttribute('href') === '#' + id);
    });
    // Structure and Talks have no nav link of their own. Each declares a
    // data-nav pointing at the nav item it belongs under, so the nav never
    // blanks out — including when the page is opened straight at that scene.
    var navTarget = scene.getAttribute('data-nav') || '#' + id;
    if (navAs.some(function (a) { return a.getAttribute('href') === navTarget; })) {
      navAs.forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('href') === navTarget);
      });
    }
  }

  var vh = window.innerHeight;
  var rafId = null;

  function frame() {
    rafId = null;
    var y = window.scrollY || window.pageYOffset;

    if (nav) nav.classList.toggle('scrolled', y > 8);

    // Progress across the whole document.
    if (bar) {
      var max = document.documentElement.scrollHeight - vh;
      bar.style.width = (max > 0 ? Math.min(1, y / max) * 100 : 0) + '%';
    }

    // The active scene is whichever one covers the middle of the screen.
    // This works for a scene twice the viewport's height just as well as
    // for a short one, which thresholds on an observer would not.
    var mid = y + vh * 0.5;
    var found = 0;
    for (var i = 0; i < scenes.length; i++) {
      var sc = scenes[i];
      var top = sc.offsetTop;
      if (mid >= top && mid < top + sc.offsetHeight) { found = i; break; }
      if (mid >= top) found = i;
    }
    activate(found);

    // Soft parallax: distance of each heading from the viewport centre.
    if (!reduceMotion) {
      for (var d = 0; d < drifters.length; d++) {
        var it = drifters[d];
        var r = it.el.getBoundingClientRect();
        if (r.bottom < -120 || r.top > vh + 120) continue;   // offscreen: skip
        var offset = (r.top + r.height / 2) - vh / 2;
        it.el.style.transform = 'translateY(' + (-offset * it.factor).toFixed(2) + 'px)';
      }
    }

    if (window.heroScene) window.heroScene.setScroll(y);
  }

  // Replace any frame still pending rather than guarding with a boolean
  // flag: if a flagged frame were ever dropped (a hidden tab, say) the
  // flag would stay set and scroll updates would stop for good.
  function onScroll() {
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(frame);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { vh = window.innerHeight; onScroll(); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) onScroll();
  });
  frame();

  /* ---------- Keyboard: step between scenes ----------
     Only when the current scene fits on screen. If it is taller, the
     arrow keys must keep scrolling through its content as normal. */
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;

    var dir = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') dir = 1;
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') dir = -1;
    else return;

    var sc = scenes[current];
    if (!sc) return;
    if (sc.offsetHeight > vh * 1.08 && e.key.indexOf('Arrow') === 0) return;

    var next = scenes[current + dir];
    if (!next) return;
    e.preventDefault();
    next.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  });

  /* ---------- Structure video ----------
     A GIF would animate regardless of anyone's motion preference and
     could not be paused. A video can be: held on its poster frame under
     prefers-reduced-motion, and played only while it is on screen. */
  var structVid = document.querySelector('.structure-stage video');
  if (structVid) {
    if (reduceMotion) {
      structVid.removeAttribute('autoplay');
      structVid.pause();
    } else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          var p = structVid.play();
          if (p && p.catch) p.catch(function () {});   // autoplay may be refused
        } else {
          structVid.pause();
        }
      }, { threshold: 0.15 }).observe(structVid);
    }
  }

  /* =========================================================
     Hero canvas: a slowly rotating stylised peptide backbone.
     Nodes sit on a 3-D helix; we project them to 2-D ourselves,
     so there is no library and no WebGL. Scrolling adds spin.
     ========================================================= */
  var canvas = document.getElementById('hero-canvas');
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext('2d');
  var portrait = document.querySelector('.hero-portrait');
  var W = 0, H = 0, dpr = 1;
  var running = false, raf = null, t = 0, scrollY = 0;
  var colors = {};

  var N = 110;                 // residues along the chain
  var RADIUS = 1;              // helix radius, scaled at draw time
  var TURNS = 3.6;             // how many turns the chain makes

  var chain = [];
  for (var i2 = 0; i2 < N; i2++) {
    var u = i2 / (N - 1);
    chain.push({
      a: u * Math.PI * 2 * TURNS,
      y: (u - 0.5) * 2.2,
      r: RADIUS * (0.72 + 0.28 * Math.sin(u * Math.PI * 3)),
      big: i2 % 9 === 0
    });
  }

  var motes = [];
  for (var m = 0; m < 26; m++) {
    motes.push({
      a: Math.random() * Math.PI * 2,
      y: (Math.random() - 0.5) * 2.6,
      r: 1.25 + Math.random() * 0.75,
      s: 0.6 + Math.random() * 1.6,
      sp: 0.25 + Math.random() * 0.5
    });
  }

  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    colors.accent = cs.getPropertyValue('--accent').trim() || '#0E9B9A';
    colors.accent2 = cs.getPropertyValue('--accent-2').trim() || '#7C3AED';
    colors.dot = cs.getPropertyValue('--dot').trim() || 'rgba(0,0,0,.07)';
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function project(a, y, r, scale, cx, cy, spin, tilt) {
    var ang = a + spin;
    var x3 = Math.cos(ang) * r;
    var z3 = Math.sin(ang) * r;
    var yt = y * Math.cos(tilt) - z3 * Math.sin(tilt);
    var zt = y * Math.sin(tilt) + z3 * Math.cos(tilt);
    var persp = 1 / (1 + zt * 0.22);        // depth → size
    return { x: cx + x3 * scale * persp, y: cy + yt * scale * persp, d: persp };
  }

  function draw() {
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);

    // The canvas is hidden below 900px, so it only ever draws beside the
    // text column, never behind it. It centres on the portrait and is
    // sized to it, so it reads as turning around the photo.
    var scale = Math.min(W, H) * 0.2;
    var cx = W * 0.72;
    var cy0 = H * 0.5;
    if (portrait) {
      var pr = portrait.getBoundingClientRect();
      var cr = canvas.getBoundingClientRect();
      if (pr.width) {
        scale = pr.width * 0.68;
        cx = pr.left - cr.left + pr.width / 2;
        cy0 = pr.top - cr.top + pr.height / 2;
      }
    }
    // Scrolling lifts and spins the helix, so the hero feels connected
    // to the scenes below rather than sitting behind them.
    var cy = cy0 - scrollY * 0.12;
    var spin = t * 0.0022 + scrollY * 0.0016;
    var tilt = 0.42 + Math.sin(t * 0.0006) * 0.08;

    ctx.fillStyle = colors.dot;
    var step = 34;
    for (var gx = step; gx < W; gx += step) {
      for (var gy = step; gy < H; gy += step) ctx.fillRect(gx, gy, 1.4, 1.4);
    }

    for (var k = 0; k < motes.length; k++) {
      var mo = motes[k];
      var mp = project(mo.a, mo.y + Math.sin(t * 0.0009 * mo.sp + k) * 0.12, mo.r, scale, cx, cy, spin * mo.sp, tilt);
      ctx.globalAlpha = 0.10 + mp.d * 0.16;
      ctx.fillStyle = k % 2 ? colors.accent2 : colors.accent;
      ctx.beginPath();
      ctx.arc(mp.x, mp.y, mo.s * mp.d, 0, Math.PI * 2);
      ctx.fill();
    }

    var pts = chain.map(function (c) {
      return project(c.a, c.y, c.r, scale, cx, cy, spin, tilt);
    });

    for (var j = 0; j < pts.length - 1; j++) {
      var p = pts[j], q = pts[j + 1];
      var depth = (p.d + q.d) / 2;
      ctx.globalAlpha = Math.max(0, (depth - 0.72) * 1.5);
      ctx.strokeStyle = j / pts.length < 0.5 ? colors.accent : colors.accent2;
      ctx.lineWidth = 1.5 * depth;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }

    var order = pts.map(function (p, idx) { return { p: p, i: idx }; })
                   .sort(function (a, b) { return a.p.d - b.p.d; });

    for (var n = 0; n < order.length; n++) {
      var pt = order[n].p, idx = order[n].i;
      var big = chain[idx].big;
      ctx.globalAlpha = Math.max(0, (pt.d - 0.70) * 1.7);
      ctx.fillStyle = idx / pts.length < 0.5 ? colors.accent : colors.accent2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, (big ? 4.2 : 2.1) * pt.d, 0, Math.PI * 2);
      ctx.fill();

      if (big) {
        ctx.globalAlpha = Math.max(0, (pt.d - 0.75) * 0.9);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 9 * pt.d, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.globalAlpha = 1;
  }

  function loop() { t += 16; draw(); raf = requestAnimationFrame(loop); }
  function start() {
    // Hidden on narrow screens by CSS; clientWidth is 0 then, so skip the loop.
    if (running || reduceMotion || !canvas.clientWidth) return;
    running = true;
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  readColors();
  resize();

  window.heroScene = {
    recolor: function () { readColors(); draw(); },
    setScroll: function (y) {
      scrollY = y;
      if (!running) draw();   // keep it in step even when paused
    }
  };

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(resize, 120);
  });

  // Only animate while the hero is on screen, and pause on a hidden tab.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries[0].isIntersecting ? start() : stop();
    }, { threshold: 0 }).observe(canvas);
  } else {
    start();
  }

  document.addEventListener('visibilitychange', function () {
    document.hidden ? stop() : start();
  });
})();
