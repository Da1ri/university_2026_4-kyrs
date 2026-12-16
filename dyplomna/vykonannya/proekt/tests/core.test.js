// Модульні тести ядра: node tests/core.test.js
const assert = require('assert');
const core = require('../core.js');

const z = () => Array(13).fill(0);
function disc(n, title, s1, s2, form = 'd') {
  const a = z(), b = z();
  Object.entries(s1).forEach(([k, v]) => (a[k] = v));
  Object.entries(s2).forEach(([k, v]) => (b[k] = v));
  const t1 = a.reduce((x, y) => x + y, 0), t2 = b.reduce((x, y) => x + y, 0);
  return { n, title, form, s1: a, s2: b, s1total: t1, s2total: t2, total: t1 + t2 };
}
const cardA = { code: 'AAA', filled: true, disciplines: [
  disc('1', 'Бази даних', { 0: 30, 2: 30, 6: 4 }, {}),
  disc('2', 'Курсова робота', { 5: 24 }, { 5: 24 }),
  disc('3', 'Веб-технології', {}, { 0: 20, 2: 40 }, 'z')
] };
const cardB = { code: 'BBB', filled: true, disciplines: [disc('1', 'Практика', {}, { 7: 60 })] };

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('  ✓ ' + name); }

console.log('core.js');
test('loadStatus_: межі норми', () => {
  assert.deepStrictEqual(core.loadStatus_(460, 460), { pct: 100, status: 'norm' });
  assert.strictEqual(core.loadStatus_(400, 460).status, 'under');
  assert.strictEqual(core.loadStatus_(500, 460).status, 'over');
  assert.strictEqual(core.loadStatus_(100, 0).status, 'nonorm');
});

test('aggregateDepartment_: підсумки кафедри й сортування', () => {
  const people = [
    { name: 'Петренко О. І.', codes: [{ code: 'AAA', norm: 140 }, { code: 'CCC', norm: 10 }] },
    { name: 'Коваль М. С.', codes: [{ code: 'BBB', norm: 100 }] }
  ];
  const res = core.aggregateDepartment_(people, { AAA: cardA, BBB: cardB, CCC: null });
  assert.strictEqual(res.dept.plan, 232);           // 172 + 60
  assert.strictEqual(res.rows[0].name, 'Петренко О. І.');
  assert.strictEqual(res.rows[0].plan, 172);
  assert.strictEqual(res.rows[0].z, 60);
  assert.strictEqual(res.rows[0].status, 'over');   // 172 / 150 = 114,7 %
  assert.strictEqual(res.rows[1].status, 'under');  // 60 / 100
  assert.deepStrictEqual(res.dept.missing, ['CCC']);
  assert.strictEqual(res.dept.byType[5], 48);       // курсові роботи
});

test('validateFact_: коректний запис і перевищення плану', () => {
  const ok = { n: '1', title: 'Бази даних', sem: 1, kind: 0, hours: 10 };
  assert.strictEqual(core.validateFact_(cardA, ok, []), '');
  const prev = [{ n: '1', title: 'Бази даних', sem: 1, kind: 0, hours: 25 }];
  assert.match(core.validateFact_(cardA, ok, prev), /перевищує план/);
  assert.match(core.validateFact_(cardA, { ...ok, kind: 7 }, []), /не заплановано/);
  assert.match(core.validateFact_(cardA, { ...ok, n: '9' }, []), /не знайдено/);
  assert.match(core.validateFact_(cardA, { ...ok, hours: 0 }, []), /більшою за нуль/);
});

test('planFact_: залишок і відсоток виконання', () => {
  const facts = [
    { n: '1', title: 'Бази даних', sem: 1, kind: 0, hours: 30 },
    { n: '1', title: 'Бази даних', sem: 1, kind: 2, hours: 14 },
    { n: '2', title: 'Курсова робота', sem: 1, kind: 5, hours: 24 }
  ];
  const pf = core.planFact_(cardA, facts);
  assert.strictEqual(pf.total.plan, 172);
  assert.strictEqual(pf.total.fact, 68);
  assert.strictEqual(pf.rows[0].left, 20);
  assert.strictEqual(pf.total.s1fact, 68);
  assert.strictEqual(pf.total.pct, 39.5);
});

test('aggregateDepartment_: факт по кафедрі', () => {
  const people = [{ name: 'Петренко О. І.', codes: [{ code: 'AAA', norm: 140 }] }];
  const res = core.aggregateDepartment_(people, { AAA: cardA }, { AAA: 68 });
  assert.strictEqual(res.rows[0].fact, 68);
  assert.strictEqual(res.rows[0].factPct, 39.5);
  assert.strictEqual(res.dept.fact, 68);
  assert.strictEqual(res.dept.factPct, 39.5);
});

test('factItems_: рядки форми й залишок годин', () => {
  const facts = [
    { n: '1', title: 'Бази даних', sem: 1, kind: 0, hours: 10 },
    { n: '1', title: 'Бази даних', sem: 1, kind: 0, hours: 5 }
  ];
  const items = core.factItems_(cardA, facts);
  assert.strictEqual(items.length, 7);               // 3 + 2 + 2 запланованих видів роботи
  const first = items[0];
  assert.deepStrictEqual([first.sem, first.kind, first.plan, first.fact, first.left], [1, 0, 30, 15, 15]);
  assert.strictEqual(items.filter(i => i.form === 'z').length, 2);
});

console.log('\n' + passed + ' тестів пройдено');
