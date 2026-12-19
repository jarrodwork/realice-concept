/* Real Ice concept: motion and the funder-brief form. Plain JS, no build step. */
(function () {
  'use strict';
  var root = document.querySelector('.pg');
  if (!root) return;

  /* ---------- Funder brief form ---------- */
  var CTA = { brief: 'Send me the brief', call: 'Ask for a call', both: 'Send the brief and set a call' };
  var THANKS = {
    brief: 'The brief goes to the email you gave. [Reply time, from Real Ice]',
    call: 'Simon will reply with times that suit. [Reply time, from Real Ice]',
    both: 'The brief goes to your email, and Simon will reply with times for a call. [Reply time, from Real Ice]'
  };
  var WANT_BY_LABEL = { 'The funder brief': 'brief', 'A call': 'call', 'Both': 'both' };
  var ON = { border: '1px solid #E59A4A', background: '#E59A4A', color: '#10222A' };
  var OFF = { border: '1px solid #4A5D62', background: 'transparent', color: '#E8EEEE' };

  function paint(btn, on) {
    var s = on ? ON : OFF;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.style.border = s.border; btn.style.background = s.background; btn.style.color = s.color;
  }

  Array.prototype.forEach.call(document.querySelectorAll('form'), function (form) {
    var groups = form.querySelectorAll('fieldset');
    if (!groups.length) return;
    var open = form.firstElementChild;
    var submit = form.querySelector('button[type=submit]');
    var status = form.querySelector('[role=status]');
    var want = 'brief';

    function setWant(w) {
      want = w;
      if (submit) submit.textContent = CTA[w];
      var wantGroup = groups[groups.length - 1];
      Array.prototype.forEach.call(wantGroup.querySelectorAll('button'), function (b) {
        paint(b, WANT_BY_LABEL[b.textContent.trim()] === w);
      });
    }

    Array.prototype.forEach.call(groups, function (fs) {
      fs.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b || !fs.contains(b)) return;
        Array.prototype.forEach.call(fs.querySelectorAll('button'), function (x) { paint(x, x === b); });
        var w = WANT_BY_LABEL[b.textContent.trim()];
        if (w && fs === groups[groups.length - 1]) setWant(w);
      });
    });

    // Concept only: nothing is sent anywhere. The confirmation shows what a funder would see.
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      if (status) {
        status.querySelector('.thanks').textContent = THANKS[want];
        open.style.display = 'none';
        status.hidden = false;
        status.focus({ preventScroll: true });
        status.scrollIntoView({ block: 'center' });
      }
    });

    // "Book a call" buttons elsewhere on the page preselect a call.
    Array.prototype.forEach.call(document.querySelectorAll('a[href="#brief"]'), function (a) {
      if (/call/i.test(a.textContent)) a.addEventListener('click', function () {
        if (status) { status.hidden = true; open.style.display = 'flex'; }
        setWant('call');
      });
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
