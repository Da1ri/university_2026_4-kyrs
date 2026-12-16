/**
 * Ядро інформаційно-аналітичної системи (дипломна робота).
 *
 * Чисті функції без звернень до сервісів Google: їх можна запускати
 * і в Apps Script, і в Node.js (модульні тести, tests/core.test.js).
 *
 * Модель «план — факт»:
 *   план  — години з картки навантаження (дисципліна × семестр × вид роботи);
 *   факт  — записи аркуша «Факт» з тими самими ключами;
 *   норма — очікуваний обсяг за ставкою з аркуша SV (колонка «всього»).
 */

var CORE_KINDS = 13;              // видів роботи в картці
var LOAD_LOW = 0.9;               // нижче — недовантаження
var LOAD_HIGH = 1.05;             // вище — перевантаження

function round1_(x) { return Math.round(x * 10) / 10; }

function zeros_(n) { var a = []; for (var i = 0; i < n; i++) a.push(0); return a; }

/** Статус навантаження викладача відносно норми. */
function loadStatus_(plan, norm) {
  if (!norm) return { pct: null, status: 'nonorm' };
  var pct = plan / norm;
  var status = pct < LOAD_LOW ? 'under' : (pct > LOAD_HIGH ? 'over' : 'norm');
  return { pct: round1_(pct * 100), status: status };
}

/**
 * Зведена аналітика кафедри.
 * @param {Array} people  [{ name, position, codes: [{ code, rate, norm }] }]
 * @param {Object} cards  code -> розібрана картка (parseCardValues_) або null
 */
function aggregateDepartment_(people, cards, factByCode) {
  var dept = { teachers: 0, plan: 0, norm: 0, s1: 0, s2: 0, d: 0, z: 0, fact: 0,
               byType: zeros_(CORE_KINDS), over: 0, under: 0, missing: [] };
  var rows = people.map(function (p) {
    var r = { name: p.name, position: p.position, codes: [], plan: 0, norm: 0, fact: 0,
              s1: 0, s2: 0, d: 0, z: 0, disciplines: 0, byType: zeros_(CORE_KINDS) };
    p.codes.forEach(function (c) {
      r.codes.push(c.code);
      r.norm += c.norm || 0;
      r.fact += (factByCode && factByCode[c.code]) || 0;
      var card = cards[c.code];
      if (!card) { dept.missing.push(c.code); return; }
      card.disciplines.forEach(function (d) {
        r.disciplines++;
        r.plan += d.total; r.s1 += d.s1total; r.s2 += d.s2total;
        if (d.form === 'z') r.z += d.total; else r.d += d.total;
        for (var k = 0; k < CORE_KINDS; k++) r.byType[k] += (d.s1[k] || 0) + (d.s2[k] || 0);
      });
    });
    var st = loadStatus_(r.plan, r.norm);
    r.pct = st.pct; r.status = st.status;
    ['plan', 'norm', 's1', 's2', 'd', 'z', 'fact'].forEach(function (f) { r[f] = round1_(r[f]); dept[f] += r[f]; });
    r.factPct = r.plan ? round1_(r.fact / r.plan * 100) : null;
    for (var k = 0; k < CORE_KINDS; k++) dept.byType[k] += r.byType[k];
    if (r.status === 'over') dept.over++;
    if (r.status === 'under') dept.under++;
    if (r.plan > 0 || r.norm > 0) dept.teachers++;
    return r;
  }).filter(function (r) { return r.plan > 0 || r.norm > 0; });

  rows.sort(function (a, b) { return (b.pct || 0) - (a.pct || 0); });
  ['plan', 'norm', 's1', 's2', 'd', 'z', 'fact'].forEach(function (f) { dept[f] = round1_(dept[f]); });
  dept.byType = dept.byType.map(round1_);
  dept.pct = dept.norm ? round1_(dept.plan / dept.norm * 100) : null;
  dept.factPct = dept.plan ? round1_(dept.fact / dept.plan * 100) : null;
  return { rows: rows, dept: dept };
}

/**
 * Перевіряє запис фактично виконаних годин перед збереженням.
 * @return {string} текст помилки або '' якщо запис коректний
 */
