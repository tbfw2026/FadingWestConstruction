/* Fading West Construction site behavior: contact form, Home slideshow, parallax, project lightbox, portfolio filters. */
(function () {
  'use strict';

  // Where the contact form sends its answers. Leave empty until a form service is set up
  // (for example a Formspree, Basin or Netlify Forms URL). While empty, the form still walks
  // through its steps and shows the thank-you message, but nothing is sent anywhere.
  var FORM_ENDPOINT = '';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- Contact form: two steps, then a thank-you, all in the same panel ---------- */
  function initForm() {
    var stage = $('.fwc-formstage');
    if (!stage) return;
    var steps = $$('[data-form-step]', stage);
    var data = {};

    function grab(form) {
      if (!form) return;
      new FormData(form).forEach(function (v, k) { data[k] = v; });
    }
    function go(n) {
      stage.classList.add('is-fading');
      setTimeout(function () {
        steps.forEach(function (s) { s.hidden = s.getAttribute('data-form-step') !== String(n); });
        if (n === 3) {
          var first = $('[data-form-first]', stage);
          if (first) first.textContent = data.first_name || 'there';
        }
        stage.classList.remove('is-fading');
        var focusEl = $('[data-form-step="' + n + '"] input, [data-form-step="' + n + '"] [role="status"]', stage);
        if (focusEl && focusEl.focus) focusEl.focus({ preventScroll: true });
      }, reduceMotion ? 0 : 300);
    }
    function send() {
      if (!FORM_ENDPOINT) return Promise.resolve();
      var body = new FormData();
      Object.keys(data).forEach(function (k) { body.append(k, data[k]); });
      return fetch(FORM_ENDPOINT, { method: 'POST', body: body, headers: { Accept: 'application/json' } })
        .catch(function () { /* keep the thank-you; log for the site owner */ console.warn('Contact form could not be sent'); });
    }
    function next(form) {
      if (!form.reportValidity()) return;
      grab(form);
      go(2);
    }
    function finish(form) {
      if (!form.reportValidity()) return;
      grab(form);
      send();
      go(3);
    }

    stage.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn || btn.tagName === 'FORM') return;
      var action = btn.getAttribute('data-action');
      var form = btn.closest('form');
      if (action === 'formNext') { e.preventDefault(); next(form); }
      else if (action === 'formSend') { e.preventDefault(); finish(form); }
      else if (action === 'formBack') { e.preventDefault(); go(1); }
    });
    stage.addEventListener('submit', function (e) {
      e.preventDefault();
      var form = e.target;
      if (form.getAttribute('data-action') === 'formSend') finish(form); else next(form);
    });
  }

  /* ---------- Home: Who we build for slideshow ---------- */
  function initWho() {
    var frame = $('[data-who-frame]');
    var list = frame && $('.fwc-marquee', frame);
    if (!list) return;
    var N = 4, slide = 0, elapsed = 0, paused = false;

    function show(i) { slide = i; elapsed = 0; list.setAttribute('data-slide', String(i)); }
    frame.addEventListener('mouseenter', function () { paused = true; });
    frame.addEventListener('mouseleave', function () { paused = false; });
    setInterval(function () {
      if (paused || reduceMotion) return;
      elapsed += 100;
      if (elapsed >= 5000) show((slide + 1) % N);
    }, 100);

    // Match the Partners photo height
    var partners = $('[data-ref="partnersRef"]');
    if (partners && 'ResizeObserver' in window) {
      new ResizeObserver(function () {
        frame.style.height = Math.round(partners.getBoundingClientRect().height) + 'px';
      }).observe(partners);
    }

    // The first time the section reaches the middle of the screen while scrolling down, each scroll
    // step advances one slide; after the last slide the page scrolls on. Once per page load.
    var section = $('[data-ref="whoSecRef"]');
    if (!section || reduceMotion) return;
    var locked = false, done = false, last = 0, touchY = 0;
    function reached() {
      var r = frame.getBoundingClientRect();
      return r.top + r.height / 2 <= window.innerHeight && r.bottom > 0;
    }
    function engage() { locked = true; paused = true; last = Date.now(); show(0); }
    function release() { locked = false; done = true; paused = false; elapsed = 0; }
    function step(dir) {
      var now = Date.now();
      if (now - last < 700) return;
      last = now;
      if (dir > 0) { if (slide >= N - 1) release(); else show(slide + 1); }
      else { if (slide <= 0) release(); else show(slide - 1); }
    }
    var near = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { near = es[0].isIntersecting; }, { rootMargin: '200px 0px' }).observe(section);
    } else { near = true; }
    window.addEventListener('wheel', function (e) {
      if (done || !near) return;
      if (!locked) { if (e.deltaY > 0 && reached()) { e.preventDefault(); engage(); } return; }
      e.preventDefault();
      if (Math.abs(e.deltaY) > 2) step(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });
    window.addEventListener('touchstart', function (e) { touchY = e.touches[0] ? e.touches[0].clientY : 0; }, { passive: true });
    window.addEventListener('touchmove', function (e) {
      if (done || !near || !e.touches[0]) return;
      var dy = touchY - e.touches[0].clientY;
      if (!locked) { if (dy > 0 && reached()) { e.preventDefault(); engage(); touchY = e.touches[0].clientY; } return; }
      e.preventDefault();
      if (Math.abs(dy) > 30) { step(dy > 0 ? 1 : -1); touchY = e.touches[0].clientY; }
    }, { passive: false });
    window.addEventListener('keydown', function (e) {
      if (!locked) return;
      var down = ['ArrowDown', 'PageDown', ' ', 'Spacebar'].indexOf(e.key) !== -1;
      var up = ['ArrowUp', 'PageUp'].indexOf(e.key) !== -1;
      if (down || up) { e.preventDefault(); step(down ? 1 : -1); }
    });
  }

  /* ---------- Parallax: every full-width photo drifts slower than the page ---------- */
  function initParallax() {
    if (reduceMotion) return;
    var items = $$('.fwc-heroimg, #team > div > a.fwc-tile img, [data-ref="contactBgRef"]').map(function (img) {
      return { img: img, box: img.closest('section, #top') || img.parentElement, top: 0, h: 0, cur: null };
    });
    if (!items.length) return;
    var vh = window.innerHeight;
    // Measure once (and on resize) so scrolling never forces layout
    function measure() {
      vh = window.innerHeight;
      var y = window.scrollY;
      items.forEach(function (it) {
        var r = it.box.getBoundingClientRect();
        it.top = r.top + y;
        it.h = r.height;
      });
    }
    function target(it, y) {
      var center = it.top - y + it.h / 2;
      return ((center - vh / 2) / (vh + it.h)) * it.h * 0.5;
    }
    var running = false;
    function frame() {
      var y = window.scrollY, moving = false;
      items.forEach(function (it) {
        var top = it.top - y;
        if (top > vh + 200 || top + it.h < -200) return;
        var t = target(it, y);
        if (it.cur === null) it.cur = t;
        // Ease toward the target so wheel steps glide instead of jumping
        it.cur += (t - it.cur) * 0.35;
        if (Math.abs(t - it.cur) > 0.1) moving = true; else it.cur = t;
        it.img.style.transform = 'translate3d(0,' + it.cur.toFixed(2) + 'px,0)';
      });
      if (moving) requestAnimationFrame(frame); else running = false;
    }
    function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', function () { measure(); kick(); });
    window.addEventListener('load', function () { measure(); kick(); });
    if ('ResizeObserver' in window) new ResizeObserver(function () { measure(); kick(); }).observe(document.body);
    measure();
    kick();
  }

  /* ---------- Project pages: photo lightbox ---------- */
  function initLightbox() {
    var box = $('.fwc-lightbox');
    var buttons = $$('[data-lb]');
    if (!box || !buttons.length) return;
    var img = $('[data-lb-img]', box), count = $('[data-lb-count]', box);
    var photos = buttons.map(function (b) { var i = $('img', b); return { src: i.getAttribute('src'), alt: i.getAttribute('alt') }; });
    var cur = -1, opener = null;
    var multi = photos.length > 1;
    $('[data-lb-prev]', box).hidden = !multi;
    $('[data-lb-next]', box).hidden = !multi;

    function open(i) {
      cur = (i + photos.length) % photos.length;
      img.src = photos[cur].src;
      img.alt = photos[cur].alt;
      count.textContent = (cur + 1) + ' / ' + photos.length;
      box.hidden = false;
      document.body.style.overflow = 'hidden';
      $('[data-lb-close]', box).focus();
    }
    function close() {
      box.hidden = true;
      cur = -1;
      document.body.style.overflow = '';
      if (opener) opener.focus();
    }
    buttons.forEach(function (b) {
      b.addEventListener('click', function () { opener = b; open(Number(b.getAttribute('data-lb'))); });
    });
    $('[data-lb-close]', box).addEventListener('click', close);
    $('[data-lb-prev]', box).addEventListener('click', function (e) { e.stopPropagation(); open(cur - 1); });
    $('[data-lb-next]', box).addEventListener('click', function (e) { e.stopPropagation(); open(cur + 1); });
    img.addEventListener('click', function (e) { e.stopPropagation(); open(cur + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (cur < 0) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') open(cur + 1);
      else if (e.key === 'ArrowLeft') open(cur - 1);
    });
  }

  /* ---------- Portfolio: filter chips ---------- */
  function initFilters() {
    var chips = $$('.fwc-chip[data-filter]');
    if (!chips.length) return;
    var items = $$('.fwc-projgrid > li');
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var f = chip.getAttribute('data-filter');
        chips.forEach(function (c) {
          var on = c === chip;
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
          c.style.background = on ? '#202a44' : '#ffffff';
          c.style.color = on ? '#ffffff' : '#202a44';
        });
        items.forEach(function (li) {
          var cats = (li.getAttribute('data-cats') || '').split(' ');
          li.hidden = !(f === 'all' || cats.indexOf(f) !== -1);
        });
      });
    });
  }

  initForm();
  initWho();
  initParallax();
  initLightbox();
  initFilters();
})();
