/* منطق الخطة: بدون واجهة حتى يمكن اختباره وحده. */
var PLAN = (function (DATA) {
  var D = DATA.D, DAYS = 30, SLOTS = ['main', 'b', 's', 'x'];
  function parse(s) { var a = s.split('-'); return new Date(+a[0], a[1] - 1, +a[2]); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function diff(a, b) { return Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate()) - new Date(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5); }

  // كل 7 أيام من تاريخ البداية تأخذ أسبوعًا كاملًا من الجدول، فتبقى الحدود الأسبوعية صحيحة مهما كان يوم البداية.
  function day(st, i) {
    var date = addDays(parse(st.start), i), dow = date.getDay(), week = Math.floor(i / 7);
    var row = DATA.PLAN[(week + (st.shift || 0)) % DATA.PLAN.length][dow], o = { i: i, date: date, dow: dow, week: week, friday: dow === 5, swapped: {} };
    SLOTS.forEach(function (s, n) {
      var sw = st.swaps && st.swaps[i + ':' + s];
      o[s] = D[sw] || D[row[n]]; if (D[sw]) o.swapped[s] = true;
    });
    return o;
  }
  function range(week) { var a = []; for (var i = week * 7; i < Math.min(DAYS, week * 7 + 7); i++) a.push(i); return a; }
  function count(st, week, skip) {
    var c = { fx: 0, out: 0, red: 0 };
    range(week).forEach(function (i) {
      var d = day(st, i);
      SLOTS.forEach(function (s) { if (skip === i + ':' + s) return; var m = d[s]; if (m.fx) c.fx++; if (m.out) c.out++; if (m.red) c.red++; });
    });
    return c;
  }
  // سبب منع البديل، أو نص فارغ إذا كان مناسبًا
  function blocked(st, i, slot, id) {
    var m = D[id], c = count(st, Math.floor(i / 7), i + ':' + slot), L = DATA.LIMITS, j, s;
    if (m.fx && c.fx >= L.fx) return 'يوجد مقلي أو مخبوز آخر هذا الأسبوع';
    if (m.out && c.out >= L.out) return 'توجد وجبة مطعم أخرى هذا الأسبوع';
    if (m.red && c.red >= L.red) return 'اللحم الأحمر وصل 3 مرات هذا الأسبوع';
    if (m.mo) for (j = 0; j < DAYS; j++) for (s = 0; s < 4; s++) if (!(j === i && SLOTS[s] === slot) && day(st, j)[SLOTS[s]].id === id) return 'مرة واحدة في الشهر، وهي موجودة في يوم آخر';
    if (slot === 'main') for (j = Math.max(0, i - 3); j <= Math.min(DAYS - 1, i + 3); j++) if (j !== i && day(st, j).main.id === id) return 'موجودة في يوم قريب';
    return '';
  }
  function options(st, i, slot) {
    var cur = day(st, i)[slot];
    return Object.keys(D).filter(function (k) { return D[k].t === cur.t && k !== cur.id; })
      .map(function (k) { return { m: D[k], why: blocked(st, i, slot, k) }; })
      .sort(function (a, b) { return (a.why ? 1 : 0) - (b.why ? 1 : 0); });
  }
  function ings(m) {
    return m.ing.split(' ').filter(Boolean).map(function (x) { var p = x.split(':'), g = DATA.ING[p[0]]; return { k: p[0], q: +p[1] || 0, name: g[0], unit: g[1], cat: g[2] }; });
  }
  var STEP = { 'غرام': 50, 'كيلو': 0.1, 'كوب': 0.5 };
  function up(q, unit) { var s = STEP[unit] || 1; return +(Math.ceil(q / s - 1e-6) * s).toFixed(2); }
  // صياغة الكمية بالعربية: نصف حبة، حبتان، 3 حبات، 11 حبة
  var FORMS = { 'حبة': ['حبتان', 'حبات'], 'حزمة': ['حزمتان', 'حزم'], 'فص': ['فصان', 'فصوص'], 'كوب': ['كوبان', 'أكواب'], 'علبة': ['علبتان', 'علب'], 'رغيف': ['رغيفان', 'أرغفة'], 'قرص': ['قرصان', 'أقراص'], 'ملعقة كبيرة': ['ملعقتان كبيرتان', 'ملاعق كبيرة'] };
  var PART = { 0.25: 'ربع', 0.5: 'نصف', 0.75: 'ثلاثة أرباع' };
  function qty(q, unit) {
    if (!unit) return '';
    var f = FORMS[unit]; if (!f) return q + ' ' + unit;
    var n = Math.floor(q), p = PART[+(q - n).toFixed(2)];
    if (!n) return p + ' ' + unit;
    return (n === 1 ? unit : n === 2 ? f[0] : n + ' ' + (n < 11 ? f[1] : unit)) + (p ? ' و' + p : '');
  }
  function shopping(st, week) {
    var t = {};
    range(week).forEach(function (i) { var d = day(st, i); SLOTS.forEach(function (s) { ings(d[s]).forEach(function (g) { (t[g.k] = t[g.k] || { k: g.k, name: g.name, unit: g.unit, cat: g.cat, q: 0 }).q += g.q; }); }); });
    return Object.keys(DATA.CATS).map(function (c) {
      return { cat: c, name: DATA.CATS[c], items: Object.keys(t).filter(function (k) { return t[k].cat === c; }).map(function (k) { t[k].q = up(t[k].q, t[k].unit); return t[k]; }) };
    }).filter(function (g) { return g.items.length; });
  }
  function portion(m, who) { return m[who] || (m.base && DATA.BASE[m.base][who]) || (who === 'dad' ? 'حصتك المعتادة.' : ''); }

  /* الوزن */
  function minHealthy(cm) { return Math.ceil(18.5 * cm * cm / 1000) / 10; }
  // معدل النزول بالكيلو في الأسبوع خلال آخر 4 أسابيع، أو null إذا كانت القياسات أقل من أسبوعين
  function pace(log) {
    if (log.length < 2) return null;
    var last = log[log.length - 1], from = null;
    for (var i = 0; i < log.length - 1; i++) if (diff(parse(last.d), parse(log[i].d)) <= 28) { from = log[i]; break; }
    if (!from) from = log[log.length - 2];
    var days = diff(parse(last.d), parse(from.d));
    return days < 14 ? null : (from.kg - last.kg) / (days / 7);
  }
  return { DAYS: DAYS, SLOTS: SLOTS, WEEKS: Math.ceil(DAYS / 7), parse: parse, iso: iso, addDays: addDays, diff: diff, day: day, range: range, count: count, blocked: blocked, options: options, ings: ings, shopping: shopping, qty: qty, portion: portion, minHealthy: minHealthy, pace: pace };
})(typeof DATA !== 'undefined' ? DATA : require('./data.js'));
if (typeof module !== 'undefined') module.exports = PLAN;