function validateFact_(card, entry, existing) {
  var d = null;
  for (var i = 0; i < card.disciplines.length; i++) {
    if (String(card.disciplines[i].n) === String(entry.n) &&
        card.disciplines[i].title === entry.title) { d = card.disciplines[i]; break; }
  }
  if (!d) return 'Дисципліну не знайдено в картці ' + card.code + '.';
  if (entry.sem !== 1 && entry.sem !== 2) return 'Семестр має бути 1 або 2.';
  if (!(entry.kind >= 0 && entry.kind < CORE_KINDS)) return 'Невідомий вид роботи.';
  if (!(entry.hours > 0)) return 'Кількість годин має бути більшою за нуль.';
  var plan = (entry.sem === 1 ? d.s1 : d.s2)[entry.kind] || 0;
  if (!plan) return 'Цей вид роботи не заплановано для дисципліни в цьому семестрі.';
  var done = (existing || []).filter(function (f) {
    return String(f.n) === String(entry.n) && f.title === entry.title && f.sem === entry.sem && f.kind === entry.kind;
  }).reduce(function (s, f) { return s + f.hours; }, 0);
  if (done + entry.hours > plan) return 'Факт (' + (done + entry.hours) + ' год) перевищує план (' + plan + ' год).';
  return '';
}

/**
 * Порівнює заплановані й фактично виконані години картки.
 * @param {Object} card   розібрана картка
 * @param {Array} facts   [{ n, title, sem, kind, hours }]
 */
function planFact_(card, facts) {
  var key = function (n, title) { return n + '|' + title; };
  var byDisc = {};
  facts.forEach(function (f) {
    var k = key(f.n, f.title);
    if (!byDisc[k]) byDisc[k] = { s1: zeros_(CORE_KINDS), s2: zeros_(CORE_KINDS) };
    byDisc[k][f.sem === 1 ? 's1' : 's2'][f.kind] += f.hours;
  });
  var tot = { plan: 0, fact: 0, s1plan: 0, s1fact: 0, s2plan: 0, s2fact: 0 };
  var rows = card.disciplines.map(function (d) {
    var f = byDisc[key(d.n, d.title)] || { s1: zeros_(CORE_KINDS), s2: zeros_(CORE_KINDS) };
    var f1 = f.s1.reduce(function (a, b) { return a + b; }, 0);
    var f2 = f.s2.reduce(function (a, b) { return a + b; }, 0);
    tot.plan += d.total; tot.fact += f1 + f2;
    tot.s1plan += d.s1total; tot.s1fact += f1; tot.s2plan += d.s2total; tot.s2fact += f2;
    return { n: d.n, title: d.title, form: d.form, plan: d.total, fact: round1_(f1 + f2),
             left: round1_(d.total - f1 - f2),
             pct: d.total ? round1_((f1 + f2) / d.total * 100) : 0 };
  });
  Object.keys(tot).forEach(function (k) { tot[k] = round1_(tot[k]); });
  tot.pct = tot.plan ? round1_(tot.fact / tot.plan * 100) : 0;
  return { code: card.code, rows: rows, total: tot };
}

/**
 * Рядки форми внесення факту: кожен запланований вид роботи
 * (дисципліна × семестр × вид) з планом, виконаним і залишком годин.
 */
function factItems_(card, facts) {
  var done = {};
  facts.forEach(function (f) {
    var k = [f.n, f.title, f.sem, f.kind].join('|');
    done[k] = (done[k] || 0) + f.hours;
  });
  var items = [];
  card.disciplines.forEach(function (d) {
    [1, 2].forEach(function (sem) {
      var arr = sem === 1 ? d.s1 : d.s2;
      for (var k = 0; k < CORE_KINDS; k++) {
        if (!(arr[k] > 0)) continue;
        var fact = done[[d.n, d.title, sem, k].join('|')] || 0;
        items.push({ n: d.n, title: d.title, form: d.form, sem: sem, kind: k,
                     plan: arr[k], fact: round1_(fact), left: round1_(arr[k] - fact) });
      }
    });
  });
  return items;
}

if (typeof module !== 'undefined') {
  module.exports = { loadStatus_: loadStatus_, aggregateDepartment_: aggregateDepartment_,
                     validateFact_: validateFact_, planFact_: planFact_, factItems_: factItems_,
                     CORE_KINDS: CORE_KINDS };
}
