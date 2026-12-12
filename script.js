/* ==========================================================================
   Bharati Venkatesan · Portfolio interactions
   Vanilla JS + GSAP (ScrollTrigger, SplitText), all vendored in assets/vendor.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var hasGSAP = typeof window.gsap !== 'undefined';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (hasGSAP) {
    var plugins = [];
    if (window.ScrollTrigger) plugins.push(window.ScrollTrigger);
    if (window.SplitText) plugins.push(window.SplitText);
    gsap.registerPlugin.apply(gsap, plugins);
  }

  var $ = function (s, ctx) { return (ctx || document).querySelector(s); };
  var $$ = function (s, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(s)); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };

  /* ------------------------------------------------------------------------
     1. Theme (day / night)
     ------------------------------------------------------------------------ */
  var themeBtn = $('#themeToggle');
  var metaTheme = $('meta[name="theme-color"]');

  function currentTheme() { return root.getAttribute('data-theme') === 'night' ? 'night' : 'day'; }

  function applyTheme(theme, animate) {
    root.setAttribute('data-theme', theme);
    try { localStorage.setItem('bv-theme', theme); } catch (e) {}
    var night = theme === 'night';
    if (themeBtn) {
      themeBtn.setAttribute('aria-checked', night ? 'true' : 'false');
      themeBtn.setAttribute('aria-label', night ? 'Switch to day mode' : 'Switch to night mode');
    }
    if (metaTheme) metaTheme.setAttribute('content', night ? '#0A1128' : '#C2DCF2');
    var shadow = $('#nightShadow feDropShadow');
    if (shadow) {
      if (hasGSAP && animate) gsap.to(shadow, { attr: { 'flood-opacity': night ? 0.38 : 0 }, duration: 0.45, ease: 'power1.out' });
      else shadow.setAttribute('flood-opacity', night ? 0.38 : 0);
    }
  }
  function toggleTheme() { applyTheme(currentTheme() === 'night' ? 'day' : 'night', true); }

  applyTheme(currentTheme(), false);
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
  var lampBtn = $('#lampToggle');
  if (lampBtn) lampBtn.addEventListener('click', toggleTheme);

  /* ------------------------------------------------------------------------
     2. Headroom header
     ------------------------------------------------------------------------ */
  var header = $('#siteHeader');
  if (header) {
    var lastY = window.scrollY, ticking = false;
    var onScroll = function () {
      var y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 10);
      if (y > lastY + 4 && y > 90) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y <= 90) header.classList.remove('is-hidden');
      lastY = y; ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    // Reveal the header when keyboard focus lands inside it
    header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });
    onScroll();
  }

  /* ------------------------------------------------------------------------
     3. Ambient lo-fi loop (Web Audio, generated live, muted until clicked)
     ------------------------------------------------------------------------ */
  var LoFi = (function () {
    var ctx, master, bus, noiseBuf, timer, crackle;
    var playing = false, step = 0, nextTime = 0;
    var BPM = 72, SPB = 60 / BPM, EIGHTH = SPB / 2;
    // Fmaj7, Em7, Dm7, Cmaj7 (midi)
    var CHORDS = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]];
    var BASS = [41, 40, 38, 36];
    var mtof = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

    function build() {
      var AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0;
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20; comp.ratio.value = 3;
      var warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 2200; warm.Q.value = 0.4;
      bus = ctx.createGain(); bus.gain.value = 1;
      bus.connect(warm); warm.connect(comp); comp.connect(master); master.connect(ctx.destination);

      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

      // vinyl crackle bed
      var crBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      var c = crBuf.getChannelData(0);
      for (var j = 0; j < c.length; j++) {
        c[j] = (Math.random() * 2 - 1) * 0.012;
        if (Math.random() < 0.0006) c[j] = (Math.random() * 2 - 1) * 0.5;
      }
      crackle = ctx.createBufferSource(); crackle.buffer = crBuf; crackle.loop = true;
      var crF = ctx.createBiquadFilter(); crF.type = 'highpass'; crF.frequency.value = 1400;
      var crG = ctx.createGain(); crG.gain.value = 0.18;
      crackle.connect(crF); crF.connect(crG); crG.connect(master);
      crackle.start();
    }

    function pad(notes, t, dur) {
      notes.forEach(function (n) {
        [-7, 7].forEach(function (det) {
          var o = ctx.createOscillator(); o.type = 'triangle';
          o.frequency.value = mtof(n); o.detune.value = det;
          var g = ctx.createGain();
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(0.028, t + 0.9);
          g.gain.setValueAtTime(0.028, t + dur - 0.6);
          g.gain.linearRampToValueAtTime(0, t + dur + 0.8);
          o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.9);
        });
      });
    }
    function key(n, t) {
      var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(n);
      var o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = mtof(n) * 2.001;
      var g = ctx.createGain(); var g2 = ctx.createGain(); g2.gain.value = 0.25;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 1.4);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bus);
      o.start(t); o2.start(t); o.stop(t + 1.5); o2.stop(t + 1.5);
    }
    function bass(n, t, dur) {
      var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(n);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
    }
    function kick(t) {
      var o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
      var g = ctx.createGain(); g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.4);
    }
    function noiseHit(t, type, freq, vol, dur) {
      var s = ctx.createBufferSource(); s.buffer = noiseBuf;
      var f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.8;
      var g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.02);
    }

    function schedule() {
      while (nextTime < ctx.currentTime + 0.15) {
        var bar = Math.floor(step / 8) % 4, e = step % 8;
        var swing = (e % 2 === 1) ? EIGHTH * 0.16 : 0;
        var t = nextTime + swing;
        if (e === 0) { pad(CHORDS[bar], t, SPB * 4); bass(BASS[bar], t, SPB * 1.8); }
        if (e === 5) bass(BASS[bar] + 7, t, SPB * 0.9);
        if (e === 0 || e === 5) kick(t);
        if (e === 2 || e === 6) noiseHit(t, 'bandpass', 1800, 0.07, 0.16);
        noiseHit(t, 'highpass', 7000, e % 2 ? 0.012 : 0.02, 0.05);
        if (Math.random() < 0.42 && e % 2 === 0) {
          var ch = CHORDS[bar];
          key(ch[Math.floor(Math.random() * ch.length)] + 12, t + 0.02);
        }
        nextTime += EIGHTH; step++;
      }
    }

    return {
      toggle: function () {
        if (!ctx) build();
        if (!playing) {
          ctx.resume();
          nextTime = ctx.currentTime + 0.08;
          timer = setInterval(schedule, 25);
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.setTargetAtTime(0.55, ctx.currentTime, 0.6);
          playing = true;
        } else {
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
          clearInterval(timer);
          playing = false;
          setTimeout(function () { if (!playing) ctx.suspend(); }, 1400);
        }
        return playing;
      }
    };
  })();

  var audioBtn = $('#audioToggle');
  if (audioBtn) {
    audioBtn.addEventListener('click', function () {
      var on = LoFi.toggle();
      audioBtn.classList.toggle('is-playing', on);
      audioBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      audioBtn.setAttribute('aria-label', on ? 'Pause ambient lo-fi sound' : 'Play ambient lo-fi sound');
    });
  }

  /* ------------------------------------------------------------------------
     4. Four state square cursor (desktop only)
     ------------------------------------------------------------------------ */
  var cursor = $('#cursor');
  if (cursor && finePointer && hasGSAP) {
    root.classList.add('has-cursor');
    var xTo = gsap.quickTo(cursor, 'x', { duration: 0.08, ease: 'power3' });
    var yTo = gsap.quickTo(cursor, 'y', { duration: 0.08, ease: 'power3' });
    var state = '';
    var CLICKABLE = 'a, button, [role="switch"], label, input, select, textarea, summary, .sticker';
    var TEXT = 'p, h1, h2, h3, h4, li, dd, dt, blockquote, figcaption, small, strong';
    var setState = function (s) {
      if (s === state) return;
      cursor.classList.remove('is-text', 'is-link', 'is-project');
      if (s) cursor.classList.add('is-' + s);
      state = s;
    };
    var first = true;
    window.addEventListener('pointermove', function (e) {
      if (first) { gsap.set(cursor, { x: e.clientX, y: e.clientY }); first = false; }
      xTo(e.clientX); yTo(e.clientY);
      cursor.classList.remove('is-hidden');
      var t = e.target;
      if (!(t instanceof Element)) return setState('');
      if (t.closest('[data-cursor="project"]')) setState('project');
      else if (t.closest(CLICKABLE)) setState('link');
      else if (t.closest(TEXT)) setState('text');
      else setState('');
    }, { passive: true });
    document.addEventListener('mouseleave', function () { cursor.classList.add('is-hidden'); });
    document.addEventListener('mouseenter', function () { cursor.classList.remove('is-hidden'); });
  }

  /* ------------------------------------------------------------------------
     5. Masked bottom to top text reveals
     ------------------------------------------------------------------------ */
  function revealTween(el, opts) {
    opts = opts || {};
    if (el.tagName === 'UL' || el.tagName === 'OL') {
      el.style.overflow = 'hidden';
      el.style.paddingBottom = '2px';
      return gsap.from(el.children, Object.assign({ yPercent: 120, duration: 0.9, ease: 'expo.out', stagger: 0.06 }, opts));
    }
    if (window.SplitText) {
      var tween;
      SplitText.create(el, {
        type: 'lines', mask: 'lines', autoSplit: true, linesClass: 'split-line',
        onSplit: function (self) {
          tween = gsap.from(self.lines, Object.assign({ yPercent: 100, duration: 0.95, ease: 'expo.out', stagger: 0.08 }, opts));
          return tween;
        }
      });
      return tween;
    }
    // fallback: single mask
    var inner = document.createElement('span'); inner.className = 'mask-inner';
    while (el.firstChild) inner.appendChild(el.firstChild);
    var mask = document.createElement('span'); mask.className = 'mask'; mask.appendChild(inner);
    el.appendChild(mask);
    return gsap.from(inner, Object.assign({ yPercent: 100, duration: 0.95, ease: 'expo.out' }, opts));
  }

  function initReveals() {
    if (!hasGSAP || !window.ScrollTrigger || reduceMotion) return;

    // Project rows: thumbnail fades and scales in, text enters through masks
    $$('.project').forEach(function (row) {
      var thumb = $('.thumb', row);
      var st = { trigger: row, start: 'top 82%', once: true };
      gsap.fromTo(thumb, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 1.1, ease: 'expo.out', scrollTrigger: st });
      $$('[data-reveal]', row).forEach(function (el, i) {
        revealTween(el, { delay: 0.12 + i * 0.08, scrollTrigger: { trigger: row, start: 'top 82%', once: true } });
      });
    });

    // Everything else marked with data-reveal
    $$('[data-reveal]').forEach(function (el) {
      if (el.closest('.project')) return;
      revealTween(el, { scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
  }

  /* ------------------------------------------------------------------------
     6. Hero: typewriter, clouds, birds, hair strands, skyline
     ------------------------------------------------------------------------ */
  function initTypewriter() {
    var h = $('#heroTitle');
    if (!h) return;
    var out = $('.tw-text', h), caret = $('.tw-caret', h);
    var wide = window.innerWidth > 560;
    var text = 'Bharati is a product designer' + (wide ? '\n' : ' ') + 'who builds for value.';
    if (reduceMotion) {
      out.innerHTML = text.replace('\n', '<br>');
      caret.classList.add('is-done');
      return;
    }
    var i = 0;
    (function type() {
      if (i >= text.length) { caret.classList.add('is-done'); return; }
      var ch = text[i++];
      if (ch === '\n') out.appendChild(document.createElement('br'));
      else out.appendChild(document.createTextNode(ch));
      setTimeout(type, 45);
    })();
  }

  function buildSkyline() {
    var svg = $('#skyline');
    if (!svg) return;
    var W = Math.max(320, Math.round(svg.getBoundingClientRect().width));
    var H = Math.max(60, Math.round(svg.getBoundingClientRect().height));
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var ns = 'http://www.w3.org/2000/svg';
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var x = 0, seed = 11;
    var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    while (x < W) {
      var bw = 26 + rnd() * 54;
      var bh = H * (0.3 + rnd() * 0.65);
      var r = document.createElementNS(ns, 'rect');
      r.setAttribute('class', 'bld');
      r.setAttribute('x', x.toFixed(1)); r.setAttribute('y', (H - bh).toFixed(1));
      r.setAttribute('width', (bw + 0.5).toFixed(1)); r.setAttribute('height', bh.toFixed(1));
      svg.appendChild(r);
      // a few lit windows, kept sparse so the skyline stays calm
      for (var wy = H - bh + 8; wy < H - 6; wy += 9) {
        for (var wx = x + 6; wx < x + bw - 6; wx += 8) {
          if (rnd() < 0.09) {
            var w = document.createElementNS(ns, 'rect');
            w.setAttribute('class', 'win');
            w.setAttribute('x', wx.toFixed(1)); w.setAttribute('y', wy.toFixed(1));
            w.setAttribute('width', 3); w.setAttribute('height', 4);
            w.setAttribute('opacity', (0.35 + rnd() * 0.55).toFixed(2));
            svg.appendChild(w);
          }
        }
      }
      x += bw + (rnd() < 0.3 ? 4 + rnd() * 10 : 0);
    }
  }

  var skyTweens = [];
  function initSky() {
    if (!hasGSAP || !$('.hero')) return;
    skyTweens.forEach(function (t) { t.kill(); });
    skyTweens = [];
    var W = window.innerWidth;

    // drifting clouds
    $$('.cloud').forEach(function (c) {
      var w = c.getBoundingClientRect().width || 200;
      var speed = parseFloat(c.getAttribute('data-speed')) || 140; // seconds per full pass
      var t = gsap.fromTo(c, { x: -w - 20 }, { x: W + 20, duration: speed * (W / 1440 + 0.4), ease: 'none', repeat: -1 });
      t.progress(Math.random());
      if (reduceMotion) t.pause();
      skyTweens.push(t);
    });
    if (reduceMotion) return;

    // two small birds gliding across every 8 seconds
    var birds = $$('.bird');
    var tl = gsap.timeline({ repeat: -1, repeatDelay: 1.6, delay: 1.5 });
    birds.forEach(function (b, i) {
      var y0 = (i ? 26 : 18) + rand(-3, 3);
      tl.fromTo(b, { x: -40, y: 0, top: y0 + '%', opacity: 0 },
        { x: W + 40, y: -18 - i * 6, duration: 6.4, ease: 'none',
          keyframes: { opacity: [0, 0.85, 0.85, 0.85, 0] } }, i * 0.45);
    });
    skyTweens.push(tl);
    birds.forEach(function (b, i) {
      skyTweens.push(gsap.to(b, { scaleY: 0.45, duration: 0.32 + i * 0.05, yoyo: true, repeat: -1, ease: 'sine.inOut', transformOrigin: '50% 80%' }));
    });
  }

  function initStrands() {
    if (!hasGSAP || reduceMotion) return;
    var l = $('.strand-l'), r = $('.strand-r');
    if (l) gsap.fromTo(l, { rotation: -2.5 }, { rotation: 2.5, transformOrigin: '50% 0%', duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    if (r) gsap.fromTo(r, { rotation: 2.5 }, { rotation: -2.5, transformOrigin: '50% 0%', duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.6 });
  }

  /* ------------------------------------------------------------------------
     7. Outside work: paper unwrap + die cut stickers
     ------------------------------------------------------------------------ */
  var STICKERS = [
    // slug, caption, desktop [x, y, w, rot], mobile [x, y, w, rot], alt
    ['fred-again', 'zesty techno', [4, 3, 20, -5], [2, 2, 30, -5], 'Fred again.. on the decks'],
    ['figma', 'when will you invite me to config?', [28, 5, 11, -4], [34, 3, 15, -4], 'Figma logo'],
    ['claude', '2am design partner', [43, 9, 10, 9], [46, 19, 14, 9], 'Claude logo'],
    ['parmesan', 'Make it snow parmigiano', [56, 2, 11, 6], [52, 2, 18, 6], 'A block of parmesan cheese'],
    ['shiv-roy', 'greatest show ever made', [72, 4, 19, 3], [72, 3, 26, 3], 'Shiv Roy from Succession'],
    ['einstein', 'general relativity is badass', [2, 31, 22, -2], [2, 23, 40, -2], 'Einstein field equations'],
    ['spotify', 'streaming 24 x 7', [27, 24, 10, 8], [62, 24, 15, 8], 'Spotify logo'],
    ['coffee', 'what the hell is decaf?', [38.5, 27, 13, -6], [79, 23, 20, -6], 'A cup of black coffee'],
    ['jimmy-fallon', 'best meal-time show', [55, 24, 11, -5], [26, 35, 18, -5], 'The Tonight Show Starring Jimmy Fallon logo'],
    ['pantone', 'makes SO much sense', [69, 31, 22, -3], [46, 38, 34, -3], 'Pantone logo'],
    ['event-horizon', 'that was pretty smart', [5, 45, 13, -4], [3, 33, 20, -4], 'A radio telescope from the Event Horizon Telescope array'],
    ['badminton', 'hours fly by', [21, 51, 8, 6], [84, 37, 13, 6], 'A badminton shuttlecock'],
    ['geist', 'is the new inter', [31, 47, 16, 3], [46, 47, 26, 3], 'Geist typeface wordmark'],
    ['devil-wears-prada', 'never gets old', [50, 44, 16, -7], [24, 51, 26, -7], 'The red stiletto from The Devil Wears Prada'],
    ['porcupine-tree', 'progressive rock era', [71, 47, 17, 4], [70, 50, 28, 4], 'Steven Wilson of Porcupine Tree playing guitar'],
    ['gym', 'muscle memory is real', [4, 73, 12, 8], [2, 57, 20, 8], 'A pair of dumbbells'],
    ['pastry', 'loml', [19, 75, 15, -6], [30, 73, 26, -6], 'A pastry topped with raspberries and pistachio'],
    ['brat', 'still in brat summer', [37, 68, 12, 4], [57, 70, 20, 4], 'Charli xcx brat album cover'],
    ['study-lamp', 'ceiling lights? never.', [52, 70, 9, -3], [80, 72, 14, -3], 'A glowing study lamp on a desk'],
    ['emma-chamberlain', 'internet bestie (unconfirmed)', [64, 70, 17, -4], [3, 78, 26, -4], 'Emma Chamberlain laughing']
  ];

  function initOutside() {
    var stage = $('#paperStage');
    if (!stage) return;
    var paper = $('#paper'), wrap = $('#stickers'), tip = $('#stickerTip'), tipText = $('.tip-text', tip);
    var creases = $('#paperCreases');
    var mobileMQ = window.matchMedia('(max-width: 640px)');

    // crumple facets (low poly crease texture)
    (function buildCreases() {
      var ns = 'http://www.w3.org/2000/svg', cols = 9, rows = 8, pts = [];
      for (var r = 0; r <= rows; r++) {
        pts[r] = [];
        for (var c = 0; c <= cols; c++) {
          var edgeX = c === 0 || c === cols, edgeY = r === 0 || r === rows;
          pts[r][c] = [c / cols * 100 + (edgeX ? 0 : rand(-4, 4)), r / rows * 100 + (edgeY ? 0 : rand(-4, 4))];
        }
      }
      var tri = function (a, b, d) {
        var p = document.createElementNS(ns, 'polygon');
        p.setAttribute('points', [a, b, d].map(function (q) { return q[0].toFixed(2) + ',' + q[1].toFixed(2); }).join(' '));
        var light = Math.random() < 0.5;
        p.setAttribute('fill', light ? '#fff' : '#000');
        p.setAttribute('fill-opacity', (light ? rand(0.05, 0.22) : rand(0.03, 0.12)).toFixed(3));
        creases.appendChild(p);
      };
      for (var r2 = 0; r2 < rows; r2++) {
        for (var c2 = 0; c2 < cols; c2++) {
          var a = pts[r2][c2], b = pts[r2][c2 + 1], d = pts[r2 + 1][c2], e = pts[r2 + 1][c2 + 1];
          if (Math.random() < 0.5) { tri(a, b, e); tri(a, e, d); } else { tri(a, b, d); tri(b, e, d); }
        }
      }
    })();

    // build sticker buttons
    var els = STICKERS.map(function (s) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sticker';
      b.setAttribute('data-caption', s[1]);
      b.setAttribute('aria-label', s[4] + '. ' + s[1]);
      var img = document.createElement('img');
      img.src = 'assets/stickers/' + s[0] + '.png'; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      b.appendChild(img);
      wrap.appendChild(b);
      return b;
    });

    function layout() {
      var m = mobileMQ.matches;
      els.forEach(function (b, i) {
        var p = STICKERS[i][m ? 3 : 2];
        b.style.setProperty('--x', p[0] + '%');
        b.style.setProperty('--y', p[1] + '%');
        b.style.setProperty('--w', p[2] + '%');
        b._rot = p[3];
        if (b._placed && hasGSAP) gsap.set(b, { rotation: p[3] });
      });
    }
    layout();
    mobileMQ.addEventListener ? mobileMQ.addEventListener('change', function () { closeTip(); layout(); })
                              : mobileMQ.addListener(function () { closeTip(); layout(); });

    var flown = false;
    function flyIn() {
      if (flown) return;
      flown = true;
      if (!hasGSAP || reduceMotion) {
        els.forEach(function (b) { b.style.opacity = 1; b.style.transform = 'rotate(' + b._rot + 'deg)'; b._placed = true; });
        return;
      }
      var sr = stage.getBoundingClientRect();
      var cx = sr.width / 2, cy = sr.height / 2;
      els.forEach(function (b, i) {
        var bx = b.offsetLeft + b.offsetWidth / 2 - cx, by = b.offsetTop + b.offsetHeight / 2 - cy;
        var ang = Math.atan2(by || rand(-1, 1), bx || rand(-1, 1)) + rand(-0.5, 0.5);
        var dist = rand(520, 900);
        gsap.fromTo(b,
          { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist, rotation: rand(-220, 220), scale: 0.6, opacity: 0 },
          { x: 0, y: 0, rotation: b._rot, scale: 1, opacity: 1, duration: rand(0.95, 1.25), ease: 'expo.out',
            delay: i * 0.045, onComplete: function () { b._placed = true; } });
      });
    }

    // scroll scrubbed unwrap
    var N = 28;
    function rectPoints() {
      var pts = [], per = 4, side = N / per;
      for (var i = 0; i < N; i++) {
        var s = Math.floor(i / side), f = (i % side) / side * 100;
        pts.push(s === 0 ? [f, 0] : s === 1 ? [100, f] : s === 2 ? [100 - f, 100] : [0, 100 - f]);
      }
      return pts;
    }
    function ballPoints() {
      var aspect = stage.offsetWidth / Math.max(1, stage.offsetHeight);
      return rectPoints().map(function (p) {
        var ang = Math.atan2((p[1] - 50) / aspect, p[0] - 50);
        var r = 12 * rand(0.72, 1.28);
        return [50 + Math.cos(ang) * r, 22 + Math.sin(ang) * r * aspect];
      });
    }
    var toPoly = function (pts) { return 'polygon(' + pts.map(function (p) { return p[0].toFixed(2) + '% ' + p[1].toFixed(2) + '%'; }).join(', ') + ')'; };

    if (!hasGSAP || !window.ScrollTrigger || reduceMotion) {
      flyIn();
    } else {
      var tl = gsap.timeline({ paused: true });
      tl.fromTo(paper, { clipPath: toPoly(ballPoints()), rotation: -38, scale: 0.92 },
                       { clipPath: toPoly(rectPoints()), rotation: 0, scale: 1, ease: 'power2.inOut', duration: 1 }, 0)
        .fromTo(creases, { opacity: 1 }, { opacity: 0.32, ease: 'power1.in', duration: 1 }, 0)
        .fromTo('.paper-shade', { opacity: 2 }, { opacity: 1, duration: 1 }, 0);
      var st = ScrollTrigger.create({
        trigger: stage, start: 'top 88%', scrub: 0.6, animation: tl, invalidateOnRefresh: true,
        // 'center center', clamped so tall viewports can always reach the end
        end: function () {
          var r = stage.getBoundingClientRect();
          var centre = r.top + window.scrollY + r.height / 2 - window.innerHeight / 2;
          return Math.min(centre, ScrollTrigger.maxScroll(window) - 4);
        },
        onUpdate: function (self) {
          if (self.progress > 0.985 && !flown) {
            flyIn();
            // keep the sheet flat from here on
            requestAnimationFrame(function () { st.kill(); tl.progress(1); });
          }
        }
      });
      if (st.progress > 0.985) { flyIn(); st.kill(); tl.progress(1); }
    }

    // speech bubble tooltip (one at a time)
    var active = null;
    function closeTip() {
      tip.classList.remove('is-open');
      if (active) active.classList.remove('is-active');
      active = null;
    }
    function openTip(b) {
      if (active === b) return closeTip();
      if (active) active.classList.remove('is-active');
      active = b; b.classList.add('is-active');
      tipText.textContent = b.getAttribute('data-caption');
      tip.classList.remove('is-open');
      var sr = stage.getBoundingClientRect(), br = b.getBoundingClientRect();
      var below = br.top - sr.top < 64;
      tip.classList.toggle('below', below);
      var tw = tip.offsetWidth;
      var x = br.left - sr.left + br.width / 2;
      x = Math.max(tw / 2 + 4, Math.min(sr.width - tw / 2 - 4, x));
      var y = below ? br.bottom - sr.top + 12 : br.top - sr.top - 12;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
      void tip.offsetWidth; // restart transition
      tip.classList.add('is-open');
    }
    els.forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); openTip(b); });
    });
    document.addEventListener('click', function (e) { if (active && !e.target.closest('.sticker')) closeTip(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeTip(); });
    window.addEventListener('resize', closeTip);
  }

  /* ------------------------------------------------------------------------
     8. Case study scroll spy
     ------------------------------------------------------------------------ */
  function initScrollSpy() {
    var links = $$('.toc a');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var list = $('.toc ol');
    var setActive = function (id) {
      links.forEach(function (a) { a.classList.toggle('is-active', a === map[id]); a.removeAttribute('aria-current'); });
      var a = map[id];
      if (!a) return;
      a.setAttribute('aria-current', 'true');
      if (list && list.scrollWidth > list.clientWidth) {
        list.scrollTo({ left: a.offsetLeft - list.offsetLeft - 20, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
    $$('.cs-section').forEach(function (s) { io.observe(s); });
    setActive($$('.cs-section')[0] && $$('.cs-section')[0].id);
  }

  /* ------------------------------------------------------------------------
     9. Copy email
     ------------------------------------------------------------------------ */
  $$('.copy-email').forEach(function (btn) {
    var label = $('.ce-label', btn), t;
    btn.addEventListener('click', function () {
      var email = btn.getAttribute('data-email');
      var done = function () {
        label.textContent = 'Copied ✓'; btn.classList.add('is-copied');
        clearTimeout(t);
        t = setTimeout(function () { label.textContent = 'Email'; btn.classList.remove('is-copied'); }, 1800);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(email).then(done, fallback);
      else fallback();
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = email; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta); done();
      }
    });
  });

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function boot() {
    if (hasGSAP && !reduceMotion) root.classList.add('js-reveal');
    buildSkyline();
    initTypewriter();
    initSky();
    initStrands();
    initReveals();
    initOutside();
    initScrollSpy();

    var rt;
    var lastW = window.innerWidth;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        buildSkyline();
        if (Math.abs(window.innerWidth - lastW) > 40) { initSky(); lastW = window.innerWidth; }
      }, 200);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
