/* Real Ice concept: motion and the funder-brief form. Plain JS, no build step. */
(function () {
  'use strict';
  var root = document.querySelector('.pg');
  if (!root) return;

  /* ---------- Forms: funder brief, press request, newsletter ---------- */
  var NOTE = ' This is a concept, so nothing was sent.';
  var CHIP_ON = { border: '1px solid #E59A4A', background: '#E59A4A', color: '#10222A' };
  var CHIP_OFF = { border: '1px solid #4A5D62', background: 'transparent', color: '#E8EEEE' };
  var CARD_ON = { border: '1px solid #10222A', background: '#10222A', color: '#FFFFFF' };
  var CARD_OFF = { border: '1px solid #10222A', background: '#F4F7F7', color: '#10222A' };
  // Each option: label on the button, submit text, confirmation text.
  var FORMS = {
    brief: { on: CHIP_ON, off: CHIP_OFF, pick: 0, options: [
      ['The funder brief', 'Send me the brief', 'On the live site, the brief goes to the email you gave.'],
      ['A call', 'Ask for a call', 'On the live site, Simon replies with times for a call.'],
      ['Both', 'Send the brief and set a call', 'On the live site, the brief goes to your email and Simon replies with times for a call.']] },
    press: { on: CHIP_ON, off: CHIP_OFF, pick: 0, options: [
      ['An interview', 'Ask for an interview', 'On the live site, this reaches the right person at Real Ice.'],
      ['Photos or film', 'Ask for photos or film', 'On the live site, this reaches the right person at Real Ice.'],
      ['A fact check', 'Ask for a fact check', 'On the live site, this reaches the right person at Real Ice.'],
      ['The data', 'Ask for the data', 'On the live site, this reaches the right person at Real Ice.']] },
    follow: { on: CARD_ON, off: CARD_OFF, pick: 0, options: [
      ['Weekly recap', 'Get the weekly recap', 'On the live site, your first recap arrives when the team reaches the ice.'],
      ['Podcast feed', 'Get the podcast feed', 'On the live site, a link to the feed goes to the email you gave.'],
      ['Season report', 'Get the season report', 'On the live site, the report arrives once a year, when results are ready.']] }
  };

  function paint(btn, on, cfg) {
    var s = on ? cfg.on : cfg.off;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.style.border = s.border; btn.style.background = s.background; btn.style.color = s.color;
  }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  each(document.querySelectorAll('form[data-form]'), function (form) {
    var kind = form.getAttribute('data-form'), cfg = FORMS[kind];
    var groups = form.querySelectorAll('fieldset');
    if (!cfg || !groups.length) return;
    var open = form.firstElementChild, main = groups[groups.length - 1];
    var submit = form.querySelector('button[type=submit]');
    var status = form.querySelector('[role=status]');
    var pick = cfg.pick;

    function indexOf(btn) {
      var t = btn.textContent.trim();
      for (var i = 0; i < cfg.options.length; i++) if (t.indexOf(cfg.options[i][0]) === 0) return i;
      return -1;
    }
    function choose(i) {
      pick = i;
      if (submit) submit.textContent = cfg.options[i][1];
      each(main.querySelectorAll('button'), function (b) { paint(b, indexOf(b) === i, cfg); });
      if (kind === 'follow' && status) status.hidden = true;
    }
    each(groups, function (fs) {
      fs.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b || !fs.contains(b)) return;
        if (fs === main) { var i = indexOf(b); if (i >= 0) choose(i); }
        else each(fs.querySelectorAll('button'), function (x) { paint(x, x === b, cfg); });
      });
    });

    // Concept only: nothing is sent anywhere, and the page says so.
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity() || !status) return;
      var text = cfg.options[pick][2] + NOTE;
      if (kind === 'follow') { status.textContent = text; status.hidden = false; status.focus({ preventScroll: true }); return; }
      status.querySelector('.thanks').textContent = text;
      open.style.display = 'none';
      status.hidden = false;
      status.focus({ preventScroll: true });
      status.scrollIntoView({ block: 'center' });
    });

    // "Book a call" buttons elsewhere on the page preselect a call.
    if (kind === 'brief') each(document.querySelectorAll('a[href="#brief"]'), function (a) {
      if (/call/i.test(a.textContent)) a.addEventListener('click', function () {
        if (status) { status.hidden = true; open.style.display = 'flex'; }
        choose(1);
      });
    });
  });

  /* ---------- Video: plays in place on click; without this script the link opens YouTube ---------- */
  each(document.querySelectorAll('a.vid[data-yt]'), function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      var f = document.createElement('iframe'), box = a.parentElement;
      f.src = 'https://www.youtube-nocookie.com/embed/' + a.getAttribute('data-yt') + '?autoplay=1&rel=0&playsinline=1';
      f.title = a.getAttribute('aria-label').replace('Play video: ', '');
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      a.remove(); box.appendChild(f); f.focus();
    });
  });

  /* ---------- Motion ---------- */
  var g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return;
  g.registerPlugin(ST);
  var T = { fast: 0.35, base: 0.6, reveal: 0.9, sign: 1.6, ease: 'power3.out', sweep: 'expo.inOut', stagger: 0.08 };
  var clean = 'opacity,transform,visibility,clipPath';
  function $(s, el) { return Array.prototype.slice.call((el || root).querySelectorAll(s)); }
  function free(el) { return !(el.style.opacity || el.style.transform || el.style.clipPath); }

  var mm = g.matchMedia();
  mm.add({ motion: '(prefers-reduced-motion: no-preference)', any: '(min-width: 0px)' }, function (ctx) {
    var motion = ctx.conditions.motion, undo = [];

    // Header: hairline once scrolled; hides going down, returns going up or on keyboard focus.
    var head = root.querySelector('.site-head');
    if (head) {
      var show = function () { g.to(head, { yPercent: 0, duration: T.fast, ease: 'power2.out', overwrite: true }); };
      head.addEventListener('focusin', show);
      undo.push(function () { head.removeEventListener('focusin', show); head.classList.remove('is-stuck'); });
      ST.create({ start: 0, end: 'max', onUpdate: function (s) {
        var y = s.scroll();
        head.classList.toggle('is-stuck', y > 40);
        if (!motion) return;
        if (s.direction === 1 && y > 480 && !head.querySelector('details[open]')) g.to(head, { yPercent: -100, duration: T.fast, ease: 'power2.out', overwrite: true });
        else if (s.direction === -1) show();
      } });
    }

    // Reading progress and contents scroll-spy run with reduced motion too.
    var bar = root.querySelector('.rd-prog');
    if (bar) g.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: motion ? 0.3 : true } });
    $('ol a[href^="#"], ul a[href^="#"]').forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      var t = id && root.querySelector('#' + (window.CSS && CSS.escape ? CSS.escape(id) : id));
      if (t && !t.contains(a)) ST.create({ trigger: t, start: 'top 45%', end: 'bottom 45%', toggleClass: { targets: a, className: 'is-here' } });
    });
    if (!motion) return function () { undo.forEach(function (f) { f(); }); };

    // Opening: the page title and what sits with it.
    var h1 = root.querySelector('h1');
    var intro = h1 && (h1.closest('section') || h1.parentElement);
    var skip = function (el) { return !!(el.closest('footer, .site-head, .mnav') || (intro && intro.contains(el))); };
    if (h1 && free(h1) && window.scrollY < 200) {
      var rest = $('.t-stand, .btn, .hero-label', intro).filter(function (e) { return !h1.contains(e) && free(e); }).slice(0, 6);
      var img = intro.querySelector('.ph > img');
      var tl = g.timeline({ defaults: { ease: T.ease } });
      if (img && free(img)) tl.from(img, { scale: 1.06, duration: 1.8, ease: 'power2.out', clearProps: 'transform' }, 0);
      tl.from(h1, { y: 28, opacity: 0, duration: T.reveal, clearProps: clean }, 0.1);
      if (rest.length) tl.from(rest, { y: 16, opacity: 0, duration: T.base, stagger: T.stagger, clearProps: clean }, 0.35);
    }

    var vh = window.innerHeight;
    var shown = function (e) { return e.getBoundingClientRect().top < vh * 0.92; };

    // Charts: bars build from their baseline, drawn lines trace in.
    $('figure svg').forEach(function (svg) {
      if (skip(svg) || shown(svg)) return;
      var vb = svg.viewBox && svg.viewBox.baseVal, wide = vb && vb.width ? vb.width * 0.9 : 1e9;
      var bars = $('rect', svg).filter(function (r) { return !r.closest('defs, pattern, clipPath, mask') && r.getAttribute('fill') !== 'none' && +r.getAttribute('width') < wide && !r.getAttribute('transform'); });
      var lines = $('path, line, polyline', svg).filter(function (l) { return !l.closest('defs, pattern') && l.getAttribute('stroke') && (l.getAttribute('fill') === 'none' || l.tagName !== 'path') && !l.getAttribute('stroke-dasharray') && l.getTotalLength; });
      bars.forEach(function (r) {
        var w = +r.getAttribute('width'), h = +r.getAttribute('height');
        g.set(r, w > h * 2 ? { scaleX: 0, svgOrigin: r.getAttribute('x') + ' ' + (+r.getAttribute('y') + h / 2) } : { scaleY: 0, svgOrigin: (+r.getAttribute('x') + w / 2) + ' ' + (+r.getAttribute('y') + h) });
      });
      lines.forEach(function (l) { var n = l.getTotalLength(); if (n > 0) g.set(l, { strokeDasharray: n, strokeDashoffset: n }); });
      ST.create({ trigger: svg, start: 'top 82%', once: true, onEnter: function () {
        if (bars.length) g.to(bars, { scaleX: 1, scaleY: 1, duration: 1, ease: T.ease, stagger: 0.12, delay: 0.2, clearProps: 'transform' });
        if (lines.length) g.to(lines, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut', stagger: 0.06, delay: 0.3, clearProps: 'strokeDasharray,strokeDashoffset' });
      } });
    });

    // Figures count up to the published number, then show its exact original text.
    $('.t-num, .num').forEach(function (el) {
      var n = el.firstChild;
      if (skip(el) || shown(el) || el.childNodes.length !== 1 || !n || n.nodeType !== 3) return;
      var txt = n.nodeValue, m = txt.match(/^([+~]?)([\d,]+)(\.\d+)?(%|×)?$/);
      if (!m || /^(19|20)\d\d$/.test(m[2])) return;
      var val = parseFloat((m[2] + (m[3] || '')).replace(/,/g, ''));
      if (!(val >= 5)) return;
      var dec = m[3] ? m[3].length - 1 : 0, o = { v: 0 };
      var fmt = function (v) { return m[1] + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (m[4] || ''); };
      n.nodeValue = fmt(0);
      undo.push(function () { n.nodeValue = txt; });
      ST.create({ trigger: el, start: 'top 85%', once: true, onEnter: function () {
        g.to(o, { v: val, duration: 1.4, ease: 'power2.out', onUpdate: function () { n.nodeValue = fmt(dec ? o.v : Math.round(o.v)); }, onComplete: function () { n.nodeValue = txt; } });
      } });
    });

    // Footer signature: the closing line rises, then the wordmark is drawn across the last plate.
    var plate = root.querySelector('footer section[aria-label="Closing plate"]');
    if (plate) {
      var line = plate.querySelector('.plate-line'), cta = plate.querySelector('.btn');
      var marks = $('svg', plate), mark = marks[marks.length - 1], bg = plate.querySelector('.ph > img');
      var parts = [line, cta].filter(function (e) { return e && free(e); }), wipe = mark && free(mark) ? mark : null;
      if (parts.length) g.set(parts, { opacity: 0, y: 24 });
      if (wipe) g.set(wipe, { clipPath: 'inset(0% 100% 0% 0%)' });
      var ftl = g.timeline({ scrollTrigger: { trigger: plate, start: 'top 72%', once: true } });
      if (parts.length) ftl.to(parts, { opacity: 1, y: 0, duration: T.reveal, ease: T.ease, stagger: 0.25, clearProps: clean });
      if (wipe) ftl.to(wipe, { clipPath: 'inset(0% 0% 0% 0%)', duration: T.sign, ease: T.sweep, clearProps: 'clipPath' }, '-=0.35');
      if (bg && free(bg)) g.fromTo(bg, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: plate, start: 'top bottom', end: 'bottom bottom', scrub: true } });
    }
    ST.refresh();
    return function () { undo.forEach(function (f) { f(); }); };
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
  window.addEventListener('load', function () { ST.refresh(); });
})();
