/* =========================================================
   CELASA — interactions
   ========================================================= */
(function () {
  'use strict';
  var DICT = window.CELASA_DICT;
  var hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var lang = 'EN';
  var lenis = null;

  if (!hasGSAP) { document.documentElement.classList.remove('js'); }
  else { gsap.registerPlugin(ScrollTrigger); }

  /* ---------------- helpers ---------------- */
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  function splitWords(el) {
    // wraps each word in .w > .wi, preserving inline elements such as <em>
    function walk(node) {
      var kids = Array.prototype.slice.call(node.childNodes);
      kids.forEach(function (k) {
        if (k.nodeType === 3) {
          var parts = k.textContent.split(/( +|\n+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^( +|\n+)$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            var wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = p;
            w.appendChild(wi); frag.appendChild(w);
          });
          node.replaceChild(frag, k);
        } else if (k.nodeType === 1 && !k.classList.contains('w')) { walk(k); }
      });
    }
    walk(el);
    return $$('.wi', el);
  }

  function splitPlain(el, cls) {
    var words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(function (w) { return '<span class="' + cls + '">' + w + '</span>'; }).join(' ');
    return $$('.' + cls, el);
  }

  function countUp(el, dur) {
    if (el._counted) return; el._counted = true;
    var to = parseFloat(el.getAttribute('data-to'));
    if (!hasGSAP || reduced) { el.textContent = fmt(to); return; }
    var o = { v: 0 };
    gsap.to(o, { v: to, duration: dur || 2.2, ease: 'expo.out', onUpdate: function () { el.textContent = fmt(o.v); } });
  }

  /* ---------------- i18n ---------------- */
  var scrubTween = null;
  function buildLists(t) {
    $$('[data-list]').forEach(function (ul) {
      var key = ul.getAttribute('data-list');
      var items = t[key] || [];
      if (key === 'features') {
        ul.innerHTML = items.map(function (txt, i) {
          return '<li class="feature"><span class="feature__n">0' + (i + 1) + '</span><span class="feature__t">' + txt + '</span><svg class="feature__a" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></li>';
        }).join('');
      } else {
        ul.innerHTML = items.map(function (txt) { return '<li>' + txt + '</li>'; }).join('');
      }
    });
  }
  function buildMarquee(t) {
    var track = $('[data-marquee]');
    if (!track) return;
    var group = '<div class="marquee__group">' + t.marquee.map(function (m) {
      return '<span class="marquee__item">' + m + '</span><span class="marquee__sep"></span>';
    }).join('') + '</div>';
    track.innerHTML = group + group + group;
  }

  function applyLang(l, initial) {
    lang = DICT[l] ? l : 'EN';
    var t = DICT[lang];
    document.documentElement.lang = lang === 'ES' ? 'es' : 'en';
    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (t[k] != null) el.textContent = t[k];
    });
    $$('[data-i18n-html]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-html');
      if (t[k] != null) el.innerHTML = t[k];
    });
    buildLists(t);
    buildMarquee(t);
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang)); });
    var lg = $('.lang'); if (lg) lg.setAttribute('data-active', lang);
    try { localStorage.setItem('celasa-lang', lang); } catch (e) { /* storage blocked */ }

    if (!hasGSAP) return;
    // re-split headings (visible if already revealed)
    $$('.split').forEach(function (el) { splitWords(el); });
    var ht = $('.hero__title'); if (ht) splitWords(ht);
    // scrubbed body copy
    if (scrubTween) { scrubTween.scrollTrigger && scrubTween.scrollTrigger.kill(); scrubTween.kill(); }
    var sw = $('.scrub-words');
    if (sw) {
      var words = splitPlain(sw, 'sw');
      if (!reduced) {
        scrubTween = gsap.fromTo(words, { opacity: .14 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: sw, start: 'top 82%', end: 'bottom 50%', scrub: true } });
      }
    }
    if (!initial) {
      gsap.set('.hero__title .wi', { yPercent: 0, fontStretch: '115%' });
      $$('.feature').forEach(function (f) { f.style.opacity = 1; });
      ScrollTrigger.refresh();
    }
  }

  function initLang() {
    var saved = null;
    try { saved = localStorage.getItem('celasa-lang'); } catch (e) { /* ignore */ }
    var guess = (navigator.language || '').toLowerCase().indexOf('es') === 0 ? 'ES' : 'EN';
    applyLang(saved || guess, true);
    $$('.lang button').forEach(function (b) {
      b.addEventListener('click', function () { if (b.getAttribute('data-lang') !== lang) applyLang(b.getAttribute('data-lang')); });
    });
  }

  /* ---------------- clocks ---------------- */
  function initClock() {
    var els = $$('[data-clock]');
    var f;
    try { f = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Tijuana', hour: '2-digit', minute: '2-digit', hour12: false }); } catch (e) { return; }
    function tick() { var s = f.format(new Date()); els.forEach(function (el) { el.textContent = s; }); }
    tick(); setInterval(tick, 15000);
  }

  /* ---------------- smooth scroll ---------------- */
  function initScroll() {
    if (!reduced && window.Lenis) {
      lenis = new Lenis({ lerp: 0.095, wheelMultiplier: 1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        var target = id === '#top' ? 0 : $(id);
        if (id !== '#top' && !target) return;
        e.preventDefault();
        document.body.classList.remove('menu-open');
        $('.menu').setAttribute('aria-hidden', 'true');
        $('.nav__burger').setAttribute('aria-expanded', 'false');
        if (lenis) { lenis.start(); lenis.scrollTo(target, { duration: 1.6, easing: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; } }); }
        else { window.scrollTo({ top: target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY, behavior: reduced ? 'auto' : 'smooth' }); }
      });
    });
  }

  /* ---------------- nav ---------------- */
  function initNav() {
    var nav = $('.nav');
    var lastY = 0;
    function onScroll(y) {
      nav.classList.toggle('is-scrolled', y > 40);
      if (!document.body.classList.contains('menu-open')) nav.classList.toggle('is-hidden', y > lastY && y > 600);
      lastY = y;
    }
    if (lenis) lenis.on('scroll', function (e) { onScroll(e.scroll); });
    else window.addEventListener('scroll', function () { onScroll(window.scrollY); }, { passive: true });

    $$('[data-theme]').forEach(function (sec) {
      if (sec === nav) return;
      ScrollTrigger.create({
        trigger: sec, start: 'top 45px', end: 'bottom 45px',
        onToggle: function (self) { if (self.isActive) nav.classList.toggle('is-light', sec.getAttribute('data-theme') !== 'dark'); }
      });
    });
    var links = $$('.nav__links a');
    links.forEach(function (a) {
      var sec = $(a.getAttribute('href'));
      if (!sec) return;
      var end = a.getAttribute('href') === '#products' ? $('#asphalt') : sec;
      ScrollTrigger.create({
        trigger: sec, endTrigger: end, start: 'top 50%', end: 'bottom 50%',
        onToggle: function (self) { a.classList.toggle('is-active', self.isActive); }
      });
    });

    var burger = $('.nav__burger');
    burger.addEventListener('click', function () {
      var open = !document.body.classList.contains('menu-open');
      document.body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      $('.menu').setAttribute('aria-hidden', String(!open));
      nav.classList.remove('is-hidden');
      if (lenis) { open ? lenis.stop() : lenis.start(); }
      if (open && !reduced) gsap.fromTo('.menu__links a', { y: 60, opacity: 0 }, { y: 0, opacity: 1, stagger: .06, duration: .9, delay: .25, ease: 'expo.out' });
    });

    gsap.to('.progress span', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });
  }

  /* ---------------- cursor + magnetic ---------------- */
  function initCursor() {
    if (!finePointer || reduced) return;
    document.documentElement.classList.add('has-cursor');
    var c = $('.cursor');
    gsap.set(c, { x: -100, y: -100 });
    var dot = $('.cursor__dot'), ring = $('.cursor__ring');
    var dx = gsap.quickTo(dot, 'x', { duration: .12, ease: 'power3' }), dy = gsap.quickTo(dot, 'y', { duration: .12, ease: 'power3' });
    var rx = gsap.quickTo(ring, 'x', { duration: .5, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .5, ease: 'power3' });
    gsap.set(c, { x: 0, y: 0 });
    gsap.set([dot, ring], { x: -100, y: -100 });
    window.addEventListener('mousemove', function (e) { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest('a, button, [data-route], .tilt, .spec__group, .feature');
      c.classList.toggle('is-hover', !!t);
    });
    document.addEventListener('mouseleave', function () { gsap.set([dot, ring], { x: -100, y: -100 }); });

    $$('.magnetic').forEach(function (m) {
      var xTo = gsap.quickTo(m, 'x', { duration: .6, ease: 'elastic.out(1, .4)' });
      var yTo = gsap.quickTo(m, 'y', { duration: .6, ease: 'elastic.out(1, .4)' });
      m.addEventListener('mousemove', function (e) {
        var r = m.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .3); yTo((e.clientY - r.top - r.height / 2) * .35);
      });
      m.addEventListener('mouseleave', function () { xTo(0); yTo(0); });
    });

    $$('.tilt').forEach(function (card) {
      var rX = gsap.quickTo(card, 'rotationX', { duration: .6, ease: 'power3' });
      var rY = gsap.quickTo(card, 'rotationY', { duration: .6, ease: 'power3' });
      gsap.set(card, { transformPerspective: 900 });
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        rY((px - .5) * 12); rX((.5 - py) * 10);
        card.style.setProperty('--mx', (px * 100) + '%'); card.style.setProperty('--my', (py * 100) + '%');
      });
      card.addEventListener('mouseleave', function () { rX(0); rY(0); });
    });
  }

  /* ---------------- hero shader ---------------- */
  function initShader() {
    var canvas = $('.hero__gl');
    var gl = canvas && canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) { document.documentElement.classList.add('no-gl'); return; }
    var vs = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    var fs = [
      '#version 300 es',
      'precision highp float;',
      'uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uScroll;uniform float uIntro;',
      'out vec4 o;',
      'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}',
      'float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}',
      'void main(){',
      ' vec2 uv=gl_FragCoord.xy/uRes;',
      ' vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;',
      ' vec2 m=(uMouse-.5*uRes)/uRes.y;',
      ' float t=uTime*.035;',
      ' float md=length(p-m);',
      ' float lens=exp(-md*md*6.);',
      ' vec2 q=vec2(fbm(p*1.3+vec2(t,0.)),fbm(p*1.3+vec2(3.1,-t)));',
      ' vec2 r=vec2(fbm(p*1.5+q*1.9+vec2(1.7,9.2)+t*1.2),fbm(p*1.5+q*1.9+vec2(8.3,2.8)-t));',
      ' float h=fbm(p*1.1+r*1.7+(p-m)*lens*.35)+uScroll*.25;',
      ' float v=h*26.;',
      ' float fw=fwidth(v);',
      ' float d=abs(fract(v-.5)-.5)/max(fw,1e-4);',
      ' float ln=1.-min(d/1.1,1.);',
      ' float vM=h*26./5.;float fwM=fwidth(vM);',
      ' float dM=abs(fract(vM-.5)-.5)/max(fwM,1e-4);',
      ' float lnM=1.-min(dM/1.6,1.);',
      ' vec3 base=mix(vec3(.078,.086,.098),vec3(.11,.122,.145),uv.y*.7+.15);',
      ' base+=vec3(.95,.63,.12)*.07*smoothstep(.9,0.,length(uv-vec2(.85,.85)));',
      ' vec3 amber=vec3(.949,.627,.118);',
      ' vec3 gold=vec3(.996,.745,.024);',
      ' float band=smoothstep(.35,.85,h);',
      ' float reveal=smoothstep(0.,1.,uIntro*1.6-uv.x*.6);',
      ' float a=(ln*(.10+.42*lens+.12*band)+lnM*(.22+.5*lens))*reveal;',
      ' vec3 col=base+mix(amber,gold,lens)*a;',
      ' col+=amber*lens*.05;',
      ' o=vec4(col,1.);',
      '}'
    ].join('\n');
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; }
    var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) { document.documentElement.classList.add('no-gl'); return; }
    var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr); gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(pr, 'uRes'), uTime = gl.getUniformLocation(pr, 'uTime'), uMouse = gl.getUniformLocation(pr, 'uMouse'), uScroll = gl.getUniformLocation(pr, 'uScroll'), uIntro = gl.getUniformLocation(pr, 'uIntro');
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var W = 0, H = 0;
    function resize() {
      var r = canvas.getBoundingClientRect();
      W = Math.max(1, Math.floor(r.width * dpr)); H = Math.max(1, Math.floor(r.height * dpr));
      canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H);
    }
    resize(); window.addEventListener('resize', resize);
    var mouse = { x: W * .7, y: H * .55 }, target = { x: W * .7, y: H * .55 };
    window.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      target.x = (e.clientX - r.left) * dpr; target.y = (r.height - (e.clientY - r.top)) * dpr;
    });
    var state = { intro: reduced ? 1 : 0, scroll: 0 };
    window.CELASA_HERO = state;
    var visible = true, t0 = performance.now();
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(canvas);
    function frame(now) {
      if (visible) {
        if (!finePointer) { target.x = W * (.5 + .3 * Math.sin(now / 4000)); target.y = H * (.5 + .25 * Math.cos(now / 5200)); }
        mouse.x += (target.x - mouse.x) * .06; mouse.y += (target.y - mouse.y) * .06;
        gl.uniform2f(uRes, W, H); gl.uniform1f(uTime, reduced ? 12 : (now - t0) / 1000);
        gl.uniform2f(uMouse, mouse.x, mouse.y); gl.uniform1f(uScroll, state.scroll); gl.uniform1f(uIntro, state.intro);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!reduced) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    if (reduced) setTimeout(function () { requestAnimationFrame(frame); }, 300);
    if (hasGSAP) gsap.to(state, { scroll: 1, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ---------------- loader + intro ---------------- */
  function runIntro() {
    var loader = $('.loader');
    if (!hasGSAP || reduced) {
      if (loader) loader.remove();
      $$('.split').forEach(function (el) { el.classList.add('is-in'); });
      if (window.CELASA_HERO) window.CELASA_HERO.intro = 1;
      return;
    }
    if (lenis) lenis.stop();
    window.scrollTo(0, 0);
    var letters = $$('.logo--loader path');
    var count = $('.loader__count');
    var prog = { v: 0 };
    var heroWords = $$('.hero__title .wi');
    gsap.set(heroWords, { yPercent: 115, fontStretch: '62%' });
    gsap.set(['.hero__kicker', '.hero__sub', '.hero__ctas', '.hero__foot'], { opacity: 0, y: 30 });
    var tl = gsap.timeline();
    tl.from(letters, { y: 140, opacity: 0, duration: 1, stagger: .07, ease: 'expo.out' })
      .to(prog, {
        v: 100, duration: 1.5, ease: 'power2.inOut',
        onUpdate: function () { count.textContent = String(Math.round(prog.v)).padStart(3, '0'); gsap.set('.loader__bar span', { scaleX: prog.v / 100 }); }
      }, .2)
      .to(letters, { y: -120, opacity: 0, duration: .7, stagger: .04, ease: 'power3.in' }, '+=.1')
      .to(['.loader__bar', '.loader__meta'], { opacity: 0, duration: .3 }, '<')
      .to('.loader__panel--top', { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, '-=.2')
      .to('.loader__panel--bottom', { yPercent: 100, duration: 1.1, ease: 'expo.inOut' }, '<')
      .to(window.CELASA_HERO || {}, { intro: 1, duration: 2.4, ease: 'power2.out' }, '<.2')
      .to(heroWords, { yPercent: 0, fontStretch: '115%', duration: 1.5, stagger: .07, ease: 'expo.out' }, '<.25')
      .to('.hero__kicker', { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, '<.3')
      .to(['.hero__sub', '.hero__ctas'], { opacity: 1, y: 0, duration: 1.1, stagger: .1, ease: 'expo.out' }, '<.25')
      .to('.hero__foot', { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, '<.2')
      .add(function () { if (loader) loader.remove(); if (lenis) lenis.start(); });
  }

  /* ---------------- scroll scenes ---------------- */
  function initReveals() {
    // split headings
    $$('.split').forEach(function (el) {
      if (el.closest('.hero')) return;
      ScrollTrigger.create({
        trigger: el, start: 'top 86%', once: true,
        onEnter: function () {
          gsap.fromTo($$('.wi', el), { y: 0, yPercent: 110 }, { y: 0, yPercent: 0, duration: 1.2, stagger: .06, ease: 'expo.out', onComplete: function () { el.classList.add('is-in'); } });
        }
      });
    });
    // clip reveals
    $$('.clip-reveal').forEach(function (el) {
      ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: function () { el.classList.add('is-in'); } });
    });
    // parallax images
    $$('.parallax-img').forEach(function (img) {
      gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    // kickers
    $$('.kicker').forEach(function (k) {
      if (k.closest('.hero') || k.closest('.reveal')) return;
      gsap.from(k, { opacity: 0, x: -20, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: k, start: 'top 90%', once: true } });
    });
    // generic fade-ups
    $$('.lead, .about__body + .features, .spec, .routes, .contact__grid, .contact__meta, .lines-index, .gsm, .cap-total, .units figcaption').forEach(function (el) {
      gsap.from(el, { opacity: 0, y: 40, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    // features
    ScrollTrigger.create({
      trigger: '.features', start: 'top 85%', once: true,
      onEnter: function () { gsap.fromTo('.feature', { opacity: 0, x: -30 }, { opacity: 1, x: 0, stagger: .1, duration: 1, ease: 'expo.out' }); }
    });
    // badge
    gsap.from('.badge', { scale: 0, rotate: -90, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.about__media', start: 'top 70%', once: true } });
    // counters
    $$('.count').forEach(function (el) {
      if (el.closest('.reveal')) return;
      ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () { countUp(el); } });
    });
  }

  function initPlantReveal() {
    var pin = $('.reveal__pin');
    var mm = gsap.matchMedia();
    mm.add({ desk: '(min-width: 721px)', mob: '(max-width: 720px)' }, function (ctx) {
      var start = ctx.conditions.desk ? 'inset(18% 28% 18% 28% round 28px)' : 'inset(22% 8% 30% 8% round 22px)';
      var tl = gsap.timeline({
        scrollTrigger: {
          trigger: '.reveal', start: 'top top', end: '+=160%', pin: pin, scrub: 1, anticipatePin: 1,
          onUpdate: function (self) { if (self.progress > .55) $$('.reveal .count').forEach(function (el) { countUp(el, 2); }); }
        }
      });
      tl.fromTo('.reveal__frame', { clipPath: start }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 1 })
        .fromTo('.reveal__img', { scale: 1.35 }, { scale: 1, ease: 'power2.inOut', duration: 1 }, 0)
        .to('.reveal__shade', { opacity: 1, duration: .5 }, .5)
        .to('.reveal__label', { opacity: 1, y: 0, duration: .3 }, .6)
        .to('.reveal__stats .stat', { opacity: 1, y: 0, stagger: .08, duration: .35 }, .65)
        .to({}, { duration: .3 });
    });
  }

  function initMarquee() {
    var track = $('[data-marquee]');
    if (!track || reduced) return;
    var x = 0, dir = 1, vel = 0;
    if (lenis) lenis.on('scroll', function (e) { vel = e.velocity; if (e.direction) dir = e.direction; });
    gsap.ticker.add(function (t, dt) {
      var g = track.firstElementChild; if (!g) return;
      var w = g.offsetWidth;
      x -= (0.06 + Math.min(Math.abs(vel) * .02, 1.2)) * dir * dt;
      if (x <= -w) x += w; if (x > 0) x -= w;
      track.style.transform = 'translate3d(' + x + 'px,0,0)';
      vel *= .92;
    });
  }

  function initUnits() {
    var grid = $('[data-units]');
    if (!grid) return;
    var html = '';
    for (var i = 0; i < 180; i++) html += '<i class="' + (i < 80 ? 'p' : 'a') + '"></i>';
    grid.innerHTML = html;
    var cells = $$('i', grid);
    if (reduced) { cells.forEach(function (c) { c.classList.add('on'); }); }
    else {
      ScrollTrigger.create({
        trigger: grid, start: 'top 80%', end: 'bottom 55%', scrub: true,
        onUpdate: function (self) { var n = Math.round(self.progress * 180); cells.forEach(function (c, i) { c.classList.toggle('on', i < n); }); }
      });
    }
    $$('.cap-card').forEach(function (card) {
      var kind = card.getAttribute('data-kind') === 'paper' ? 'p' : 'a';
      card.addEventListener('mouseenter', function () { cells.forEach(function (c) { c.classList.toggle('hl', c.classList.contains(kind)); }); });
      card.addEventListener('mouseleave', function () { cells.forEach(function (c) { c.classList.remove('hl'); }); });
    });
    gsap.from('.cap-card__bar span', { scaleX: 0, duration: 1.6, ease: 'expo.out', stagger: .15, scrollTrigger: { trigger: '.cap-cards', start: 'top 75%', once: true } });
    gsap.from('.cap-card', { y: 60, opacity: 0, duration: 1.2, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: '.cap-cards', start: 'top 85%', once: true } });
  }

  function initMap() {
    var svg = $('.map__svg');
    if (!svg || !window.CELASA_MAP) return;
    window.CELASA_MAP.build(svg);
    var map = $('[data-map]');
    var routes = $$('.map-route', svg);
    var data = routes.map(function (g) {
      var line = $('.map-route__line', g), len = line.getTotalLength();
      line.style.strokeDasharray = len; line.style.strokeDashoffset = reduced ? 0 : len;
      return { g: g, line: line, len: len, truck: $('.map-route__truck', g), drawn: reduced ? 1 : 0, off: Math.random() };
    });
    if (!reduced && hasGSAP) {
      var tl = gsap.timeline({ scrollTrigger: { trigger: map, start: 'top 70%', once: true } });
      tl.from($$('.map-ring', svg), { scale: 0, transformOrigin: '50% 50%', opacity: 0, duration: 1.4, stagger: .15, ease: 'expo.out' }, 0)
        .from($('.map-hq', svg), { scale: 0, transformOrigin: '0 0', duration: .9, ease: 'back.out(2)' }, 0);
      data.forEach(function (d, i) {
        tl.to(d.line, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' }, .3 + i * .18);
        tl.to(d, { drawn: 1, duration: .01 }, 2.1 + i * .18);
      });
      tl.from($$('.map-city', svg), { opacity: 0, y: 10, duration: .6, stagger: .05, ease: 'power2.out' }, .6);
    }
    var lastT = 0;
    function trucks(t) {
      data.forEach(function (d) {
        if (!d.drawn) { d.truck.setAttribute('opacity', 0); return; }
        var p = ((t * .00012 + d.off) % 1);
        var pt = d.line.getPointAtLength(p * d.len);
        d.truck.setAttribute('cx', pt.x); d.truck.setAttribute('cy', pt.y);
        d.truck.setAttribute('opacity', Math.min(1, Math.sin(p * Math.PI) * 4));
      });
    }
    var mapVisible = false;
    new IntersectionObserver(function (en) { mapVisible = en[0].isIntersecting; }).observe(map);
    function loop(now) { if (mapVisible && now - lastT > 16) { trucks(now); lastT = now; } requestAnimationFrame(loop); }
    if (!reduced) requestAnimationFrame(loop); else trucks(0);

    function focus(k) {
      map.classList.toggle('has-focus', !!k);
      routes.forEach(function (g) { g.classList.toggle('is-focus', g.getAttribute('data-route') === k); });
      $$('.routes__list li').forEach(function (li) { li.classList.toggle('is-focus', li.getAttribute('data-route') === k); });
    }
    $$('[data-route]').forEach(function (el) {
      if (el.classList.contains('map-route')) return;
      el.addEventListener('mouseenter', function () { focus(el.getAttribute('data-route')); });
      el.addEventListener('mouseleave', function () { focus(null); });
      el.addEventListener('click', function () { focus(el.getAttribute('data-route')); });
    });
  }

  /* ---------------- paper roll ---------------- */
  function initRoll() {
    var root = $('[data-roll]');
    if (!root) return;
    var spiral = $('.roll__spiral', root), sheet = $('.roll__sheet-path', root), body = $('.roll__body', root);
    var gsmEl = $('[data-gsm]');
    var CX = 230, CY = 300, R0 = 38, R1 = 186;
    var cur = { gsm: 300, p: reduced ? 1 : 0 };
    function turnsFor(g) { return Math.round(36 - g * .05); } // thicker sheet -> fewer wraps
    function build(g) {
      var turns = turnsFor(g), b = (R1 - R0) / (turns * Math.PI * 2), d = '';
      var maxA = turns * Math.PI * 2, step = .12;
      for (var a = 0; a <= maxA; a += step) {
        var r = R0 + b * a, x = CX + r * Math.cos(a), y = CY + r * Math.sin(a);
        d += (a === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
      }
      spiral.setAttribute('d', d);
      spiral.style.strokeWidth = (.7 + g / 400).toFixed(2);
      var endA = maxA, er = R0 + b * endA;
      var sx = CX + er * Math.cos(endA), sy = CY + er * Math.sin(endA);
      // sheet leaves the roll at the bottom and runs out to the right
      sheet.setAttribute('d', 'M' + CX + ',' + (CY + R1) + ' C' + (CX + 120) + ',' + (CY + R1) + ' ' + (CX + 200) + ',' + (CY + R1 - 30) + ' ' + (CX + 290) + ',' + (CY + R1 - 30) + ' S' + (CX + 400) + ',' + (CY + R1 + 10) + ' 640,' + (CY + R1 + 10));
      sheet.style.strokeWidth = (g / 50).toFixed(1);
      void sx; void sy;
      var L = spiral.getTotalLength(), LS = sheet.getTotalLength();
      spiral.style.strokeDasharray = L; sheet.style.strokeDasharray = LS;
      cur.L = L; cur.LS = LS;
      paint();
    }
    function paint() {
      spiral.style.strokeDashoffset = cur.L * (1 - cur.p);
      sheet.style.strokeDashoffset = cur.LS * (1 - Math.max(0, (cur.p - .35) / .65));
    }
    build(cur.gsm);
    if (!reduced && hasGSAP) {
      gsap.to(cur, { p: 1, ease: 'none', onUpdate: paint, scrollTrigger: { trigger: root, start: 'top 85%', end: 'center 45%', scrub: .6 } });
      gsap.to(body, { rotation: -540, ease: 'none', scrollTrigger: { trigger: '.chapter--paper', start: 'top bottom', end: 'bottom top', scrub: .8 } });
    }
    $$('[data-gsm-btn]').forEach(function (b) {
      b.addEventListener('click', function () {
        var g = parseInt(b.getAttribute('data-gsm-btn'), 10);
        $$('[data-gsm-btn]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        var o = { v: cur.gsm };
        if (hasGSAP && !reduced) {
          gsap.to(o, { v: g, duration: .6, ease: 'power2.out', onUpdate: function () { gsmEl.textContent = Math.round(o.v); } });
          gsap.fromTo(body, { scale: .94 }, { scale: 1, duration: .8, ease: 'elastic.out(1,.5)', transformOrigin: '230px 300px' });
        } else gsmEl.textContent = g;
        cur.gsm = g; build(g);
      });
    });
  }

  /* ---------------- aggregate particles ---------------- */
  function initAggregate() {
    var canvas = $('.aggregate');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var sec = canvas.parentElement;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W, H, parts = [], mouse = { x: -9999, y: -9999 }, started = reduced, visible = false;
    var shades = ['#2A2E35', '#33373F', '#3C4049', '#23272E', '#474C55', '#1F2228'];
    function heap(x) {
      return .55 * Math.exp(-Math.pow((x - .78) / .2, 2)) + .3 * Math.exp(-Math.pow((x - .25) / .18, 2)) + .12;
    }
    function setup() {
      var r = sec.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(1400, Math.floor(W * H / 1300));
      parts = [];
      for (var i = 0; i < n; i++) {
        var x = Math.random();
        var hh = heap(x) * H * .62;
        var depth = Math.pow(Math.random(), 1.6);
        var hy = H - depth * hh;
        var s = 1.5 + Math.random() * 4.5 * (1 - depth * .5);
        parts.push({
          hx: x * W, hy: hy, x: x * W, y: started ? hy : -Math.random() * H * 1.2 - 20, vx: 0, vy: 0, s: s,
          c: shades[(Math.random() * shades.length) | 0], g: Math.random() < .16, rot: Math.random() * 6.28,
          k: 6 + ((Math.random() * 3) | 0), delay: Math.random() * 1.2 + (1 - depth) * .6
        });
      }
    }
    setup();
    window.addEventListener('resize', function () { clearTimeout(setup._t); setup._t = setTimeout(setup, 200); });
    sec.addEventListener('mousemove', function (e) { var r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    sec.addEventListener('mouseleave', function () { mouse.x = mouse.y = -9999; });
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible && !started) { started = true; startT = performance.now(); }
    }, { threshold: .15 }).observe(sec);
    var startT = performance.now();
    function draw(now) {
      if (visible) {
        ctx.clearRect(0, 0, W, H);
        var el = (now - startT) / 1000;
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i];
          if (started && el > p.delay) {
            var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
            if (d2 < 16900) { var d = Math.sqrt(d2) || 1, f = (130 - d) / 130 * 2.2; p.vx += dx / d * f; p.vy += dy / d * f; }
            if (p.y < p.hy - 40) { p.vy += .55; } else { p.vx += (p.hx - p.x) * .02; p.vy += (p.hy - p.y) * .02; }
            p.vx *= .86; p.vy *= .86; p.x += p.vx; p.y += p.vy;
          }
          if (p.y < -10) continue;
          ctx.fillStyle = p.c;
          ctx.beginPath();
          for (var k = 0; k < p.k; k++) {
            var a = p.rot + k / p.k * 6.283, rr = p.s * (.75 + .25 * Math.sin(a * 3 + p.rot));
            var px = p.x + Math.cos(a) * rr, py = p.y + Math.sin(a) * rr;
            k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
          }
          ctx.closePath(); ctx.fill();
          if (p.g) { ctx.fillStyle = 'rgba(242,160,30,.55)'; ctx.fillRect(p.x - p.s * .45, p.y - p.s * .5, p.s * .4, p.s * .3); }
        }
      }
      if (!reduced) requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
    if (reduced) { visible = true; setTimeout(function () { draw(performance.now() + 5000); }, 100); }
  }

  function initLayers() {
    if (reduced) return;
    gsap.fromTo('.layer', { y: function (i) { return -i * 52; }, opacity: 0 }, {
      y: function (i) { return i * 8; }, opacity: 1, stagger: .1, ease: 'power2.out',
      scrollTrigger: { trigger: '.asphalt-img', start: 'top 70%', end: 'bottom 60%', scrub: 1 }
    });
  }

  function initFooter() {
    if (reduced) return;
    gsap.from('.logo--footer path', { yPercent: 0, y: 260, opacity: 0, stagger: .06, ease: 'power3.out', scrollTrigger: { trigger: '.footer__logo', start: 'top 95%', end: 'bottom 95%', scrub: 1 } });
    gsap.from('.mega--ink', { scale: .96, transformOrigin: 'left bottom', ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top 30%', scrub: true } });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    initClock();
    if (!hasGSAP) { initMap(); initLang(); initRoll(); initAggregate(); return; }
    initMap();
    initLang();
    initScroll();
    initShader();
    initNav();
    initCursor();
    initPlantReveal();
    initMarquee();
    initReveals();
    initUnits();
    initRoll();
    initAggregate();
    initLayers();
    initFooter();
    runIntro();
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
