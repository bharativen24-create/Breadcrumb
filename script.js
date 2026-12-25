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
  var themeBtns = $$('.theme-toggle');
  var themeFab = $('#themeFab');
  var metaTheme = $('meta[name="theme-color"]');

  function currentTheme() { return root.getAttribute('data-theme') === 'night' ? 'night' : 'day'; }

  function applyTheme(theme, animate) {
    root.setAttribute('data-theme', theme);
    try { localStorage.setItem('bv-theme', theme); } catch (e) {}
    var night = theme === 'night';
    themeBtns.forEach(function (b) {
      b.setAttribute('aria-checked', night ? 'true' : 'false');
      b.setAttribute('aria-label', night ? 'Switch to day mode' : 'Switch to night mode');
    });
    if (metaTheme) metaTheme.setAttribute('content', night ? '#06060F' : '#CFE3F7');
    syncPageLinks(theme);
  }

  // Links to the site's own pages carry the mode, so the next page opens in
  // it even where storage is not shared between pages.
  function syncPageLinks(theme) {
    $$('a[href]').forEach(function (a) {
      var base = a.getAttribute('data-page-href');
      if (base == null) {
        base = a.getAttribute('href');
        if (!/^[^:?#\/][^:?#]*\.html(#.*)?$/.test(base)) return;   // relative .html links only
        a.setAttribute('data-page-href', base);
      }
      a.setAttribute('href', base.replace(/\.html(#.*)?$/, function (_, hash) { return '.html?theme=' + theme + (hash || ''); }));
    });
  }

  function storedTheme() {
    try { var t = localStorage.getItem('bv-theme'); return t === 'night' || t === 'day' ? t : null; } catch (e) { return null; }
  }
  function toggleTheme() { applyTheme(currentTheme() === 'night' ? 'day' : 'night', true); }

  applyTheme(currentTheme(), false);
  themeBtns.forEach(function (b) { b.addEventListener('click', toggleTheme); });
  // Back and forward can restore a page from memory in its old mode: catch up
  window.addEventListener('pageshow', function (e) {
    var t = storedTheme();
    if (e.persisted && t && t !== currentTheme()) applyTheme(t, false);
  });
  $$('[data-lamp]').forEach(function (b) { b.addEventListener('click', toggleTheme); });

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
      if (themeFab) {
        var showFab = header.classList.contains('is-hidden');
        themeFab.classList.toggle('is-visible', showFab);
        themeFab.tabIndex = showFab ? 0 : -1;
      }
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
     3. Sound: one shared AudioContext for the ambient loop and UI ticks
     ------------------------------------------------------------------------ */
  var AC = window.AudioContext || window.webkitAudioContext;
  var actx = null;
  function getCtx() {
    if (!AC) return null;
    if (!actx) actx = new AC();
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  var mtof = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

  // 3a. Warm ambient synth loop, toggled by the soundwave button
  var Ambient = (function () {
    var ctx, master, bus, timer, playing = false, bar = 0, nextTime = 0;
    var BAR = 8; // seconds per chord, slow and spacious
    // Fmaj9, Dm9, Bbmaj7, Cadd9 (midi), all inside F major
    var CHORDS = [[53, 57, 60, 64, 67], [50, 53, 57, 60, 64], [46, 50, 53, 57, 62], [48, 52, 55, 62, 64]];
    var ROOTS = [41, 38, 34, 36];

    function build() {
      ctx = getCtx();
      master = ctx.createGain(); master.gain.value = 0;
      var warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 1500; warm.Q.value = 0.3;
      // gentle feedback delay for space
      var delay = ctx.createDelay(2); delay.delayTime.value = 0.62;
      var fb = ctx.createGain(); fb.gain.value = 0.32;
      var wet = ctx.createGain(); wet.gain.value = 0.3;
      bus = ctx.createGain();
      bus.connect(warm);
      warm.connect(master);
      warm.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
      master.connect(ctx.destination);
    }

    function pad(notes, t, dur) {
      notes.forEach(function (n, i) {
        [-6, 6].forEach(function (det) {
          var o = ctx.createOscillator(); o.type = i === 0 ? 'sine' : 'triangle';
          o.frequency.value = mtof(n); o.detune.value = det;
          var g = ctx.createGain();
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(0.016, t + 2.4);
          g.gain.setValueAtTime(0.016, t + dur - 1.5);
          g.gain.linearRampToValueAtTime(0, t + dur + 2);
          o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 2.1);
        });
      });
    }
    function bass(n, t, dur) {
      var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(n);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 1.2);
      g.gain.setValueAtTime(0.06, t + dur - 1); g.gain.linearRampToValueAtTime(0, t + dur + 0.6);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.7);
    }
    function bell(n, t) {
      var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(n);
      var o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = mtof(n) * 3.0;
      var g = ctx.createGain(), g2 = ctx.createGain(); g2.gain.value = 0.12;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 3.2);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bus);
      o.start(t); o2.start(t); o.stop(t + 3.3); o2.stop(t + 3.3);
    }

    function schedule() {
      while (nextTime < ctx.currentTime + 0.5) {
        var i = bar % 4, ch = CHORDS[i];
        pad(ch, nextTime, BAR);
        bass(ROOTS[i], nextTime, BAR);
        // a few soft bell notes drifting over the chord
        var count = 2 + Math.floor(Math.random() * 3);
        for (var k = 0; k < count; k++) {
          bell(ch[1 + Math.floor(Math.random() * (ch.length - 1))] + 12, nextTime + 0.6 + Math.random() * (BAR - 1.5));
        }
        nextTime += BAR; bar++;
      }
    }

    return {
      toggle: function () {
        if (!AC) return false;
        if (!ctx) build(); else getCtx();
        if (!playing) {
          nextTime = ctx.currentTime + 0.1;
          schedule();
          timer = setInterval(schedule, 200);
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.setTargetAtTime(0.42, ctx.currentTime, 1.2);
          playing = true;
        } else {
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
          clearInterval(timer);
          playing = false;
        }
        return playing;
      }
    };
  })();

  var audioBtn = $('#audioToggle');
  if (audioBtn) {
    audioBtn.addEventListener('click', function () {
      var on = Ambient.toggle();
      audioBtn.classList.toggle('is-playing', on);
      audioBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      audioBtn.setAttribute('aria-label', on ? 'Pause ambient music' : 'Play ambient music');
    });
  }

  // 3b. Tactile UI micro sounds, always on (independent of the music toggle).
  //     Quiet (gain ~0.05), low passed at 750Hz, pitched inside F major.
  var Sfx = (function () {
    var out = null;
    function bus() {
      var ctx = getCtx();
      if (!ctx) return null;
      if (!out) {
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 750; lp.Q.value = 0.5;
        out = ctx.createGain(); out.gain.value = 0.05;
        out.connect(lp); lp.connect(ctx.destination);
      }
      return ctx;
    }
    function blip(freq, vol, dur, type) {
      var ctx = bus(); if (!ctx) return;
      var t = ctx.currentTime;
      var o = ctx.createOscillator(); o.type = type || 'sine';
      o.frequency.setValueAtTime(freq * 1.5, t);
      o.frequency.exponentialRampToValueAtTime(freq, t + 0.025);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
    }
    return {
      click: function () { blip(mtof(65), 1, 0.11, 'triangle'); blip(mtof(53), 0.6, 0.14); },   // F4 + F3
      soft: function () { blip(mtof(72), 0.8, 0.09, 'triangle'); },                               // C5
      toggle: function (on) { blip(mtof(on ? 69 : 65), 1, 0.13, 'triangle'); blip(mtof(on ? 57 : 53), 0.6, 0.16); }
    };
  })();

  var SFX_CLICK = '[data-sfx], .tile, .theme-toggle, .copy-email, [data-lamp], .project-link, .site-nav a, .footer-links a, #audioToggle';
  document.addEventListener('pointerdown', function (e) {
    var t = e.target instanceof Element ? e.target.closest(SFX_CLICK) : null;
    if (!t) { getCtx(); return; }
    if (t.matches('.theme-toggle, [data-lamp]')) Sfx.toggle(currentTheme() !== 'night');
    else if (t.matches('.copy-email')) Sfx.soft();
    else Sfx.click();
  }, { passive: true });

  /* ------------------------------------------------------------------------
     4. Four state circle cursor (desktop only)
     ------------------------------------------------------------------------ */
  var cursor = $('#cursor');
  if (cursor && finePointer && hasGSAP) {
    root.classList.add('has-cursor');
    var xTo = gsap.quickTo(cursor, 'x', { duration: 0.08, ease: 'power3' });
    var yTo = gsap.quickTo(cursor, 'y', { duration: 0.08, ease: 'power3' });
    var state = '';
    var CLICKABLE = 'a, button, [role="switch"], label, input, select, textarea, summary, .tile';
    var TEXT = 'p, h1, h2, h3, h4, li, dd, dt, blockquote, figcaption, small, strong';
    // project cursor caption: "View project" unless the element names its own
    var labelEl = $('.cursor-label', cursor), labelText = labelEl ? labelEl.textContent : '';
    var setLabel = function (el, x) {
      if (!labelEl) return;
      var txt = el.getAttribute('data-cursor-label') || 'View project';
      if (txt !== labelText) { labelEl.textContent = txt; labelText = txt; }
      cursor.classList.toggle('is-caption', el.hasAttribute('data-cursor-label'));
      cursor.classList.toggle('is-flip', x + 12 + labelEl.offsetWidth > window.innerWidth - 16);
    };
    var setState = function (s) {
      if (s === state) return;
      cursor.classList.remove('is-text', 'is-link', 'is-project', 'is-nav');
      if (s) cursor.classList.add('is-' + s);
      state = s;
    };

    // Contrast aware colour: read what sits under the pointer (an image pixel,
    // or the nearest solid background) and pick a purple shade that stays
    // readable on it: deeper on light surfaces, lighter on dark ones.
    var PURPLES = ['#2E1A80', '#4A2DB8', '#7B5CF0', '#A38BFF', '#CDBFFF'];
    var hexLum = function (h) {
      var n = parseInt(h.slice(1), 16);
      return relLum((n >> 16) & 255, (n >> 8) & 255, n & 255);
    };
    function relLum(r, g, b) {
      var f = function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }
    var contrast = function (a, b) { return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
    var PURPLE_LUM = PURPLES.map(hexLum);

    var imgCache = new WeakMap();
    function imageData(img) {
      if (imgCache.has(img)) return imgCache.get(img);
      if (!img.complete || !img.naturalWidth) return null;
      var data = null;
      try {
        var k = Math.min(1, 96 / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k));
        c.height = Math.max(1, Math.round(img.naturalHeight * k));
        var g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0, c.width, c.height);
        data = { w: c.width, h: c.height, px: g.getImageData(0, 0, c.width, c.height).data };
      } catch (err) { data = false; } // cross origin or file:// preview: fall back to backgrounds
      imgCache.set(img, data);
      return data;
    }
    function lumFromImage(img, x, y) {
      var d = imageData(img);
      if (!d) return null;
      var r = img.getBoundingClientRect();
      // object-fit: cover mapping (also right for images shown at their own ratio)
      var s = Math.max(r.width / d.w, r.height / d.h);
      var px = Math.floor((x - r.left - (r.width - d.w * s) / 2) / s);
      var py = Math.floor((y - r.top - (r.height - d.h * s) / 2) / s);
      if (px < 0 || py < 0 || px >= d.w || py >= d.h) return null;
      var lum = 0, a = 0, n = 0;
      for (var oy = -1; oy <= 1; oy++) {          // small 3 x 3 average around the point
        for (var ox = -1; ox <= 1; ox++) {
          var qx = Math.min(d.w - 1, Math.max(0, px + ox)), qy = Math.min(d.h - 1, Math.max(0, py + oy));
          var i = (qy * d.w + qx) * 4;
          lum += relLum(d.px[i], d.px[i + 1], d.px[i + 2]); a += d.px[i + 3]; n++;
        }
      }
      return a / n > 128 ? lum / n : null;
    }
    function lumFromBackground(el) {
      for (; el && el.nodeType === 1; el = el.parentElement) {
        var m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
        if (m && (m.length < 4 || +m[3] > 0.5)) return relLum(+m[0], +m[1], +m[2]);
      }
      return currentTheme() === 'night' ? 0.004 : 0.95;
    }
    var lastInk = '';
    function updateInk(t, x, y) {
      var lum = null;
      var box = t.closest('.tile, .thumb, .cs-cover, figure');
      var img = box ? $('img', box) : (t.tagName === 'IMG' ? t : null);
      if (img) lum = lumFromImage(img, x, y);
      if (lum == null) lum = lumFromBackground(t);
      // stay as close to the theme's own purple as possible
      var home = currentTheme() === 'night' ? 3 : 2;
      var order = [home, home + 1, home - 1, home + 2, home - 2, home - 3, home + 3].filter(function (i) { return i >= 0 && i < PURPLES.length; });
      var pick = order[0], best = 0;
      for (var k = 0; k < order.length; k++) {
        var c = contrast(lum, PURPLE_LUM[order[k]]);
        if (c >= 3) { pick = order[k]; break; }
        if (c > best) { best = c; pick = order[k]; }
      }
      var ink = pick === home ? '' : PURPLES[pick];
      if (ink !== lastInk) {
        lastInk = ink;
        if (ink) cursor.style.setProperty('--cursor-ink', ink);
        else cursor.style.removeProperty('--cursor-ink');
      }
    }
    var inkPending = false, inkArgs = null;
    function scheduleInk(t, x, y) {
      inkArgs = [t, x, y];
      if (inkPending) return;
      inkPending = true;
      setTimeout(function () { inkPending = false; updateInk.apply(null, inkArgs); }, 60);
    }

    var first = true;
    window.addEventListener('pointermove', function (e) {
      if (first) { gsap.set(cursor, { x: e.clientX, y: e.clientY }); first = false; }
      xTo(e.clientX); yTo(e.clientY);
      cursor.classList.remove('is-hidden');
      var t = e.target;
      if (!(t instanceof Element)) return setState('');
      scheduleInk(t, e.clientX, e.clientY);
      var proj = t.closest('[data-cursor="project"]');
      if (proj) { setLabel(proj, e.clientX); setState('project'); }
      else if (t.closest('.toc a')) setState('nav');
      else if (t.closest(CLICKABLE)) setState('link');
      else if (t.closest(TEXT)) setState('text');
      else setState('');
    }, { passive: true });
    var lastP = null;
    window.addEventListener('pointermove', function (e) { lastP = [e.clientX, e.clientY]; }, { passive: true });
    window.addEventListener('scroll', function () {
      if (!lastP) return;
      var t = document.elementFromPoint(lastP[0], lastP[1]);
      if (!t) return;
      var proj = t.closest('[data-cursor="project"]');
      if (proj) { setLabel(proj, lastP[0]); setState('project'); }
      else if (t.closest('.toc a')) setState('nav');
      else if (t.closest(CLICKABLE)) setState('link');
      else if (t.closest(TEXT)) setState('text');
      else setState('');
    }, { passive: true });
    window.addEventListener('pointerdown', function () { cursor.classList.add('is-down'); }, { passive: true });
    window.addEventListener('pointerup', function (e) {
      cursor.classList.remove('is-down');
      if (e.target instanceof Element) setTimeout(function () { updateInk(e.target, e.clientX, e.clientY); }, 500);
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

  // motion thumbnails hold on their first frame for people who prefer less motion
  if (reduceMotion) $$('.thumb video').forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); });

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
     6. Hero: typewriter, drifting sky, birds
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

  // The cloud strip holds the banner's clouds twice side by side, sized to
  // the same cover crop as the static base, and slides one banner width.
  var BANNER_RATIO = 1681 / 936;
  var CLOUD_TILE = 1361 / 1681;   // the cloud images are seamless tiles, narrower than the banner
  var cloudTweens = [];
  function initClouds() {
    var sky = $('.sky');
    if (!sky) return;
    var bw = sky.clientWidth, bh = sky.clientHeight;
    var wr = Math.max(bw, bh * BANNER_RATIO), hr = wr / BANNER_RATIO;
    var ox = (bw - wr) / 2, oy = bh - hr;
    var prev = cloudTweens.map(function (t) { return t.progress(); });
    cloudTweens.forEach(function (t) { t.kill(); });
    cloudTweens = [];
    var tw = wr * CLOUD_TILE;
    $$('.cloud-strip').forEach(function (strip, i) {
      // tiles start at the banner's left edge, so at x = 0 or x = tw the
      // clouds sit where the painting has them
      strip.style.left = (ox - tw) + 'px';
      strip.style.top = oy + 'px';
      strip.style.width = (Math.ceil(bw / tw) + 2) * tw + 'px';
      strip.style.height = hr + 'px';
      strip.style.backgroundSize = tw + 'px ' + hr + 'px';
      if (!hasGSAP || reduceMotion) { strip.style.transform = 'translateX(' + tw + 'px)'; return; }
      var secs = parseFloat(strip.getAttribute('data-speed')) || 200;
      var t = gsap.fromTo(strip, { x: 0 }, { x: tw, duration: secs * CLOUD_TILE, ease: 'none', repeat: -1 });
      t.progress(prev[i] != null ? prev[i] : 0);
      cloudTweens.push(t);
    });
  }

  var BIRD_UP = 'M1 2Q6.5 2.5 12 9Q17.5 2.5 23 2';
  var BIRD_GLIDE = 'M1 7Q6.5 4 12 9Q17.5 4 23 7';
  var BIRD_DOWN = 'M2.5 12.5Q7 6.5 12 9Q17 6.5 21.5 12.5';
  var skyTweens = [];
  function initSky() {
    if (!hasGSAP || !$('.stage') || reduceMotion) return;
    skyTweens.forEach(function (t) { t.kill(); });
    skyTweens = [];
    var W = window.innerWidth;
    var birds = $$('.bird');

    // a slow, unhurried crossing: about 22 seconds, with a gentle rise and fall
    var tl = gsap.timeline({ repeat: -1, repeatDelay: 3, delay: 1.2 });
    birds.forEach(function (b, i) {
      var y0 = (i ? 21 : 15) + rand(-2, 2);
      tl.fromTo(b, { x: -40, y: 0, top: y0 + '%', opacity: 0 },
        { x: W + 40, duration: 22 + i * 1.5, ease: 'none',
          keyframes: { opacity: [0, 0.9, 0.9, 0.9, 0.9, 0] } }, i * 0.9);
      tl.to(b, { y: -26 - i * 8, duration: 5.5, ease: 'sine.inOut', yoyo: true, repeat: 3 }, i * 0.9);
    });
    skyTweens.push(tl);

    // wings: a few beats, then a short glide, like real small birds
    birds.forEach(function (b, i) {
      var path = $('path', b);
      var wing = gsap.timeline({ repeat: -1, delay: i * 0.17 });
      var beats = 4 + i;
      for (var k = 0; k < beats; k++) {
        wing.to(path, { attr: { d: BIRD_UP }, duration: 0.17, ease: 'sine.out' })
            .to(path, { attr: { d: BIRD_DOWN }, duration: 0.2, ease: 'sine.in' });
      }
      wing.to(path, { attr: { d: BIRD_GLIDE }, duration: 0.25, ease: 'sine.out' })
          .to(path, { attr: { d: BIRD_GLIDE }, duration: 1.1 + i * 0.3 });
      skyTweens.push(wing);
    });
  }

  /* ------------------------------------------------------------------------
     7. life lately: mosaic that assembles on scroll, tooltip pills
     ------------------------------------------------------------------------ */
  // [image number, x, y, w, h] in the 1096 x 932 Figma frame, caption, alt
  var COLLAGE = [
    [1873, 88.73, 22, 218.215, 218.215, 'latest obsession.', 'Fred again..'],
    [1925, 332.73, 75.56, 109, 109, 'brat state of mind', 'Brat album cover'],
    [1875, 502.1, 72.92, 166.976, 166.976, 'me. config. when?', 'Figma'],
    [1887, 824.37, 55, 243, 195, 'internet bestie', 'Emma Chamberlain'],
    [1877, 358.61, 195.56, 114.875, 119.015, 'streaming 24 × 7', 'Spotify'],
    [1926, 161.37, 255, 171, 173, 'transcendent compositions', 'Ben Böhmer'],
    [1876, 510.88, 255.22, 117.531, 118.713, 'partly claudy today', 'Claude'],
    [1916, 639.71, 282, 218, 146, 'comfort show', 'Gilmore Girls'],
    [1928, 923.71, 268, 144, 144, 'the baddie who pulled a badass move', 'Erin Brockovich'],
    [1930, 36.71, 284, 98, 110, 'comeback expert', 'TARS'],
    [1888, 380.37, 385, 190, 131.915, 'what the hell is decaf?', 'Coffee'],
    [1912, 864.71, 424, 109.609, 109.609, 'best host. period.', 'Jimmy Fallon'],
    [1880, 28.37, 437, 152, 226, 'that was pretty smart', 'Event Horizon Telescope black hole image'],
    [1883, 218.37, 487, 125, 49, 'is the new Inter', 'Geist typeface'],
    [1889, 582.37, 487, 203, 203, 'ceiling lights? not at my place.', 'Study lamp'],
    [1879, 812.37, 538, 191.038, 152.798, 'greatest show ever made', 'Shiv Roy'],
    [1911, 233.37, 574, 183.165, 28.391, 'gatekeeping colors', 'Pantone swatches'],
    [1886, 437.37, 574, 112, 109, 'gotta run more on court', 'Badminton'],
    [1927, 203.37, 663, 140, 181, 'buy me one, please?', 'Breville coffee machine'],
    [1882, 21.37, 689, 176, 176, "it's actually cerulean. best movie.", 'The Devil Wears Prada'],
    [1885, 722.37, 708, 157, 157, 'muscle memory actually is a thing', 'Gym'],
    [1884, 520.37, 744, 163, 107, 'loml', 'Pain au chocolat'],
    [1874, 370.37, 745, 123, 142, 'make it snow parmigiano', 'Parmesan'],
    [1910, 909.37, 783, 135.766, 135.766, 'progressive rock <3', 'Porcupine Tree']
  ];
  var FW = 1096, FH = 932;
  var pct = function (v, of) { return (v / of * 100).toFixed(4) + '%'; };

  function initCollage() {
    var stage = $('#collage');
    if (!stage) return;
    var tip = $('#collageTip'), tipText = $('.tip-text', tip);

    var tiles = COLLAGE.map(function (d) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tile';
      b.setAttribute('data-caption', d[5]);
      b.setAttribute('aria-label', d[6] + ': ' + d[5]);
      b.style.setProperty('--x', pct(d[1], FW));
      b.style.setProperty('--y', pct(d[2], FH));
      b.style.setProperty('--w', pct(d[3], FW));
      b.style.setProperty('--h', pct(d[4], FH));
      var inner = document.createElement('span'); inner.className = 'tile-inner';
      var img = document.createElement('img');
      img.src = 'assets/Images%20for%20life%20lately%20section/image%20' + d[0] + '.png';
      img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      inner.appendChild(img); b.appendChild(inner);
      stage.appendChild(b);
      return { el: b, cx: d[1] + d[3] / 2, cy: d[2] + d[4] / 2 };
    });

    // tiles start dispersed outward from the centre and glide into the grid
    if (hasGSAP && window.ScrollTrigger && !reduceMotion) {
      var tl = gsap.timeline({ defaults: { ease: 'none' } });
      tiles.forEach(function (t, i) {
        var dx = (t.cx - FW / 2) / FW, dy = (t.cy - FH / 2) / FH;
        tl.fromTo(t.el,
          { xPercent: dx * 260 + rand(-30, 30), yPercent: dy * 220 + rand(-30, 30), rotation: rand(-14, 14), scale: 0.86, opacity: 0.25 },
          { xPercent: 0, yPercent: 0, rotation: 0, scale: 1, opacity: 1, duration: 1, ease: 'power2.out' },
          (i % 6) * 0.05);
      });
      ScrollTrigger.create({
        trigger: stage,
        animation: tl,
        start: 'top 95%',
        end: function () {
          var r = stage.getBoundingClientRect();
          var settle = r.top + window.scrollY + r.height * 0.55 - window.innerHeight * 0.55;
          return Math.min(settle, ScrollTrigger.maxScroll(window) - 4);
        },
        scrub: 0.6,
        invalidateOnRefresh: true
      });
    }

    // floating tooltip pill, one at a time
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
      void tip.offsetWidth; // restart the transition
      tip.classList.add('is-open');
    }
    tiles.forEach(function (t) {
      t.el.addEventListener('click', function (e) { e.stopPropagation(); openTip(t.el); });
    });
    document.addEventListener('click', function (e) { if (active && !e.target.closest('.tile')) closeTip(); });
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
    // The current section is the last one whose top has passed a line 35% down
    // the viewport (the last section once the page bottom is reached). It is
    // recomputed on every scroll frame, so a short section or a fast scroll can
    // never be skipped; the IntersectionObserver also re-checks when sections
    // move in or out of view (images loading, resizes).
    var sections = $$('.cs-section').filter(function (s) { return map[s.id]; });
    var current = null, queued = false;
    var update = function () {
      queued = false;
      if (!sections.length) return;
      var line = window.innerHeight * 0.35, pick = sections[0];
      sections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) pick = s; });
      var doc = document.documentElement;
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 2) pick = sections[sections.length - 1];
      if (pick.id !== current) { current = pick.id; setActive(current); }
    };
    var queue = function () { if (!queued) { queued = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    var io = new IntersectionObserver(queue, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    sections.forEach(function (s) { io.observe(s); });
    update();
  }

  /* ------------------------------------------------------------------------
     9. Copy email
     ------------------------------------------------------------------------ */
  // One delegated listener, so buttons inside text that the reveal animation
  // re-wraps (the About page email) keep working.
  var copyTimers = new WeakMap();
  document.addEventListener('click', function (e) {
    var btn = e.target instanceof Element && e.target.closest('.copy-email');
    if (!btn) return;
    var label = $('.ce-label', btn);
    if (!btn.hasAttribute('data-label')) btn.setAttribute('data-label', label.textContent);   // "Email" in the footer, the address on the About page
    var email = btn.getAttribute('data-email');
    var done = function () {
      label.textContent = 'Copied ✓'; btn.classList.add('is-copied');
      clearTimeout(copyTimers.get(btn));
      copyTimers.set(btn, setTimeout(function () { label.textContent = btn.getAttribute('data-label'); btn.classList.remove('is-copied'); }, 1800));
    };
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = email; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (err) {}
      document.body.removeChild(ta); done();
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(email).then(done, fallback);
    else fallback();
  });

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function boot() {
    if (hasGSAP && !reduceMotion) root.classList.add('js-reveal');
    initTypewriter();
    initClouds();
    initSky();
    initReveals();
    initCollage();
    initScrollSpy();

    var rt;
    var lastW = window.innerWidth;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        initClouds();
        if (Math.abs(window.innerWidth - lastW) > 40) { initSky(); lastW = window.innerWidth; }
      }, 200);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
