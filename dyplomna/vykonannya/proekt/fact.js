/**
 * Облік фактично виконаного навантаження: аркуш «Факт».
 * Один рядок = виконані години одного виду роботи з однієї дисципліни в семестрі.
 */

var FACT_SHEET = 'Факт';
var FACT_HEADERS = ['Дата', 'Код картки', '№', 'Дисципліна', 'Семестр', 'Вид роботи (№)',
                    'Вид роботи', 'Години', 'Хто вніс'];

function ensureFactSheet_() {
  var ss = getSpreadsheet();
  var sh = ss.getSheetByName(FACT_SHEET);
  if (sh) return sh;
  sh = ss.insertSheet(FACT_SHEET);
  sh.getRange(1, 1, 1, FACT_HEADERS.length).setValues([FACT_HEADERS])
    .setFontWeight('bold').setBackground('#fff1d6');
  sh.setFrozenRows(1);
  sh.setColumnWidth(4, 320);
  sh.setColumnWidth(7, 200);
  return sh;
}

/** Усі записи факту для картки (code); row — номер рядка на аркуші. */
function readFacts_(code) {
  var sh = ensureFactSheet_();
  var v = sh.getDataRange().getValues();
  var out = [];
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][1]) !== code) continue;
    out.push({ row: i + 1, date: v[i][0], code: code, n: String(v[i][2]), title: String(v[i][3]),
               sem: Number(v[i][4]), kind: Number(v[i][5]) - 1, hours: num_(v[i][7]), by: v[i][8] });
  }
  return out;
}

/** Сума виконаних годин по кожній картці: { код: години }. */
function factTotalsByCode_() {
  var sh = ensureFactSheet_();
  var v = sh.getDataRange().getValues();
  var out = {};
  for (var i = 1; i < v.length; i++) {
    var code = String(v[i][1]);
    if (code) out[code] = (out[code] || 0) + num_(v[i][7]);
  }
  return out;
}

/** Власна картка викладача (адміністратор може працювати з будь-якою). */
function ownCard_(personKey, code) {
  var p = findPerson_(personKey);
  var own = p.codes.some(function (c) { return c.code === code; });
  if (!own) throw new Error('Картка ' + code + ' не належить цьому викладачу.');
  return p;
}

/**
 * Додає запис факту. Викладач може вносити години лише у свої картки,
 * адміністратор — у будь-які.
 * entry: { personKey, code, n, title, sem, kind (0..12), hours }
 */
function addFact(entry) {
  ownCard_(entry.personKey, entry.code);
  var card = readCard_(entry.code, false);
  var e = { n: String(entry.n), title: entry.title, sem: Number(entry.sem),
            kind: Number(entry.kind), hours: num_(entry.hours) };
  var err = validateFact_(card, e, readFacts_(entry.code));
  if (err) throw new Error(err);
  ensureFactSheet_().appendRow([new Date(), entry.code, e.n, e.title, e.sem, e.kind + 1,
                                WORK_TYPES[e.kind], e.hours, currentEmail_()]);
  return planFact_(card, readFacts_(entry.code));
}

/** Видаляє власний запис факту за номером рядка (виправлення помилки). */
function deleteFact(personKey, code, row) {
  ownCard_(personKey, code);
  var sh = ensureFactSheet_();
  row = Number(row);
  if (!(row >= 2 && row <= sh.getLastRow())) throw new Error('Запис не знайдено.');
  if (String(sh.getRange(row, 2).getValue()) !== code) throw new Error('Запис належить іншій картці.');
  sh.deleteRow(row);
  return getFactForm(personKey);
}

/** «План — факт» для всіх карток викладача. */
function getPlanFact(personKey) {
  var p = findPerson_(personKey);
  return p.codes.map(function (c) {
    var card = readCard_(c.code, false);
    return planFact_(card, readFacts_(c.code));
  }).filter(function (r) { return r.rows.length; });
}

/**
 * Дані для сторінки «Облік виконання»: по кожній картці рядки форми
 * (план / виконано / залишок), підсумок і журнал внесених записів.
 */
function getFactForm(personKey) {
  var p = findPerson_(personKey);
  var tz = Session.getScriptTimeZone();
  var cards = p.codes.map(function (c) {
    var card = readCard_(c.code, false);
    if (!card.disciplines.length) return null;
    var facts = readFacts_(c.code);
    return {
      code: c.code,
      items: factItems_(card, facts),
      total: planFact_(card, facts).total,
      log: facts.map(function (f) {
        return { row: f.row, date: Utilities.formatDate(new Date(f.date), tz, 'dd.MM.yyyy HH:mm'),
                 n: f.n, title: f.title, sem: f.sem, kindName: WORK_TYPES[f.kind], hours: f.hours };
      }).reverse()
    };
  }).filter(function (c) { return c; });
  return { person: { key: p.key, name: p.name }, cards: cards, workTypes: WORK_TYPES };
}
