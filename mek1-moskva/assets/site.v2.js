/* МЕК1 — ein Skript. Ohne GSAP bleibt alles sichtbar, GSAP macht nur die Bewegung. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var calm = function () { return reduce.matches; };

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) window.addEventListener('load', function () { window.scrollTo(0, 0); });

  /* Banner darf umbrechen; Kopfzeile richtet sich nach seiner echten Höhe. */
  (function () {
    var bar = document.querySelector('.demo');
    if (!bar) return;
    var set = function () { doc.style.setProperty('--hbar', bar.offsetHeight + 'px'); };
    set();
    window.addEventListener('resize', set, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(set);
  })();

  /* ---------- Kopfzeile, Fortschritt, Handy-Leiste, Nach-oben ---------- */
  (function () {
    var hdr = $('[data-hdr]'), bar = $('[data-progress]'), top = $('[data-top]');
    var mbar = $('[data-mbar]'), hero = $('.hero'), contact = $('#kontakty');
    var waiting = false;
    function update() {
      var y = window.pageYOffset || 0;
      var max = doc.scrollHeight - window.innerHeight;
      if (hdr) hdr.classList.toggle('is-stuck', y > 40);
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
      if (top) top.classList.toggle('is-on', y > window.innerHeight * 2);
      if (mbar) {
        var pastHero = y > (hero ? hero.offsetHeight - 80 : 0);
        var atContact = contact ? contact.getBoundingClientRect().top < window.innerHeight * 0.95 : false;
        mbar.classList.toggle('is-on', pastHero && !atContact);
      }
      waiting = false;
    }
    window.addEventListener('scroll', function () {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    if (top) top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
    });
    update();
  })();

  /* ---------- Menü, Gleitmarkierung ---------- */
  (function () {
    var nav = $('[data-nav]'), pill = $('[data-pill]');
    var mnav = $('[data-mnav]'), burger = $('[data-burger]');
    if (!nav) return;

    var links = $$('.nav-link', nav);
    var active = null;
    function place(el) {
      if (!pill) return;
      if (!el) { pill.classList.remove('is-on'); return; }
      var r = el.getBoundingClientRect();
      var n = (pill.offsetParent || nav).getBoundingClientRect();
      pill.style.left = Math.round(r.left - n.left) + 'px';
      pill.style.width = Math.round(r.width) + 'px';
      pill.classList.add('is-on');
    }
    links.forEach(function (el) {
      el.addEventListener('pointerenter', function () { place(el); });
      el.addEventListener('focus', function () { place(el); });
    });
    nav.addEventListener('pointerleave', function () { place(active); });
    window.addEventListener('resize', function () { place(active); }, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(active); });

    var sections = links.map(function (a) {
      var id = (a.getAttribute('href') || '').replace('#', '');
      return { link: a, el: id ? document.getElementById(id) : null };
    }).filter(function (s) { return s.el; });
    var spy = function () {
      var current = null;
      sections.forEach(function (s) {
        if (s.el.getBoundingClientRect().top <= 160) current = s;
      });
      links.forEach(function (a) { a.classList.toggle('is-active', !!current && a === current.link); });
      if (current) { active = current.link; place(current.link); }
      else if (!nav.matches(':hover')) { active = null; place(null); }
    };
    if (sections.length) {
      window.addEventListener('scroll', function () { requestAnimationFrame(spy); }, { passive: true });
      spy();
    }

    /* Handy-Menü: Vollbild, Burger wird zum ×, Fokus bleibt im Menü. */
    if (burger && mnav) {
      var open = false;
      var setMenu = function (v) {
        open = v;
        mnav.classList.toggle('is-open', v);
        burger.classList.toggle('is-open', v);
        burger.setAttribute('aria-expanded', v ? 'true' : 'false');
        burger.setAttribute('aria-label', v ? 'Закрыть меню' : 'Открыть меню');
        document.body.classList.toggle('is-locked', v);
        if (v) {
          var first = mnav.querySelector('a, button');
          if (first) first.focus();
        } else {
          burger.focus();
        }
      };
      burger.addEventListener('click', function () { setMenu(!open); });
      mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
      document.addEventListener('keydown', function (e) {
        if (!open) return;
        if (e.key === 'Escape') { setMenu(false); return; }
        if (e.key !== 'Tab') return;
        var f = $$('a[href],button', mnav);
        f.push(burger);
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
      window.matchMedia('(min-width: 900px)').addEventListener('change', function (m) { if (m.matches && open) setMenu(false); });
    }
  })();

  /* ---------- Dialog (Demo): sendet nichts ---------- */
  (function () {
    var dlg = $('#book');
    if (!dlg || !dlg.showModal) return;
    var form = $('[data-book-form]', dlg);
    var ok = $('[data-ok]', dlg);
    var okText = $('[data-ok-text]', dlg);
    var submit = $('[data-confirm]', dlg);
    var closeBtn = $('[data-close-book]', dlg);
    var service = $('[data-out-service]', dlg);
    var lastOpener = null;
    var hours = dlg.dataset.hours || '';

    function today() {
      var d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    function errFor(el) {
      var id = el.getAttribute('aria-describedby');
      return id ? document.getElementById(id.split(' ')[0]) : null;
    }
    function timeOk(v) {
      var m = hours.match(/^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})$/);
      if (!m || !v) return true;
      var t = parseInt(v.slice(0, 2), 10) * 60 + parseInt(v.slice(3, 5), 10);
      return t >= parseInt(m[1], 10) * 60 + parseInt(m[2], 10) && t <= parseInt(m[3], 10) * 60 + parseInt(m[4], 10);
    }
    function check(el) {
      var v = (el.value || '').trim();
      var valid = v.length > 0;
      var msg = 'Заполните поле';
      if (valid && el.type === 'date' && v < today()) { valid = false; msg = 'Дата уже прошла'; }
      if (valid && el.type === 'time' && !timeOk(v)) {
        valid = false;
        var m = hours.match(/^(\d{1,2}:\d{2})-(\d{1,2}:\d{2})$/);
        msg = m ? 'Мы принимаем заявки с ' + m[1] + ' до ' + m[2] : 'Недопустимое время';
      }
      var err = errFor(el);
      if (valid) {
        el.removeAttribute('aria-invalid');
        if (err) err.hidden = true;
      } else {
        el.setAttribute('aria-invalid', 'true');
        if (err) { err.textContent = msg; err.hidden = false; }
      }
      return valid;
    }
    var fields = form ? $$('[required]', form) : [];

    function summary() {
      var parts = [];
      var date = form.querySelector('[name="date"]');
      var time = form.querySelector('[name="time"]');
      var name = form.querySelector('[name="name"]');
      if (service && service.value) parts.push(service.value);
      if (date && date.value) parts.push(date.value.split('-').reverse().join('.'));
      if (time && time.value) parts.push(time.value);
      if (name && name.value.trim()) parts.push(name.value.trim());
      return parts.join(' · ');
    }

    function openDialog(btn) {
      lastOpener = btn || null;
      if (btn && btn.dataset.bookService && service) {
        service.value = btn.dataset.bookService;
      }
      if (!dlg.open) dlg.showModal();
      if (form) form.hidden = false;
      if (ok) { ok.hidden = true; ok.removeAttribute('tabindex'); }
      if (submit) submit.hidden = false;
      var date = form ? form.querySelector('[name="date"]') : null;
      if (date) { date.min = today(); if (!date.value) date.value = today(); }
      window.setTimeout(function () { if (submit) submit.focus(); }, 60);
    }
    function closeDialog() {
      if (!dlg.open) return;
      dlg.close();
      if (lastOpener) lastOpener.focus();
    }

    $$('[data-open]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        openDialog(b);
      });
    });
    if (closeBtn) closeBtn.addEventListener('click', closeDialog);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDialog(); });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); closeDialog(); });
    dlg.addEventListener('close', function () {
      if (form) form.hidden = false;
      if (ok) ok.hidden = true;
      if (submit) submit.hidden = false;
      fields.forEach(function (el) {
        el.removeAttribute('aria-invalid');
        var err = errFor(el);
        if (err) err.hidden = true;
      });
    });

    fields.forEach(function (el) {
      var recheck = function () { if (el.getAttribute('aria-invalid') === 'true') check(el); };
      el.addEventListener('input', recheck);
      el.addEventListener('change', recheck);
    });

    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      fields.forEach(function (el) { if (!check(el) && !first) first = el; });
      if (first) { first.focus(); return; }
      form.hidden = true;
      if (submit) submit.hidden = true;
      if (ok) {
        ok.hidden = false;
        if (okText) okText.textContent = summary();
        ok.setAttribute('tabindex', '-1');
        ok.focus();
      }
    });

    /* Ohne JavaScript ist #demo-booking lesbar; mit Dialog braucht es niemand. */
    var fallback = document.getElementById('demo-booking');
    if (fallback) fallback.hidden = true;
  })();

  /* ---------- Anker weich scrollen, ohne scroll-behavior im CSS ---------- */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip')) return;
    var href = a.getAttribute('href');
    if (href.length < 2) return;
    var el = document.getElementById(href.slice(1));
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
    if (history.replaceState) history.replaceState(null, '', href);
  });

  /* ---------- Arbeiten: Punkte unter der Wisch-Reihe ---------- */
  (function () {
    var works = $('[data-works]');
    var dots = $('[data-work-dots]');
    if (!works || !dots) return;
    var items = $$('.work, .works__pair', works).filter(function (el) { return el.parentElement === works; });
    var dotEls = $$('span', dots);
    var current = -1;
    function update() {
      var first = items[0];
      if (!first) return;
      var step = first.getBoundingClientRect().width + 12;
      var i = Math.round(works.scrollLeft / step);
      i = Math.max(0, Math.min(items.length - 1, i));
      if (i === current) return;
      current = i;
      dotEls.forEach(function (d, k) { d.classList.toggle('is-on', k === i); });
    }
    works.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  })();

  /* ---------- Отзывы: Buttons und Punkte für die Wisch-Reihe ---------- */
  (function () {
    var quotes = $('.quotes');
    var nav = $('.quotes__nav');
    if (!quotes || !nav) return;
    var dotsBox = $('[data-quotes-dots]');
    var dotEls = dotsBox ? $$('span', dotsBox) : [];
    var prev = $('[data-quotes-prev]');
    var next = $('[data-quotes-next]');
    var current = -1;
    function step() {
      var first = quotes.firstElementChild;
      return first ? first.getBoundingClientRect().width + 12 : 0;
    }
    function currentIndex() {
      var w = step();
      if (!w) return 0;
      var i = Math.round(quotes.scrollLeft / w);
      return Math.max(0, Math.min(Math.max(0, dotEls.length - 1), i));
    }
    function update() {
      var i = currentIndex();
      if (i === current) return;
      current = i;
      dotEls.forEach(function (d, k) { d.classList.toggle('is-on', k === i); });
    }
    function go(i) {
      var w = step();
      if (!w) return;
      quotes.scrollTo({ left: i * w, behavior: calm() ? 'auto' : 'smooth' });
      setTimeout(update, 60);
    }
    if (prev) prev.addEventListener('click', function () { go(Math.max(0, currentIndex() - 1)); });
    if (next) next.addEventListener('click', function () { go(Math.min(dotEls.length - 1, currentIndex() + 1)); });
    quotes.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  })();

  /* ---------- Rundgang: Handy-Zähler, Buttons und Desktop-Pin ---------- */
  (function () {
    var walk = $('[data-walk]');
    if (!walk) return;
    var shots = $$('.walk__shot', walk);
    var track = $('[data-walk-track]', walk);
    var count = $('[data-walk-count]', walk);
    var name = $('[data-walk-name]', walk);
    var note = $('[data-walk-note]', walk);
    var ticks = $$('.walk__tick', walk);
    var stations = [
      { name: 'Вход', note: 'Розовая подсветка фасада и вывеска.' },
      { name: 'Зеркала', note: 'Рабочие места и полка с уходом.' },
      { name: 'Мойки', note: 'Синий свет у раковин.' }
    ];
    var index = 0;

    function setStation(i) {
      if (i === index) return;
      index = i;
      var st = stations[i];
      if (count) count.textContent = String(i + 1).padStart(2, '0');
      if (name) name.textContent = st.name;
      if (note) note.textContent = st.note;
      shots.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
      ticks.forEach(function (t, k) { t.classList.toggle('is-on', k === i); });
    }

    function mobileIndex() {
      if (!track || !shots.length) return 0;
      var step = shots[0].getBoundingClientRect().width + 10;
      if (step <= 0) return 0;
      var i = Math.round(track.scrollLeft / step);
      return Math.max(0, Math.min(shots.length - 1, i));
    }
    if (track) {
      track.addEventListener('scroll', function () {
        requestAnimationFrame(function () {
          if (!walk.classList.contains('is-live')) setStation(mobileIndex());
        });
      }, { passive: true });
      window.addEventListener('resize', function () {
        if (!walk.classList.contains('is-live')) setStation(mobileIndex());
      }, { passive: true });
    }
    setStation(0);

    var pin = null;
    function go(i) {
      i = Math.max(0, Math.min(shots.length - 1, i));
      if (pin) {
        var p = (i + 0.5) / shots.length;
        window.scrollTo({ top: pin.start + p * (pin.end - pin.start), behavior: calm() ? 'auto' : 'smooth' });
      } else if (track) {
        var step = shots[0].getBoundingClientRect().width + 10;
        track.scrollTo({ left: i * step, behavior: calm() ? 'auto' : 'smooth' });
      }
      setStation(i);
    }
    var prev = $('[data-walk-prev]', walk);
    var next = $('[data-walk-next]', walk);
    if (prev) prev.addEventListener('click', function () { go(index - 1); });
    if (next) next.addEventListener('click', function () { go(index + 1); });
    ticks.forEach(function (t) {
      t.addEventListener('click', function () { go(Number(t.dataset.walkGo)); });
    });

    var gsap = window.gsap;
    var ST = window.ScrollTrigger;
    if (!gsap || !ST) return;
    var mm = gsap.matchMedia();
    mm.add('(min-width:900px) and (prefers-reduced-motion: no-preference)', function () {
      var hdr = $('[data-hdr]');
      var offset = Math.round((hdr ? hdr.getBoundingClientRect().bottom : 120) + 12);
      walk.classList.add('is-live');
      setStation(0);
      var st = ST.create({
        trigger: walk,
        start: 'top ' + offset + 'px',
        end: '+=120%',
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          var p = self.progress;
          setStation(p < 0.34 ? 0 : p < 0.67 ? 1 : 2);
        },
        onLeave: function () { setStation(2); },
        onLeaveBack: function () { setStation(0); }
      });
      pin = st;
      return function () {
        walk.classList.remove('is-live');
        pin = null;
        setStation(0);
        st.kill();
      };
    });
  })();

  /* ---------- GSAP: nur Bewegung, nie Sichtbarkeit ohne Skript ---------- */
  var gsap = window.gsap;
  if (!gsap) return;
  var ST = window.ScrollTrigger;
  if (ST) {
    gsap.registerPlugin(ST);
    ST.config({ ignoreMobileResize: true });
  }

  var splitWords = function (el) {
    if (!el) return [];
    if (el.dataset.split === '1') return $$('.wi', el);
    var text = el.textContent.replace(/\s+/g, ' ').trim();
    if (!text) return [];
    var words = text.split(' ');
    el.textContent = '';
    words.forEach(function (w, i) {
      var outer = document.createElement('span');
      outer.className = 'w';
      var inner = document.createElement('span');
      inner.className = 'wi';
      inner.textContent = w;
      outer.appendChild(inner);
      el.appendChild(outer);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el.dataset.split = '1';
    return $$('.wi', el);
  };

  var mm = gsap.matchMedia();

  /* Hero: Text steht sofort da, nur das Foto atmet leicht. */
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var img = $('.hero__media img');
    if (!img) return;
    var tween = gsap.from(img, { scale: 1.06, duration: 1.4, ease: 'power2.out' });
    return function () { tween.kill(); };
  });

  /* Überschriften Wort für Wort, einmal. */
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    if (!ST) return;
    $$('.sec h2').forEach(function (h) {
      var ws = splitWords(h);
      if (!ws.length) return;
      gsap.from(ws, {
        yPercent: 110, duration: 0.55, stagger: 0.03, ease: 'power4.out',
        scrollTrigger: { trigger: h, start: 'top 88%', once: true }
      });
    });
  });

  /* Fotos unter dem ersten Bildschirm decken sich einmal auf. */
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    if (!ST) return;
    $$('[data-reveal]').forEach(function (fig) {
      if (fig.getBoundingClientRect().top < window.innerHeight * 0.95) return;
      var img = fig.querySelector('img');
      var trigger = { trigger: fig, start: 'top 84%', once: true };
      gsap.from(fig, { clipPath: 'inset(100% 0 0 0)', duration: 1, ease: 'power3.out', scrollTrigger: trigger });
      if (img) gsap.from(img, { scale: 1.1, duration: 1.1, ease: 'power3.out', scrollTrigger: trigger });
    });
  });

  /* Ein Scroll-Bild: großes Arbeitsfoto im festen Rahmen. */
  mm.add('(min-width:900px) and (prefers-reduced-motion: no-preference)', function () {
    if (!ST) return;
    var img = $('[data-parallax]');
    var frame = img && img.closest('.work');
    if (!frame) return;
    var tween = gsap.fromTo(img, { yPercent: -3 }, {
      yPercent: 3, ease: 'none',
      scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true }
    });
    return function () { tween.scrollTrigger && tween.scrollTrigger.kill(); tween.kill(); };
  });

  /* Gruppen versetzt herein. */
  function staggerGroups(dy) {
    if (!ST) return;
    $$('[data-stagger]').forEach(function (group) {
      var items = $$('[data-stagger-item]', group);
      if (!items.length) return;
      gsap.from(items, {
        y: dy, opacity: 0, duration: 0.4, stagger: 0.04, ease: 'power3.out',
        scrollTrigger: { trigger: group, start: 'top 86%', once: true }
      });
    });
  }
  mm.add('(min-width:900px) and (prefers-reduced-motion: no-preference)', function () { staggerGroups(16); });
  mm.add('(max-width:899px) and (prefers-reduced-motion: no-preference)', function () { staggerGroups(8); });

  /* Kennzahl hochzählen. */
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    if (!ST) return;
    $$('[data-count]').forEach(function (el) {
      var target = Number(el.dataset.count);
      if (!isFinite(target)) return;
      var obj = { v: 0 };
      var tween = null;
      var st = ST.create({
        trigger: el, start: 'top 88%', once: true,
        onEnter: function () {
          el.textContent = '0';
          tween = gsap.to(obj, {
            v: target, duration: 1.2, ease: 'power2.out',
            onUpdate: function () { el.textContent = String(Math.round(obj.v)); },
            onComplete: function () { el.textContent = String(target); }
          });
        }
      });
      return function () { st.kill(); if (tween) tween.kill(); el.textContent = String(target); };
    });
  });

  if (ST) window.addEventListener('load', function () { ST.refresh(); });
})();
