/**
 * Підготовка середовища розробки дипломної роботи та демонстрація ядра.
 * Розробка ведеться на КОПІЇ таблиці кафедри, робоча таблиця не змінюється.
 */

// Робоча таблиця навантаження кафедри 2026/2027 (лише читається для копіювання)
var SOURCE_SPREADSHEET_ID = '1lHyyG2eXnPlqqRR6ARD_yx-B4lVuzdMKPVPjrRhCEDU';

/** Один раз: створює копію таблиці кафедри для розробки й прив'язує до неї проєкт. */
function setupDiplomaCopy() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('DIPLOMA_COPY_ID');
  if (id) {
    console.log('Працюємо з копією таблиці: ' + id);
  } else {
    var src = DriveApp.getFileById(SOURCE_SPREADSHEET_ID);
    var copy = src.makeCopy('Диплом — ' + src.getName() + ' (копія для розробки)');
    id = copy.getId();
    props.setProperty('DIPLOMA_COPY_ID', id);
    console.log('Створено копію таблиці: ' + copy.getName() + ' (' + id + ')');
  }
  props.setProperty('SPREADSHEET_ID', id);
  return id;
}

function personByCode_(code) {
  var people = allPeople_();
  for (var i = 0; i < people.length; i++) {
    if (people[i].codes.some(function (c) { return c.code === code; })) return people[i];
  }
  throw new Error('Немає викладача з кодом ' + code);
}

/** Демонстрація ядра (звіт за тиждень 2): аналітика кафедри та «план — факт». */
function demoWeek2() {
  setupDiplomaCopy();
  var t0 = Date.now();
  console.log('Таблиця: ' + getSpreadsheet().getName());

  // 1. Аналітика кафедри
  var res = getDepartmentAnalytics();
  var d = res.dept;
  console.log('АНАЛІТИКА КАФЕДРИ ' + res.year + ': викладачів ' + d.teachers +
              ', план ' + d.plan + ' год, норма ' + d.norm + ' год, виконання норми ' + d.pct + ' %');
  console.log('Перевантажено: ' + d.over + ', недовантажено: ' + d.under +
              ', карток ще не сформовано: ' + d.missing.length);
  res.rows.slice(0, 5).forEach(function (r) {
    console.log('  ' + r.name + ' [' + r.codes.join(', ') + ']: план ' + r.plan + ' / норма ' + r.norm +
                ' = ' + r.pct + ' % (' + STATUS_UA[r.status] + ')');
  });
  var types = res.workTypes.map(function (t, i) { return { t: t, h: d.byType[i] }; })
    .filter(function (x) { return x.h > 0; }).sort(function (a, b) { return b.h - a.h; }).slice(0, 4);
  console.log('Найбільші види роботи: ' + types.map(function (x) { return x.t + ' ' + x.h; }).join('; '));
  writeAnalyticsSheet_(res);
  console.log('Аркуш «Аналітика» оновлено.');

  // 2. «План — факт» для картки IVA (тестові записи в копії таблиці)
  var p = personByCode_('IVA');
  var card = readCard_('IVA', false);
  if (!readFacts_('IVA').length) {
    var added = 0;
    card.disciplines.forEach(function (disc) {
      if (added >= 3) return;
      for (var k = 0; k < 13 && added < 3; k++) {
        if (disc.s1[k] > 0) {
          addFact({ personKey: p.key, code: 'IVA', n: disc.n, title: disc.title, sem: 1, kind: k,
                    hours: Math.round(disc.s1[k] / 2 * 10) / 10 });
          added++;
          break;
        }
      }
    });
  }
  // спроба внести більше годин, ніж заплановано, — має бути відхилена
  var first = card.disciplines[0];
  try {
    addFact({ personKey: p.key, code: 'IVA', n: first.n, title: first.title, sem: 1, kind: 5, hours: 999 });
  } catch (e) {
    console.log('Перевірка: запис 999 год відхилено — ' + e.message);
  }
  var pf = planFact_(card, readFacts_('IVA'));
  console.log('ПЛАН — ФАКТ ' + p.name + ' (IVA): план ' + pf.total.plan + ' год, виконано ' +
              pf.total.fact + ' год (' + pf.total.pct + ' %)');
  pf.rows.filter(function (r) { return r.fact > 0; }).forEach(function (r) {
    console.log('  ' + r.n + '. ' + r.title + ': ' + r.fact + ' з ' + r.plan + ' год, залишок ' + r.left);
  });
  console.log('Час виконання: ' + ((Date.now() - t0) / 1000).toFixed(1) + ' с');
}

/**
 * Формує в копії таблиці картки, яких ще немає (потрібні для повної аналітики).
 * Через ліміт часу Apps Script працює порціями: запускати, доки не залишиться 0.
 */
function prepareCards() {
  setupDiplomaCopy();
  var t0 = Date.now(), ss = getSpreadsheet(), todo = [];
  allPeople_().forEach(function (p) {
    p.codes.forEach(function (c) { if (!ss.getSheetByName(c.code)) todo.push(c.code); });
  });
  var done = 0, failed = [];
  for (var i = 0; i < todo.length && Date.now() - t0 < 270000; i++) {
    try { readCard_(todo[i], false); done++; } catch (e) { failed.push(todo[i] + ': ' + e.message); }
  }
  console.log('ПІДСУМОК: сформовано ' + done + ', залишилось ' + (todo.length - done - failed.length) +
              ', помилки: ' + (failed.join('; ') || 'немає'));
}

/** Діагностика: параметри сторінки шаблону «Індивідуальний план» (лише читання). */
function inspectPlanTemplate() {
  var s = getSettings();
  if (!s.tplId) { Logger.log('tplId порожній'); return; }
  var f = DriveApp.getFileById(s.tplId);
  Logger.log('Шаблон: ' + f.getName() + ' / ' + f.getMimeType());
  var blob = fetchExport_(sheetsUrl_(s.tplId, 'xlsx', {}));
  var files = Utilities.unzip(blob.setContentType('application/zip'));
  var names = {};
  var wb = files.filter(function (x) { return x.getName() === 'xl/workbook.xml'; })[0];
  if (wb) Logger.log(wb.getDataAsString().replace(/<sheet /g, '\n<sheet ').slice(0, 1500));
  files.forEach(function (x) {
    if (!/^xl\/worksheets\/sheet\d+\.xml$/.test(x.getName())) return;
    var t = x.getDataAsString();
    var pick = function (re) { var m = t.match(re); return m ? m[0] : '-'; };
    Logger.log(x.getName() + ' | ' + pick(/<dimension[^>]*>/) + ' | ' + pick(/<pageSetup[^>]*>/) + ' | ' + pick(/<pageMargins[^>]*>/) + ' | ' + pick(/<sheetPr>.*?<\/sheetPr>/) + ' | cols=' + (t.match(/<col /g) || []).length + ' merges=' + (t.match(/<mergeCell /g) || []).length);
  });
}
