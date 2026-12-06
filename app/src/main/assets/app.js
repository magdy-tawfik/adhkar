/* أذكار الصباح والمساء — منطق التطبيق */
(function () {
  'use strict';

  var DATA = window.ADHKAR;
  var RING_C = 207.35;   // progress ring circumference (r=33)
  var CARD_C = 188.5;    // card counter ring (r=30)
  var STORE_KEY = 'adhkar_state_v1';
  var bridge = window.App || null;

  var ICON = {
    quran: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H19"/></svg>',
    istighfar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5c3.6 4.2 5.6 7.2 5.6 9.7A5.6 5.6 0 0 1 12 18.8a5.6 5.6 0 0 1-5.6-5.6c0-2.5 2-5.5 5.6-9.7Z"/></svg>',
    salawat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5l2.2 5.2 5.6.5-4.3 3.7 1.3 5.5L12 15.6l-4.8 2.8 1.3-5.5L4.2 9.2l5.6-.5Z"/></svg>',
    tasbih: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="6" r="2.4"/><circle cx="6.4" cy="11" r="2.4"/><circle cx="17.6" cy="11" r="2.4"/><circle cx="8.4" cy="17.4" r="2.4"/><circle cx="15.6" cy="17.4" r="2.4"/></svg>',
    dua: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21c-1.7-1.6-2.6-3.6-2.6-6V9.2a1.6 1.6 0 0 1 3.2 0v3.2"/><path d="M16 21c1.7-1.6 2.6-3.6 2.6-6V9.2a1.6 1.6 0 0 0-3.2 0v3.2"/><path d="M8.6 12.4V6.2a1.6 1.6 0 0 1 3.2 0v5.4M15.4 12.4V6.2a1.6 1.6 0 0 0-3.2 0v5.4"/></svg>',
    hamd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2l1.7 4.4 4.4 1.7-4.4 1.7L12 15.4l-1.7-4.4L5.9 9.3l4.4-1.7Z"/><path d="M18.4 15.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z"/></svg>',
    dawn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18.5h18"/><path d="M6.5 18.5a5.5 5.5 0 0 1 11 0"/><path d="M12 3v3M5.6 7.6l2 2M18.4 7.6l-2 2"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2l7 2.6v5.4c0 4.3-2.9 7.5-7 9.2-4.1-1.7-7-4.9-7-9.2V5.8Z"/><path d="M9.2 12l2 2 3.6-3.8"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.2-7-9.2A4 4 0 0 1 12 8a4 4 0 0 1 7 2.8C19 15.8 12 20 12 20Z"/></svg>'
  };
  var TYPE_LABEL = {
    quran: 'آية', istighfar: 'استغفار', salawat: 'صلاة على النبي', tasbih: 'تسبيح',
    dua: 'دعاء', hamd: 'حمد', dawn: 'ذكر اليوم', shield: 'حفظ وعافية', heart: 'رضا وشكر'
  };
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  var CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 6 9 12 15 18"/></svg>';
  var STAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5l2.2 5.2 5.6.5-4.3 3.7 1.3 5.5L12 15.6l-4.8 2.8 1.3-5.5L4.2 9.2l5.6-.5Z"/></svg>';

  var $ = function (id) { return document.getElementById(id); };

  function closest(el, cls) {
    while (el && el !== document.body) {
      if (el.classList && el.classList.contains(cls)) return el;
      el = el.parentNode;
    }
    return null;
  }
  var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  // Numbers joined with a word or slash are laid out as separate inline-flex
  // items in RTL order, so the first number always sits on the right.
  function nums() {
    var out = '';
    for (var i = 0; i < arguments.length; i++) {
      var v = arguments[i];
      out += '<span' + (v === '/' || v === 'من' ? ' class="sep"' : '') + '>' + v + '</span>';
    }
    return '<span class="nums">' + out + '</span>';
  }

  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; });
  }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  /* ---------- state ---------- */
  var state = null;

  function defaults() {
    var h = new Date().getHours();
    return {
      day: todayKey(),
      tab: h >= 4 && h < 16 ? 'morning' : 'evening',
      theme: 'light',
      counts: {}
    };
  }

  function load() {
    var raw = null;
    try {
      if (bridge && bridge.loadState) raw = bridge.loadState();
      if (!raw) raw = window.localStorage.getItem(STORE_KEY);
    } catch (e) { raw = null; }
    var s = null;
    try { s = raw ? JSON.parse(raw) : null; } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || !s.counts) s = defaults();
    if (s.day !== todayKey()) { s.day = todayKey(); s.counts = {}; }
    if (s.tab !== 'morning' && s.tab !== 'evening') s.tab = defaults().tab;
    if (s.theme !== 'dark') s.theme = 'light';
    return s;
  }

  function save() {
    var raw = JSON.stringify(state);
    try {
      if (bridge && bridge.saveState) bridge.saveState(raw);
      window.localStorage.setItem(STORE_KEY, raw);
    } catch (e) { /* storage is best-effort */ }
  }

  function haptic() {
    try {
      if (bridge && bridge.haptic) bridge.haptic();
      else if (navigator.vibrate) navigator.vibrate(12);
    } catch (e) {}
  }

  /* ---------- dates ---------- */
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function hijriFallback(date) {
    // tabular Islamic calendar (Kuwaiti algorithm)
    var y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    var jd;
    if ((y > 1582) || (y === 1582 && m > 10) || (y === 1582 && m === 10 && d > 14)) {
      jd = Math.floor((1461 * (y + 4800 + Math.floor((m - 14) / 12))) / 4) +
           Math.floor((367 * (m - 2 - 12 * Math.floor((m - 14) / 12))) / 12) -
           Math.floor((3 * Math.floor((y + 4900 + Math.floor((m - 14) / 12)) / 100)) / 4) + d - 32075;
    } else {
      jd = 367 * y - Math.floor((7 * (y + 5001 + Math.floor((m - 9) / 7))) / 4) +
           Math.floor((275 * m) / 9) + d + 1729777;
    }
    var l = jd - 1948440 + 10632;
    var n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j = (Math.floor((10985 - l) / 5316)) * (Math.floor((50 * l) / 17719)) +
            (Math.floor(l / 5670)) * (Math.floor((43 * l) / 15238));
    l = l - (Math.floor((30 - j) / 15)) * (Math.floor((17719 * j) / 50)) -
        (Math.floor(j / 16)) * (Math.floor((15238 * j) / 43)) + 29;
    var im = Math.floor((24 * l) / 709);
    var id = l - Math.floor((709 * im) / 24);
    var iy = 30 * n + j - 30;
    return { d: id, m: im, y: iy };
  }

  var HIJRI_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];

  function hijriString(d) {
    try {
      var parts = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        day: 'numeric', month: 'long', year: 'numeric'
      }).format(d);
      return parts.replace(/\s*هـ\s*$/, ' هـ').replace('هـ', 'هـ');
    } catch (e) {
      var h = hijriFallback(d);
      return ar(h.d) + ' ' + HIJRI_MONTHS[h.m - 1] + ' ' + ar(h.y) + ' هـ';
    }
  }

  function gregString(d) {
    return ar(d.getDate()) + ' ' + AR_MONTHS[d.getMonth()] + ' ' + ar(d.getFullYear());
  }

  /* ---------- rendering ---------- */
  var listEl = $('list');
  var activeItem = null;
  var activeIndex = 0;

  function items() { return DATA[state.tab]; }

  function countOf(id) { return state.counts[id] || 0; }

  function isDone(item) { return countOf(item.id) >= item.repeat; }

  function doneIn(tab) {
    var arr = DATA[tab], n = 0;
    for (var i = 0; i < arr.length; i++) { if (countOf(arr[i].id) >= arr[i].repeat) n++; }
    return n;
  }

  function repeatLabel(n) {
    if (n === 1) return 'مرة واحدة';
    if (n === 2) return 'مرتان';
    if (n <= 10) return ar(n) + ' مرات';
    return ar(n) + ' مرة';
  }

  function renderList() {
    var arr = items();
    var html = '';
    var all = doneIn(state.tab) === arr.length;

    if (all) {
      html += '<div class="banner"><span class="medal">' + STAR + '</span>' +
        '<div><b>تمّ وِرد ' + (state.tab === 'morning' ? 'الصباح' : 'المساء') + '</b>' +
        '<span>تقبّل الله منك، وجعله في ميزان حسناتك</span></div></div>';
    }

    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      var cur = Math.min(countOf(it.id), it.repeat);
      var done = cur >= it.repeat;
      var remaining = it.repeat - cur;
      var prog = it.repeat === 1 ? (done ? 1 : 0) : cur / it.repeat;
      var off = CARD_C * (1 - prog);
      html += '<article class="card' + (done ? ' is-done' : '') + '" data-id="' + it.id + '"' +
        ' style="animation-delay:' + Math.min(i * 26, 320) + 'ms">' +
        '<div class="card-body">' +
        '<p class="zikr-text">' + it.text + '</p>' +
        '<div class="card-meta">' +
        '<span class="chip">' + ICON[it.type] + TYPE_LABEL[it.type] + '</span>' +
        '<span class="chip gold">×' + ar(it.repeat) + '</span>' +
        (done ? '<span class="done-tag">' + CHECK + 'تم</span>' : '<span class="more">التفاصيل' + CHEV + '</span>') +
        '</div></div>' +
        '<button class="count" data-count="' + it.id + '" aria-label="عدّ الذكر">' +
        '<svg class="track" viewBox="0 0 66 66"><circle class="t-bg" cx="33" cy="33" r="30"/>' +
        '<circle class="t-arc" cx="33" cy="33" r="30" style="stroke-dashoffset:' + off + '"/></svg>' +
        '<span class="t-fill"></span>' +
        '<span class="num">' + ar(remaining) + '</span>' +
        '<span class="check">' + CHECK + '</span>' +
        '</button></article>';
    }
    listEl.innerHTML = html;
    renderProgress();
  }

  function renderProgress() {
    var arr = items();
    var done = doneIn(state.tab);
    var total = arr.length;
    var pct = total ? done / total : 0;
    var full = done === total;

    $('ringArc').style.strokeDashoffset = RING_C * (1 - pct);
    $('ring').classList.toggle('is-full', full);
    $('barFill').style.width = (pct * 100).toFixed(1) + '%';
    $('barFill').parentNode.classList.toggle('is-full', full);
    $('pctLabel').textContent = ar(Math.round(pct * 100)) + '٪';
    $('doneCount').innerHTML = nums(ar(done), 'من', ar(total));
    $('progressWord').textContent = state.tab === 'morning' ? 'أذكار الصباح' : 'أذكار المساء';

    var sub;
    if (full) sub = 'تمّ وِرد ' + (state.tab === 'morning' ? 'الصباح' : 'المساء') + ' — تقبّل الله منك';
    else if (done === 0) sub = 'ابدأ بذكر واحد، والباقي هيجي معاك';
    else sub = 'فاضل ' + nums(ar(total - done)) + ' ذكر — كمّل وإنت في الطريق';
    $('progressSub').textContent = sub;

    $('cntM').innerHTML = nums(ar(doneIn('morning')), '/', ar(DATA.morning.length));
    $('cntE').innerHTML = nums(ar(doneIn('evening')), '/', ar(DATA.evening.length));
  }

  function renderHeader() {
    var morning = state.tab === 'morning';
    $('greetWord').textContent = morning ? 'صباح الخير' : 'مساء الخير';
    $('greetIcon').innerHTML = morning
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.6"/><path d="M12 3v1.8M12 19.2V21M5.2 5.2l1.3 1.3M17.5 17.5l1.3 1.3M3 12h1.8M19.2 12H21M5.2 18.8l1.3-1.3M17.5 6.5l1.3-1.3"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11Z"/></svg>';
    $('hijri').textContent = hijriString(new Date());
    $('greg').textContent = gregString(new Date());
    $('heroNote').textContent = state.tab === 'morning'
      ? 'تُقرأ بعد الفجر إلى شروق الشمس'
      : 'تُقرأ بعد العصر إلى المغرب';
    $('footNote').textContent = state.tab === 'morning' ? 'حفظ الله يومك' : 'حفظ الله ليلتك';
    $('themeBtn').innerHTML = state.theme === 'dark'
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  }

  function renderTabs() {
    var tabs = document.querySelector('.tabs');
    tabs.setAttribute('data-tab', state.tab);
    var btns = tabs.querySelectorAll('.tab');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('is-active', btns[i].getAttribute('data-tab') === state.tab);
    }
  }

  function renderAll() {
    renderTabs();
    renderHeader();
    renderList();
  }

  /* ---------- actions ---------- */
  function bump(id) {
    var it = null;
    for (var i = 0; i < items().length; i++) { if (items()[i].id === id) { it = items()[i]; break; } }
    if (!it) return;
    var cur = countOf(id);
    if (cur >= it.repeat) return;
    state.counts[id] = cur + 1;
    save();
    haptic();

    var card = listEl.querySelector('[data-id="' + id + '"]');
    if (card) {
      var now = state.counts[id];
      var done = now >= it.repeat;
      var prog = it.repeat === 1 ? (done ? 1 : 0) : now / it.repeat;
      card.querySelector('.t-arc').style.strokeDashoffset = CARD_C * (1 - prog);
      var num = card.querySelector('.num');
      if (num) num.textContent = ar(it.repeat - now);
      var btn = card.querySelector('.count');
      if (btn) { btn.classList.add('pop'); setTimeout(function () { btn.classList.remove('pop'); }, 180); }
      if (done) {
        card.classList.add('is-done');
        var meta = card.querySelector('.card-meta');
        var more = meta.querySelector('.more');
        if (more) more.outerHTML = '<span class="done-tag">' + CHECK + 'تم</span>';
      }
      renderProgress();
      if (doneIn(state.tab) === items().length) setTimeout(renderList, 380);
    } else {
      renderList();
    }
    if (activeItem && activeItem.id === id) updateSheetCount();
  }

  function openSheet(id) {
    var arr = items();
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].id === id) { activeItem = arr[i]; activeIndex = i; break; }
    }
    if (!activeItem) return;
    var it = activeItem;
    $('shChip').innerHTML = ICON[it.type] + TYPE_LABEL[it.type];
    $('shIdx').innerHTML = 'الذكر ' + nums(ar(it.n), 'من', ar(arr.length));
    $('shText').textContent = it.text;
    $('shMeta').innerHTML = '<span class="chip gold">تُقال ' + repeatLabel(it.repeat) + '</span>' +
      (it.repeat > 1 ? '<span class="chip">متبقي ' + nums(ar(Math.max(0, it.repeat - countOf(it.id)))) + '</span>' : '');
    var noteBox = $('shNote');
    if (it.note) { $('shNoteText').textContent = it.note; noteBox.classList.add('on'); }
    else noteBox.classList.remove('on');
    var fadlBox = $('shFadl');
    if (it.fadl) { $('shFadlText').textContent = it.fadl; fadlBox.classList.add('on'); }
    else fadlBox.classList.remove('on');
    updateSheetCount();
    $('overlay').classList.add('is-open');
    $('overlay').setAttribute('aria-hidden', 'false');
    $('shText').scrollTop = 0;
  }

  function updateSheetCount() {
    if (!activeItem) return;
    var btn = $('shCount');
    var rem = activeItem.repeat - countOf(activeItem.id);
    if (rem > 0) {
      btn.classList.remove('is-done');
      btn.innerHTML = activeItem.repeat > 1 ? 'عدّ · متبقي ' + nums(ar(rem)) : 'تمّ الذكر';
    } else {
      btn.classList.add('is-done');
      btn.textContent = 'تم إكمال الذكر';
    }
    var meta = $('shMeta');
    if (activeItem.repeat > 1 && meta) {
      var chips = meta.querySelectorAll('.chip');
      if (chips.length > 1) chips[1].innerHTML = 'متبقي ' + nums(ar(Math.max(0, rem)));
    }
  }

  function closeSheet() {
    $('overlay').classList.remove('is-open');
    $('overlay').setAttribute('aria-hidden', 'true');
    activeItem = null;
  }

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.classList.remove('on'); }, 1600);
  }

  function copyText(text) {
    try {
      if (bridge && bridge.copy) { bridge.copy(text); toast('تم نسخ الذكر'); return; }
    } catch (e) {}
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
        toast('تم نسخ الذكر');
        return;
      }
    } catch (e) {}
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('تم نسخ الذكر'); }
    catch (e) { toast('مش قادر أنسخ'); }
    document.body.removeChild(ta);
  }

  /* ---------- wiring ---------- */
  listEl.addEventListener('click', function (e) {
    var countBtn = closest(e.target, 'count');
    if (countBtn) {
      e.stopPropagation();
      bump(countBtn.getAttribute('data-count'));
      return;
    }
    var card = closest(e.target, 'card');
    if (card) openSheet(card.getAttribute('data-id'));
  });

  var tabs = document.querySelector('.tabs');
  tabs.addEventListener('click', function (e) {
    var btn = closest(e.target, 'tab');
    if (!btn) return;
    var t = btn.getAttribute('data-tab');
    if (t === state.tab) return;
    state.tab = t;
    save();
    renderAll();
    listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('themeBtn').addEventListener('click', function () {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    save();
    renderHeader();
    haptic();
  });

  $('resetBtn').addEventListener('click', function () {
    $('confirm').classList.add('is-open');
  });
  $('cfNo').addEventListener('click', function () {
    $('confirm').classList.remove('is-open');
  });
  $('cfYes').addEventListener('click', function () {
    items().forEach(function (it) { delete state.counts[it.id]; });
    save();
    $('confirm').classList.remove('is-open');
    renderAll();
    toast('تم التصفير');
    haptic();
  });
  $('confirm').addEventListener('click', function (e) {
    if (e.target === $('confirm')) $('confirm').classList.remove('is-open');
  });

  $('overlay').addEventListener('click', function (e) {
    if (e.target === $('overlay')) closeSheet();
  });
  $('copyBtn').addEventListener('click', function () {
    if (activeItem) copyText(activeItem.text);
  });
  $('shCount').addEventListener('click', function () {
    if (activeItem) bump(activeItem.id);
  });

  /* swipe-down to close the sheet */
  (function () {
    var sheet = $('sheet'), startY = 0, dy = 0, dragging = false;
    sheet.addEventListener('touchstart', function (e) {
      if ($('shText').scrollTop > 0) return;
      dragging = true; startY = e.touches[0].clientY; dy = 0;
      sheet.style.transition = 'none';
    }, { passive: true });
    sheet.addEventListener('touchmove', function (e) {
      if (!dragging) return;
      dy = Math.max(0, e.touches[0].clientY - startY);
      sheet.style.transform = 'translateY(' + dy + 'px)';
    }, { passive: true });
    sheet.addEventListener('touchend', function () {
      if (!dragging) return;
      dragging = false;
      sheet.style.transition = '';
      sheet.style.transform = '';
      if (dy > 90) closeSheet();
    });
  })();

  /* native back button: close sheet or confirm first */
  window.__handleBack = function () {
    if ($('confirm').classList.contains('is-open')) { $('confirm').classList.remove('is-open'); return true; }
    if ($('overlay').classList.contains('is-open')) { closeSheet(); return true; }
    return false;
  };

  /* ---------- boot ---------- */
  state = load();
  var forced = /[?&]t=(dark|light)/.exec(window.location.search);
  if (forced) state.theme = forced[1];
  var forcedTab = /[?&]tab=(morning|evening)/.exec(window.location.search);
  if (forcedTab) state.tab = forcedTab[1];
  document.documentElement.setAttribute('data-theme', state.theme);
  renderAll();
  save();
  var openId = /[?&]open=([a-z0-9]+)/.exec(window.location.search);
  if (openId) setTimeout(function () { openSheet(openId[1]); }, 60);
  document.body.classList.add('ready');
})();
