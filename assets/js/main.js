/* CELASA — v2 interactions (lightweight, no libraries) */
(function () {
  'use strict';
  var DICT = window.CELASA_DICT;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var lang = 'EN';

  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  /* ---------- language ---------- */
  function buildLists(t) {
    $$('[data-list]').forEach(function (ul) {
      var key = ul.getAttribute('data-list'), items = t[key] || [];
      ul.innerHTML = key === 'features'
        ? items.map(function (x, i) { return '<li class="feature"><span class="feature__n">0' + (i + 1) + '</span><span class="feature__t">' + x + '</span></li>'; }).join('')
        : items.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    });
  }
  function applyLang(l) {
    lang = DICT[l] ? l : 'EN';
    var t = DICT[lang];
    document.documentElement.lang = lang === 'ES' ? 'es' : 'en';
    $$('[data-i18n]').forEach(function (el) { var k = el.getAttribute('data-i18n'); if (t[k] != null) el.textContent = t[k]; });
    $$('[data-i18n-html]').forEach(function (el) { var k = el.getAttribute('data-i18n-html'); if (t[k] != null) el.innerHTML = t[k]; });
    buildLists(t);
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang)); });
    try { localStorage.setItem('celasa-lang', lang); } catch (e) { /* storage blocked */ }
  }
  function initLang() {
    var saved = null;
    try { saved = localStorage.getItem('celasa-lang'); } catch (e) { /* ignore */ }
    var guess = (navigator.language || '').toLowerCase().indexOf('es') === 0 ? 'ES' : 'EN';
    applyLang(saved || guess);
    $$('.lang button').forEach(function (b) { b.addEventListener('click', function () { applyLang(b.getAttribute('data-lang')); }); });
  }

  /* ---------- header ---------- */
  function initHeader() {
    var header = $('.header'), burger = $('.burger');
    function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 8); }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    burger.addEventListener('click', function () {
      var open = !document.body.classList.contains('menu-open');
      document.body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
    });
    $$('.mnav a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); }); });
    // active section highlight
    var links = $$('.header__nav a');
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('section[id]').forEach(function (s) { io.observe(s); });
  }

  /* ---------- counters ---------- */
  function countUp(el) {
    var to = parseFloat(el.getAttribute('data-to'));
    if (reduced) { el.textContent = fmt(to); return; }
    var start = performance.now(), dur = 1400;
    (function step(now) {
      var p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(to * e);
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }

  /* ---------- unit grid ---------- */
  function buildUnits() {
    var grid = $('[data-units]');
    if (!grid) return [];
    var html = '';
    for (var i = 0; i < 180; i++) html += '<i class="' + (i < 80 ? 'p' : 'a') + '"></i>';
    grid.innerHTML = html;
    return $$('i', grid);
  }
  function fillUnits(cells) {
    if (reduced) { cells.forEach(function (c) { c.classList.add('on'); }); return; }
    cells.forEach(function (c, i) { setTimeout(function () { c.classList.add('on'); }, i * 6); });
  }

  /* ---------- map ---------- */
  function initMap() {
    var svg = $('.map__svg');
    if (!svg || !window.CELASA_MAP) return null;
    window.CELASA_MAP.build(svg);
    var map = $('[data-map]');
    var lines = $$('.map-route__line', svg);
    lines.forEach(function (l) {
      var len = l.getTotalLength();
      l.style.strokeDasharray = len;
      l.style.strokeDashoffset = reduced ? 0 : len;
    });
    function focus(k) {
      map.classList.toggle('has-focus', !!k);
      $$('.map-route', svg).forEach(function (g) { g.classList.toggle('is-focus', g.getAttribute('data-route') === k); });
      $$('.routes__list li').forEach(function (li) { li.classList.toggle('is-focus', li.getAttribute('data-route') === k); });
    }
    $$('.routes__list li, .map-city[data-route]').forEach(function (el) {
      el.addEventListener('mouseenter', function () { focus(el.getAttribute('data-route')); });
      el.addEventListener('mouseleave', function () { focus(null); });
    });
    return function draw() {
      lines.forEach(function (l, i) {
        l.style.transition = 'stroke-dashoffset 1.4s cubic-bezier(.22,1,.36,1) ' + (i * .15) + 's';
        l.style.strokeDashoffset = 0;
      });
    };
  }

  /* ---------- reveal on view ---------- */
  function initReveal(drawMap, cells) {
    var targets = $$('.fade, .count, .bars, [data-map], .units');
    if (!('IntersectionObserver' in window) || reduced) {
      targets.forEach(function (el) { el.classList.add('is-in'); });
      if (drawMap) drawMap(); fillUnits(cells);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.classList.add('is-in');
        if (el.classList.contains('count')) countUp(el);
        if (el.hasAttribute('data-map') && drawMap) drawMap();
        if (el.classList.contains('units')) fillUnits(cells);
        io.unobserve(el);
      });
    }, { threshold: .15, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(function (el) { io.observe(el); });
  }

  function boot() {
    initLang();
    initHeader();
    var cells = buildUnits();
    var drawMap = initMap();
    applyLang(lang); // translate map labels created above
    initReveal(drawMap, cells);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
