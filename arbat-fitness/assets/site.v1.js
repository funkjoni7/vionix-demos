(function () {
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); };

  /* Kopfleiste, Fortschritt, mobile Leiste */
  var hdr = $('.hdr'), bar = $('.hdr__bar'), top = $('[data-top]');
  var mbar = $('[data-mbar]'), hero = $('.hero'), contact = $('#contact');
  function onScroll() {
    var y = window.pageYOffset;
    if (hdr) hdr.classList.toggle('is-small', y > 40);
    var h = doc.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    if (top) top.classList.toggle('is-on', y > window.innerHeight * 2);
    if (mbar) {
      var pastHero = y > (hero ? hero.offsetHeight - 60 : 0);
      var atContact = contact ? contact.getBoundingClientRect().top < window.innerHeight * 0.9 : false;
      var on = pastHero && !atContact;
      mbar.classList.toggle('is-on', on);
      document.body.classList.toggle('body--bar', on);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
  if (top) top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' }); });

  /* Mobiles Menü */
  var burger = $('[data-burger]'), nav = $('[data-nav]'), closeNav = $('[data-close-nav]');
  function setNav(open) {
    if (!nav || !burger) return;
    nav.classList.toggle('is-open', open);
    doc.classList.toggle('is-locked', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    if (open) { if (closeNav) closeNav.focus(); }
    else burger.focus();
  }
  if (burger && nav) {
    burger.addEventListener('click', function () { setNav(!nav.classList.contains('is-open')); });
    if (closeNav) closeNav.addEventListener('click', function () { setNav(false); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
    document.addEventListener('keydown', function (e) {
      if (!nav.classList.contains('is-open')) return;
      if (e.key === 'Escape') { setNav(false); return; }
      if (e.key !== 'Tab') return;
      var f = $$('a, button', nav).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* Dropdown «Клубы» */
  var drop = $('[data-drop]');
  if (drop) {
    document.addEventListener('click', function (e) { if (!drop.contains(e.target)) drop.removeAttribute('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') drop.removeAttribute('open'); });
    drop.addEventListener('click', function (e) { if (e.target.closest('a')) drop.removeAttribute('open'); });
  }

  /* Einblendungen */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* Zahlen-Band der Hauptseite zählt einmal hoch */
  var counts = $$('[data-count]');
  if (counts.length) {
    var setCount = function (el, value) {
      el.textContent = el.dataset.plain === '1' ? String(value) : fmt(value);
    };
    var animCount = function (el) {
      var target = Number(el.dataset.count);
      var start = performance.now(), dur = 1200;
      var step = function (now) {
        var t = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        setCount(el, Math.round(target * eased));
        if (t < 1) requestAnimationFrame(step); else setCount(el, target);
      };
      requestAnimationFrame(step);
    };
    if ('IntersectionObserver' in window && !reduce.matches) {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { animCount(en.target); cio.unobserve(en.target); } });
      }, { threshold: 0.5 });
      counts.forEach(function (el) { cio.observe(el); });
    }
  }

  /* Foto-Lightbox der Hauptseite */
  var photos = $$('[data-photo]'), lb = $('#lightbox');
  if (photos.length && lb) {
    var lbImg = lb.querySelector('[data-lb-img]'), lbCap = lb.querySelector('[data-lb-cap]'), lbCount = lb.querySelector('[data-lb-count]');
    var lbIndex = 0, lbOpener = null;
    var showPhoto = function (i) {
      lbIndex = (i + photos.length) % photos.length;
      var b = photos[lbIndex];
      var inner = b.querySelector('img');
      lbImg.src = b.dataset.full;
      lbImg.alt = inner ? inner.alt : '';
      if (lbCap) lbCap.textContent = b.dataset.caption || '';
      if (lbCount) lbCount.textContent = (lbIndex + 1) + ' / ' + photos.length;
    };
    photos.forEach(function (b, i) {
      b.addEventListener('click', function () {
        lbOpener = b;
        if (!lb.open) lb.showModal();
        showPhoto(i);
        var c = lb.querySelector('[data-lb-close]');
        if (c) c.focus();
      });
    });
    var closeLb = function () { if (lb.open) lb.close(); };
    var lbClose = lb.querySelector('[data-lb-close]'), lbPrev = lb.querySelector('[data-lb-prev]'), lbNext = lb.querySelector('[data-lb-next]');
    if (lbClose) lbClose.addEventListener('click', closeLb);
    if (lbPrev) lbPrev.addEventListener('click', function () { showPhoto(lbIndex - 1); });
    if (lbNext) lbNext.addEventListener('click', function () { showPhoto(lbIndex + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    lb.addEventListener('cancel', function (e) { e.preventDefault(); closeLb(); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); showPhoto(lbIndex + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); showPhoto(lbIndex - 1); }
      else if (e.key === 'Escape') { e.preventDefault(); closeLb(); }
    });
    lb.addEventListener('close', function () { if (lbOpener) lbOpener.focus(); });
  }

  /* Kursplan (Beispiel) */
  var dayBtns = $$('[data-day]'), panels = $$('.sched-day');
  var daysWrap = $('[data-days]'), todayLine = $('[data-today]');
  var chips = $$('[data-filter]'), empty = $('[data-empty]');
  var filter = 'all', activeWd = 1, selectedIdx = 0;
  var df = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  var dfShort = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' });
  var today = new Date();

  function dayDate(i) { return new Date(today.getFullYear(), today.getMonth(), today.getDate() + i); }
  function wdOf(d) { var w = d.getDay(); return w === 0 ? 7 : w; }
  function selectedDateLabel() { return df.format(dayDate(selectedIdx)); }

  if (dayBtns.length) {
    dayBtns.forEach(function (b, i) {
      var d = dayDate(i);
      var short = dfShort.format(d).replace('.', '');
      b.dataset.wd = String(wdOf(d));
      b.querySelector('.day__wd').textContent = short.charAt(0).toUpperCase() + short.slice(1);
      b.querySelector('.day__d').textContent = String(d.getDate());
      b.setAttribute('aria-label', df.format(d));
      if (i === 0) { b.classList.add('is-today'); b.setAttribute('aria-current', 'date'); }
    });

    var applyFilter = function () {
      var visible = 0;
      panels.forEach(function (p) {
        $$('.lesson', p).forEach(function (li) {
          var tags = (li.dataset.tags || '').split(' ');
          var show = filter === 'all' || tags.indexOf(filter) !== -1;
          li.hidden = !show;
          if (show && p.dataset.wd === String(activeWd)) visible++;
        });
      });
      if (empty) empty.hidden = visible > 0;
    };

    var selectDay = function (idx) {
      var btn = dayBtns[idx];
      if (!btn) return;
      selectedIdx = idx;
      activeWd = Number(btn.dataset.wd);
      dayBtns.forEach(function (b) { b.classList.toggle('is-on', b === btn); });
      panels.forEach(function (p) { p.classList.toggle('is-on', p.dataset.wd === String(activeWd)); });
      if (daysWrap) daysWrap.style.setProperty('--i', String(idx));
      if (todayLine) todayLine.innerHTML = (idx === 0 ? '<b>Сегодня, </b>' : '<b>Выбрано: </b>') + df.format(dayDate(idx));
      applyFilter();
    };

    var setFilter = function (f) {
      filter = f;
      chips.forEach(function (c) {
        var on = c.dataset.filter === f;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      applyFilter();
    };

    dayBtns.forEach(function (b, i) { b.addEventListener('click', function () { selectDay(i); }); });
    chips.forEach(function (c) { c.addEventListener('click', function () { setFilter(c.dataset.filter); }); });
    selectDay(0);
  }

  /* Kartenwähler (Signatur-Moment) */
  var terms = $$('[data-term]');
  var cardvis = $('[data-cardvis]');
  var cardTerm = $('[data-card-term]'), cardPrice = $('[data-card-price]'), cardMonth = $('[data-card-month]');
  var cardCta = $('[data-cardcta]');
  var cardState = { months: 6, price: 16900, label: '6 месяцев' };

  function perMonth(price, months) { return Math.round(price / months); }
  function monthText(price, months) {
    var pm = perMonth(price, months);
    var exact = price % months === 0;
    return (exact ? '' : '≈ ') + fmt(pm) + '\u00a0₽ в месяц';
  }

  function countTo(el, from, to, suffix) {
    if (reduce.matches || from === to) { el.textContent = suffix; return; }
    var start = performance.now(), dur = 420;
    function step(now) {
      var t = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      var val = Math.round(from + (to - from) * eased);
      el.textContent = (suffix.indexOf('≈') === 0 ? '≈ ' : '') + fmt(val) + '\u00a0₽ в месяц';
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function renderCard(animate) {
    if (!cardTerm) return;
    var prev = perMonth(cardState.price, cardState.months);
    cardTerm.textContent = cardState.label;
    cardPrice.textContent = fmt(cardState.price) + '\u00a0₽';
    var txt = monthText(cardState.price, cardState.months);
    if (animate) {
      if (cardvis) {
        cardvis.classList.add('is-swap');
        window.setTimeout(function () { cardvis.classList.remove('is-swap'); }, 240);
      }
      countTo(cardMonth, prev, perMonth(cardState.price, cardState.months), txt);
    } else {
      cardMonth.textContent = txt;
    }
  }

  terms.forEach(function (t) {
    t.addEventListener('click', function () {
      if (t.classList.contains('is-on')) return;
      cardState = { months: Number(t.dataset.months), price: Number(t.dataset.price), label: t.dataset.label };
      terms.forEach(function (o) {
        var on = o === t;
        o.classList.toggle('is-on', on);
        o.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      renderCard(true);
    });
  });
  if (terms.length) renderCard(false);

  /* Dialog (Demo) — Ausgabefelder nur innerhalb des Dialogs suchen */
  var dlg = $('#book');
  var courseEl = dlg ? dlg.querySelector('[data-out-course]') : null;
  var whenEl = dlg ? dlg.querySelector('[data-out-when]') : null;
  var whoEl = dlg ? dlg.querySelector('[data-out-who]') : null;
  var okBox = $('[data-ok]'), confirmBtn = $('[data-confirm]'), closeBtn = $('[data-close-book]');
  var lastOpener = null;

  function openBook(btn, data) {
    if (!dlg || !dlg.showModal || !courseEl) return;
    lastOpener = btn || null;
    if (!dlg.open) dlg.showModal();
    okBox.hidden = true;
    if (confirmBtn) confirmBtn.hidden = false;
    courseEl.textContent = data.title;
    whenEl.textContent = data.when;
    whoEl.textContent = data.who;
    window.setTimeout(function () { if (confirmBtn) confirmBtn.focus(); }, 60);
  }

  $$('[data-book]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var data;
      if (b.hasAttribute('data-cardcta')) {
        data = {
          title: 'Клубная карта на ' + cardState.label,
          when: fmt(cardState.price) + '\u00a0₽ · ' + monthText(cardState.price, cardState.months),
          who: 'Ростов-на-Дону, 45-я Линия, 5А/88'
        };
      } else if (b.dataset.bookTitle) {
        var when = b.dataset.bookWhen;
        if (b.dataset.bookTime) when = selectedDateLabel() + ' · ' + b.dataset.bookTime;
        data = { title: b.dataset.bookTitle, when: when || '', who: b.dataset.bookWho || '' };
      } else {
        data = { title: 'Заявка', when: 'Уточните удобное время', who: 'Администратор клуба свяжется с вами' };
      }
      openBook(b, data);
    });
  });

  function closeBook() {
    if (!dlg || !dlg.open) return;
    dlg.close();
    if (lastOpener) lastOpener.focus();
  }
  if (closeBtn) closeBtn.addEventListener('click', closeBook);
  if (dlg) {
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeBook(); });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); closeBook(); });
  }
  if (confirmBtn) confirmBtn.addEventListener('click', function () {
    okBox.hidden = false;
    confirmBtn.hidden = true;
    okBox.scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
  });

  /* Anker mit weichem Scrollen */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    var target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  });
})();
