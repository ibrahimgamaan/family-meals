// التشغيل: node --test
const { test } = require('node:test');
const assert = require('node:assert');
const DATA = require('../js/data.js');
const P = require('../js/plan.js');
// سبعة أيام بداية مختلفة × خمسة ترتيبات للأسابيع
const states = [];
for (let s = 0; s < 7; s++) for (let shift = 0; shift < 5; shift++) states.push({ start: P.iso(new Date(2027, 0, 2 + s)), shift, swaps: {} });

test('كل طبق مكوناته معروفة وله حصص', () => {
  for (const m of Object.values(DATA.D)) {
    for (const g of m.ing.split(' ').filter(Boolean)) { const [k, q] = g.split(':'); assert.ok(DATA.ING[k], m.id + ' ' + k); assert.equal(!!q, !!DATA.ING[k][1], m.id + ' ' + k); }
    assert.ok(P.portion(m, 'kid'), m.id);
    if (m.t !== 'k') assert.ok(P.portion(m, 'mom'), m.id);
  }
});
test('الجدول يشير إلى أطباق موجودة وفي مكانها الصحيح', () => {
  DATA.PLAN.forEach((w) => { assert.equal(w.length, 7); w.forEach((r, dow) => ['m', 'b', 's', dow === 5 ? 'n' : 'k'].forEach((t, n) => assert.equal(DATA.D[r[n]]?.t, t, r[n]))); });
});
test('الحدود الأسبوعية والشهرية محفوظة لكل يوم بداية', () => {
  for (const st of states) {
    for (let w = 0; w < P.WEEKS; w++) { const c = P.count(st, w); assert.ok(c.fx <= 1 && c.out <= 1 && c.red <= 3, JSON.stringify({ st, w, c })); }
    const ids = Array.from({ length: 30 }, (_, i) => P.day(st, i)).flatMap((d) => P.SLOTS.map((s) => d[s]));
    for (const id of ['breek', 'b_bint']) assert.ok(ids.filter((m) => m.id === id).length <= 1, id);
  }
});
test('لا تتكرر أي وجبة أساسية خلال الشهر', () => {
  for (const st of states) { const a = Array.from({ length: 30 }, (_, i) => P.day(st, i).main.id); assert.equal(new Set(a).size, 30); }
});
test('التونة لا تزيد عن مرة أساسية في الأسبوع', () => {
  for (const st of states) for (let w = 0; w < P.WEEKS; w++) assert.ok(P.range(w).filter((i) => /tuna:/.test(P.day(st, i).main.ing)).length <= 1);
});
test('التبديل يحترم الحدود', () => {
  const st = { start: '2027-01-02', shift: 0, swaps: {} };
  const tue = 3; assert.equal(P.day(st, tue).main.id, 'tuna_pie');
  assert.equal(P.blocked(st, 1, 'main', 'falafel') !== '', true);
  assert.equal(P.blocked(st, tue, 'main', 'falafel'), '');
  for (const s of states) for (const i of [0, 6, 13, 29]) for (const slot of P.SLOTS) for (const o of P.options(s, i, slot).filter((x) => !x.why)) {
    const c = P.count({ ...s, swaps: { [i + ':' + slot]: o.m.id } }, Math.floor(i / 7)); assert.ok(c.fx <= 1 && c.out <= 1 && c.red <= 3, o.m.id);
  }
});
test('المشتريات تتبع التبديل', () => {
  const st = { start: '2027-01-02', shift: 0, swaps: {} };
  const q = (s, k) => P.shopping(s, 0).flatMap((g) => g.items).find((x) => x.k === k)?.q || 0;
  assert.equal(q(st, 'tuna'), 2);
  assert.equal(q({ ...st, swaps: { '3:main': 'mujaddara' } }, 'tuna'), 0);
  assert.ok(q({ ...st, swaps: { '3:main': 'mujaddara' } }, 'lentilb') > 0);
});
test('حدود الوزن', () => {
  assert.equal(P.minHealthy(160), 47.4);
  assert.equal(P.pace([{ d: '2027-01-01', kg: 60 }, { d: '2027-01-08', kg: 59 }]), null);
  assert.equal(P.pace([{ d: '2027-01-01', kg: 60 }, { d: '2027-01-15', kg: 59 }]), 0.5);
});
test('صياغة الكميات', () => {
  assert.equal(P.qty(0.5, 'حزمة'), 'نصف حزمة'); assert.equal(P.qty(2, 'حبة'), 'حبتان'); assert.equal(P.qty(1.5, 'كوب'), 'كوب ونصف');
  assert.equal(P.qty(4, 'فص'), '4 فصوص'); assert.equal(P.qty(12, 'حبة'), '12 حبة'); assert.equal(P.qty(350, 'غرام'), '350 غرام');
  for (const m of Object.values(DATA.D)) for (const g of P.ings(m)) assert.ok(!/undefined/.test(P.qty(g.q, g.unit)), m.id + ' ' + g.k);
  for (const st of states) for (let w = 0; w < P.WEEKS; w++) for (const g of P.shopping(st, w).flatMap((x) => x.items)) assert.ok(!/undefined/.test(P.qty(g.q, g.unit)));
});
