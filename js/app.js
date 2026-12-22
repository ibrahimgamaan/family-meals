/* واجهة التطبيق. كل ما يُدخله المستخدم يبقى في هذا الجهاز (localStorage). */
(function () {
  var KEY = 'family-meals', P = PLAN, D = DATA.D, view = document.getElementById('view'), sheet = document.getElementById('sheet'), tabs = document.getElementById('tabs');
  var today = function () { return P.iso(new Date()); };
  function fresh() { return { start: today(), shift: 0, swaps: {}, bought: {}, weight: { start: '', target: '', height: '', log: [] } }; }
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && /^\d{4}-\d\d-\d\d$/.test(s.start)) return Object.assign(fresh(), s); } catch (e) { /* تخزين غير متاح */ } return null; }
  var saved = true;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); saved = true; } catch (e) { saved = false; } }
  var st = load(); if (!st) { st = fresh(); save(); }

  var fmt = function (o) { var f = new Intl.DateTimeFormat('ar-u-nu-latn-ca-gregory', o); return function (d) { return f.format(d); }; };
  var wd = fmt({ weekday: 'long' }), dm = fmt({ day: 'numeric', month: 'long' }), full = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
  var idxToday = function () { return P.diff(new Date(), P.parse(st.start)); };
  var clamp = function (i) { return Math.max(0, Math.min(P.DAYS - 1, i)); };
  var tab = 'day', cur = clamp(idxToday()), wk = Math.floor(cur / 7), editing = null;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var WHO = { mom: 'الأم', dad: 'الأب', kid: 'الطفل' };
  var icon = function (p) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; };
  var TABS = [['day', 'اليوم', '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>'], ['month', 'الشهر', '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'], ['shop', 'المشتريات', '<path d="M4 9h16l-1.6 10a2 2 0 0 1-2 1.7H7.600a2 2 0 0 1-2-1.700zM8 9l4-6 4 6"/>'], ['weight', 'الوزن', '<path d="M4 19l5-6 4 3 7-9M15 7h5v5"/>']];

  function days(n) { return n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n < 11 ? n + ' أيام' : n + ' يومًا'; }
  function time(m) { return !m ? '' : m < 60 ? m + (m < 11 ? ' دقائق' : ' دقيقة') : m === 60 ? 'ساعة' : m === 120 ? 'ساعتان' : m === 180 ? '3 ساعات' : (m < 120 ? 'ساعة' : 'ساعتان') + ' و' + (m % 60) + (m % 60 < 11 ? ' دقائق' : ' دقيقة'); }
  function fx(m) { return m.id === 'falafel' || m.id === 'out_broast' ? 'مقلي' : 'مخبوز'; }
  function tags(m) { var a = []; if (m.min) a.push('التحضير ' + time(m.min)); if (m.out) a.push('من المطعم'); if (m.fx) a.push(fx(m)); if (m.red) a.push('لحم أحمر'); return a; }
  function whoList(m, ids) { return '<dl class="who">' + ids.map(function (w) { return '<div><dt>' + WHO[w] + '</dt><dd>' + P.portion(m, w) + '</dd></div>'; }).join('') + '</dl>'; }
  function meal(d, slot, title, ids) {
    var m = d[slot];
    return '<section class="meal"><header><div><p class="small soft">' + title + '</p><button data-recipe="' + slot + '">' + m.name + '</button></div><button data-swap="' + slot + '" aria-label="تبديل ' + m.name + '">تبديل</button></header>' + whoList(m, ids) + '</section>';
  }

  var V = {
    day: function () {
      var d = P.day(st, cur), m = d.main, n = idxToday(), msg = '';
      if (n < 0) msg = '<p class="note">تبدأ الخطة بعد ' + days(-n) + '. هذه معاينة.</p>';
      if (n >= P.DAYS) msg = '<div class="note"><p>اكتمل الشهر. الشهر الجديد يعيد ترتيب الأسابيع ويبدأ من اليوم.</p><button class="main" data-new>ابدأ شهرًا جديدًا</button></div>';
      return '<div class="hero band"><div class="in"><div class="nav"><button data-go="-1" aria-label="اليوم السابق"' + (cur ? '' : ' disabled') + '>' + icon('<path d="M9 5l7 7-7 7"/>') + '</button><p><b>' + full(d.date) + '</b>' + (cur === n ? 'اليوم ' : 'يوم ') + (cur + 1) + ' من ' + P.DAYS + '</p><button data-go="1" aria-label="اليوم التالي"' + (cur < P.DAYS - 1 ? '' : ' disabled') + '>' + icon('<path d="M15 5l-7 7 7 7"/>') + '</button></div>' +
        '<div class="cols"><div class="pic">' + ART(m.art) + '</div><div class="txt"><p>' + (d.friday ? 'غداء الجمعة العائلي' : 'الوجبة الأساسية بعد الدوام') + '</p><h1>' + m.name + '</h1><p>مع ' + m.side + '</p><p class="tags">' + tags(m).map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</p><div class="acts"><button class="main" data-recipe="main">' + (m.out ? 'ماذا نطلب؟' : 'طريقة التحضير') + '</button><button class="line" data-swap="main">تبديل الوجبة</button></div>' + (cur !== n && n >= 0 && n < P.DAYS ? '<button class="today" data-today>العودة إلى اليوم</button>' : '') + '</div></div></div></div>' +
        '<div class="band"><div class="in">' + msg + '<div class="day"><section><h2>حصة كل شخص من الوجبة الأساسية</h2>' + whoList(m, ['mom', 'dad', 'kid']) + '</section><div class="meals">' +
        meal(d, 'b', d.friday ? 'فطور الجمعة للعائلة' : 'فطور الأم والطفل', d.friday ? ['mom', 'dad', 'kid'] : ['mom', 'kid']) +
        (d.friday ? '' : meal(d, 'x', 'غداء الطفل', ['kid'])) + meal(d, 's', 'سناك العصر', ['mom', 'kid']) + (d.friday ? meal(d, 'x', 'عشاء خفيف', ['mom', 'dad', 'kid']) : '') +
        '</div></div></div></div>';
    },
    month: function () {
      var n = idxToday(), h = '';
      for (var w = 0; w < P.WEEKS; w++) {
        var c = P.count(st, w);
        h += '<section class="week"><h2>الأسبوع ' + (w + 1) + '</h2><p class="small soft">مطعم: ' + c.out + '، مقلي أو مخبوز: ' + c.fx + '، لحم أحمر: ' + c.red + '</p><ol>' + P.range(w).map(function (i) {
          var d = P.day(st, i), t = [], bake = P.SLOTS.some(function (s) { return d[s].fx; });
          if (d.main.out) t.push('مطعم'); if (bake) t.push(d.main.fx ? fx(d.main) : 'فطور مخبوز');
          return '<li class="' + (i === n ? 'now' : i < n ? 'past' : '') + '"><button data-day="' + i + '"><span class="d"><b>' + wd(d.date) + '</b>' + dm(d.date) + '</span><span class="n">' + d.main.name + '</span><span class="t">' + t.join('<br>') + '</span></button></li>';
        }).join('') + '</ol></section>';
      }
      return '<div class="band"><div class="in"><h1>خطة الشهر</h1><p class="soft">من ' + dm(P.parse(st.start)) + ' إلى ' + dm(P.addDays(P.parse(st.start), P.DAYS - 1)) + '. اضغط على أي يوم لفتحه.</p><form class="set" data-form="start"><label for="start">تاريخ البداية<input id="start" type="date" required value="' + st.start + '"></label><button class="line">تغيير البداية</button></form><div class="weeks">' + h + '</div></div></div>';
    },
    shop: function () {
      var g = P.shopping(st, wk), got = st.bought[wk] || {}, all = 0, done = 0, r = P.range(wk);
      var body = g.map(function (c) {
        return '<section><h2>' + c.name + '</h2>' + c.items.map(function (x) {
          all++; var on = got[x.k] === x.q; if (on) done++;
          return '<label for="g-' + x.k + '"><input type="checkbox" id="g-' + x.k + '" data-buy="' + x.k + '" data-q="' + x.q + '"' + (on ? ' checked' : '') + '><span>' + x.name + '</span><span class="soft">' + P.qty(x.q, x.unit) + '</span></label>';
        }).join('') + '</section>';
      }).join('');
      var chips = ''; for (var w = 0; w < P.WEEKS; w++) chips += '<button data-week="' + w + '" aria-pressed="' + (w === wk) + '">الأسبوع ' + (w + 1) + '</button>';
      return '<div class="band"><div class="in"><h1>مشتريات الأسبوع</h1><p class="soft">من ' + full(P.day(st, r[0]).date) + ' إلى ' + full(P.day(st, r[r.length - 1]).date) + '. الكميات تقريبية لشخصين بالغين وطفل.</p><div class="chips">' + chips + '</div><p id="cnt" style="margin-top:16px">' + done + ' من ' + all + '</p><div class="bar"><i id="bar" style="width:' + done / all * 100 + '%"></i></div><div class="shop">' + body + '</div></div></div>';
    },
    weight: function () {
      var w = st.weight, log = w.log, last = log.length ? log[log.length - 1].kg : +w.start || 0, tg = +w.target || 0, warn = [], h = '';
      var min = w.height ? P.minHealthy(+w.height) : 0, pc = P.pace(log);
      if (min && tg && tg < min) warn.push('الهدف ' + tg + ' كيلو أقل من الحد الأدنى الصحي لهذا الطول، وهو ' + min + ' كيلو تقريبًا. الأفضل رفع الهدف أو مراجعة أخصائية تغذية.');
      if (min && last && last < min) warn.push('الوزن الحالي أقل من الحد الأدنى الصحي لهذا الطول. أوقفي إنقاص الوزن وراجعي الطبيبة.');
      if (pc !== null && pc > 0.5) warn.push('النزول أسرع من نصف كيلو في الأسبوع. زيدي حصة البروتين أو الرز قليلًا.');
      if (last && tg) {
        if (last <= tg) h = '<p class="big">تم الهدف</p><p>الآن وقت التثبيت: زيدي حصص الرز والخبز تدريجيًا.</p>';
        else { var left = +(last - tg).toFixed(1), mo = Math.max(1, Math.round(left / 0.25 / 4.35)); h = '<p class="soft">المتبقي للهدف</p><p class="big">' + left + ' كيلو</p><p>بمعدل ربع كيلو في الأسبوع يحتاج نحو ' + (mo === 1 ? 'شهر واحد' : mo === 2 ? 'شهرين' : mo < 11 ? mo + ' أشهر' : mo + ' شهرًا') + '. هذا معدل آمن ويحافظ على العضلات.</p>'; }
      } else h = '<p class="note">أدخلي الوزن الحالي والهدف أولًا، ثم سجّلي الوزن مرة كل أسبوع في نفس اليوم صباحًا.</p>';
      var f = function (id, l, v, a) { return '<label for="' + id + '">' + l + '<input id="' + id + '" name="' + id + '" inputmode="decimal" type="number" ' + a + ' value="' + esc(v) + '"></label>'; };
      return '<div class="band"><div class="in"><h1>متابعة وزن الأم</h1><p class="soft">البيانات محفوظة في هذا الجهاز فقط.</p>' + (saved ? '' : '<p class="warn">المتصفح يمنع الحفظ، وستضيع البيانات عند إغلاق الصفحة.</p>') + '<div class="two"><section style="display:grid;gap:16px;align-content:start">' + h + warn.map(function (x) { return '<p class="warn" role="alert">' + x + '</p>'; }).join('') +
        '<form class="form" data-form="log"><label for="wd">التاريخ<input id="wd" name="wd" type="date" required max="' + today() + '" value="' + today() + '"></label>' + f('wk', 'الوزن بالكيلو', '', 'required step="0.1" min="30" max="250"') + '<button class="main">سجّل الوزن</button></form>' +
        '<form class="form" data-form="goal">' + f('ws', 'وزن البداية', w.start, 'required step="0.1" min="30" max="250"') + f('wt', 'الهدف', w.target, 'required step="0.1" min="30" max="250"') + f('wh', 'الطول بالسنتيمتر', w.height, 'step="1" min="120" max="210"') + '<button class="line">حفظ الهدف</button></form></section>' +
        '<section>' + (log.length > 1 ? '<h2>الوزن بالكيلو</h2><div class="chart" id="chart"></div>' : '') + (log.length ? '<h2 style="margin:20px 0 8px">القياسات</h2><ul class="log">' + log.map(function (x, i) { return '<li><span>' + full(P.parse(x.d)) + '</span><b>' + x.kg + ' كيلو</b><button data-del="' + i + '" aria-label="حذف قياس ' + dm(P.parse(x.d)) + '">حذف</button></li>'; }).reverse().join('') + '</ul>' : '<p class="soft">سيظهر الرسم البياني بعد تسجيل قياسين.</p>') +
        '</section></div><p class="note small" style="margin-top:28px">الخطة إرشادية ولا تغني عن أخصائية تغذية. عند دوخة أو تعب مستمر أو انقطاع الدورة، أوقفي إنقاص الوزن وراجعي الطبيبة.</p></div></div>';
    }
  };

  function chart() {
    var el = document.getElementById('chart'); if (!el) return;
    var log = st.weight.log, tg = +st.weight.target || 0, W = el.clientWidth, H = 240, L = 40, R = 14, T = 34, B = 28;
    var x0 = P.parse(log[0].d), span = Math.max(1, P.diff(P.parse(log[log.length - 1].d), x0)), v = log.map(function (p) { return p.kg; }); if (tg) v.push(tg);
    var lo = Math.floor(Math.min.apply(0, v) - .5), hi = Math.ceil(Math.max.apply(0, v) + .5), step = Math.max(1, Math.ceil((hi - lo) / 4)), g = '';
    var X = function (p) { return L + P.diff(P.parse(p.d), x0) / span * (W - L - R); }, Y = function (k) { return T + (hi - k) / (hi - lo) * (H - T - B); };
    for (var k = lo; k <= hi; k += step) g += '<path d="M' + L + ' ' + Y(k) + 'H' + (W - R) + '" stroke="var(--line)"/><text x="' + (L - 8) + '" y="' + (Y(k) + 4) + '" direction="ltr" text-anchor="end">' + k + '</text>';
    if (tg) g += '<path d="M' + L + ' ' + Y(tg) + 'H' + (W - R) + '" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 6"/><text x="' + (L + 6) + '" y="' + (Y(tg) - 8) + '" direction="ltr" text-anchor="start">الهدف</text>';
    g += '<path d="M' + log.map(function (p) { return X(p).toFixed(1) + ' ' + Y(p.kg).toFixed(1); }).join('L') + '" fill="none" stroke="var(--mark)" stroke-width="2.500" stroke-linejoin="round"/>' + log.map(function (p) { return '<circle cx="' + X(p) + '" cy="' + Y(p.kg) + '" r="5" fill="var(--mark)" stroke="var(--bg)" stroke-width="2"/>'; }).join('');
    g += '<text x="' + L + '" y="' + (H - 4) + '" direction="rtl" text-anchor="end">' + dm(x0) + '</text><text x="' + (W - R) + '" y="' + (H - 4) + '" direction="rtl" text-anchor="start">' + dm(P.parse(log[log.length - 1].d)) + '</text>';
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="رسم الوزن، والأرقام في قائمة القياسات">' + g + '</svg>';
    el.onpointermove = el.onpointerdown = function (e) {
      var x = e.clientX - el.getBoundingClientRect().left, p = log.reduce(function (a, b) { return Math.abs(X(b) - x) < Math.abs(X(a) - x) ? b : a; }), t = el.querySelector('.tip') || el.appendChild(document.createElement('div'));
      t.className = 'tip'; t.textContent = dm(P.parse(p.d)) + ': ' + p.kg + ' كيلو'; t.style.left = Math.max(70, Math.min(W - 70, X(p))) + 'px';
    };
    el.onpointerleave = function () { var t = el.querySelector('.tip'); if (t) t.remove(); };
  }

  function render(top) {
    tabs.innerHTML = TABS.map(function (t) { return '<button data-tab="' + t[0] + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + icon(t[2]) + t[1] + '</button>'; }).join('');
    view.innerHTML = V[tab](); if (tab === 'weight') chart(); if (top) scrollTo(0, 0);
  }
  function open(title, body) { sheet.innerHTML = '<div class="sheet"><header><h2 id="sheet-t">' + title + '</h2><button class="line" data-close>إغلاق</button></header>' + body + '</div>'; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
  function recipe(slot) {
    var d = P.day(st, cur), m = d[slot], ing = P.ings(m), fam = m.t === 'm' || m.t === 'n' || m.all ? 'الكميات للعائلة' : m.t === 'k' ? 'الكميات للطفل' : 'الكميات للأم والطفل';
    open(m.name, '<p class="tags soft">' + tags(m).map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</p>' + (ing.length ? '<div><h3>' + (m.out ? 'من البيت' : 'المكونات') + '</h3><p class="small soft">' + fam + '</p><ul class="ing">' + ing.map(function (g) { return '<li>' + g.name + (g.q ? '، ' + P.qty(g.q, g.unit) : '') + '</li>'; }).join('') + '</ul></div>' : '') +
      (m.steps ? '<div><h3>' + (m.out ? 'عند الطلب' : 'الخطوات') + '</h3><ol>' + m.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol></div>' : '<div><h3>التقديم</h3>' + whoList(m, ['mom', 'kid']) + '</div>'));
  }
  function swap(slot) {
    editing = slot; var d = P.day(st, cur);
    open('بدّل ' + d[slot].name, (d.swapped[slot] ? '<button class="line" data-undo>ارجع إلى وجبة الخطة الأصلية</button>' : '') + '<div class="opts">' + P.options(st, cur, slot).map(function (o) { return '<button data-pick="' + o.m.id + '"' + (o.why ? ' disabled' : '') + '><b>' + o.m.name + '</b><span class="small soft">' + (o.why || [o.m.p].concat(tags(o.m)).filter(Boolean).join('، ')) + '</span></button>'; }).join('') + '</div>');
  }
  function restart(start, shift) { st.start = start; st.shift = shift; st.swaps = {}; st.bought = {}; save(); cur = clamp(idxToday()); wk = Math.floor(cur / 7); }

  document.addEventListener('click', function (e) {
    if (e.target === sheet) return sheet.close();
    var b = e.target.closest('button'); if (!b) return; var s = b.dataset;
    if (s.tab) { tab = s.tab; render(true); }
    else if (s.go) { cur = clamp(cur + +s.go); render(); var f = view.querySelector('[data-go="' + s.go + '"]'); if (f && !f.disabled) f.focus({ preventScroll: true }); }
    else if ('today' in s) { cur = clamp(idxToday()); render(true); }
    else if (s.day) { cur = +s.day; tab = 'day'; render(true); }
    else if (s.week) { wk = +s.week; render(); }
    else if (s.recipe) recipe(s.recipe);
    else if (s.swap) swap(s.swap);
    else if (s.pick) { st.swaps[cur + ':' + editing] = s.pick; save(); sheet.close(); render(); }
    else if ('undo' in s) {
      // الرجوع للأصل قد يكسر حدًا أسبوعيًا إذا تبدّل يوم آخر بعده
      var t = Object.assign({}, st, { swaps: Object.assign({}, st.swaps) }); delete t.swaps[cur + ':' + editing];
      var why = P.blocked(t, cur, editing, P.day(t, cur)[editing].id);
      if (why) { b.disabled = true; b.textContent = 'لا يمكن الرجوع: ' + why; } else { st.swaps = t.swaps; save(); sheet.close(); render(); }
    }
    else if ('close' in s) sheet.close();
    else if ('new' in s) { restart(today(), (st.shift || 0) + 1); render(true); }
    else if (s.del) { st.weight.log.splice(+s.del, 1); save(); render(); }
  });
  view.addEventListener('change', function (e) {
    var k = e.target.dataset.buy; if (!k) return;
    var g = st.bought[wk] = st.bought[wk] || {}; if (e.target.checked) g[k] = +e.target.dataset.q; else delete g[k]; save();
    var all = view.querySelectorAll('[data-buy]').length, done = view.querySelectorAll('[data-buy]:checked').length;
    document.getElementById('cnt').textContent = done + ' من ' + all; document.getElementById('bar').style.width = done / all * 100 + '%';
  });
  view.addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, w = st.weight, v = function (id) { return f.elements[id].value; };
    if (f.dataset.form === 'start') {
      if (v('start') === st.start) return;
      if ((Object.keys(st.swaps).length || Object.keys(st.bought).length) && !confirm('تغيير البداية يمسح تبديلات الوجبات وعلامات المشتريات. هل تريد المتابعة؟')) return;
      restart(v('start'), st.shift);
    } else if (f.dataset.form === 'goal') { w.start = +v('ws'); w.target = +v('wt'); w.height = v('wh') ? +v('wh') : ''; }
    else { w.log = w.log.filter(function (x) { return x.d !== v('wd'); }); w.log.push({ d: v('wd'), kg: +v('wk') }); w.log.sort(function (a, b) { return a.d < b.d ? -1 : 1; }); }
    save(); render();
  });
  var rw = innerWidth; addEventListener('resize', function () { if (innerWidth !== rw) { rw = innerWidth; if (tab === 'weight') chart(); } });
  // إذا بقي التطبيق مفتوحًا إلى اليوم التالي ينتقل لليوم الجديد
  var seen = today(); document.addEventListener('visibilitychange', function () { if (!document.hidden && today() !== seen) { seen = today(); cur = clamp(idxToday()); wk = Math.floor(cur / 7); if (!sheet.open && tab !== 'weight') render(); } });
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
