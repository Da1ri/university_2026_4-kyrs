/**
 * Аналітика навантаження кафедри: зведення за всіма викладачами
 * та аркуш «Аналітика» з порівнянням плану й норми ставки.
 */

var ANALYTICS_SHEET = 'Аналітика';

/** Рядки SV разом із нормою годин (колонка F «всього» = ставка × години на ставку). */
function readTeacherNorms_() {
  var sh = getSpreadsheet().getSheetByName(cfgSheet('shSV'));
  var v = sh.getDataRange().getDisplayValues();
  var norms = {};
  for (var i = 3; i < v.length; i++) {
    var code = String(v[i][1] || '').trim();
    if (code) norms[code] = num_(v[i][5]);
  }
  return norms;
}

/** Зведена аналітика кафедри (лише для адміністраторів). Картки не створюються — читаються наявні. */
function getDepartmentAnalytics() {
  requireAdmin_();
  var ss = getSpreadsheet();
  var norms = readTeacherNorms_();
  var people = allPeople_();
  var cards = {};
  people.forEach(function (p) {
    p.codes.forEach(function (c) {
      c.norm = norms[c.code] || 0;
      var sh = ss.getSheetByName(c.code);
      if (!sh) { cards[c.code] = null; return; }
      var parsed = parseCardValues_(sh.getDataRange().getDisplayValues());
      parsed.code = c.code;
      cards[c.code] = parsed.filled ? parsed : null;
    });
  });
  var res = aggregateDepartment_(people, cards, factTotalsByCode_());
  res.year = getSettings().year;
  res.workTypes = WORK_TYPES;
  return res;
}

var STATUS_UA = { over: 'перевантаження', under: 'недовантаження', norm: 'у межах норми', nonorm: 'норму не задано' };
var STATUS_BG = { over: '#fde2e1', under: '#e3effd', norm: '#e3f5ea', nonorm: '#f1f1f1' };

/** Записує аналітику на аркуш «Аналітика» (перезаписує його). */
function writeAnalyticsSheet_(res) {
  var ss = getSpreadsheet();
  var sh = ss.getSheetByName(ANALYTICS_SHEET) || ss.insertSheet(ANALYTICS_SHEET);
  sh.clear();
  var head = ['Викладач', 'Коди карток', 'План, год', 'Норма, год', 'Виконання норми, %',
              'І семестр', 'ІІ семестр', 'Денна', 'Заочна', 'Статус'];
  var rows = res.rows.map(function (r) {
    return [r.name, r.codes.join(', '), r.plan, r.norm, r.pct === null ? '—' : r.pct,
            r.s1, r.s2, r.d, r.z, STATUS_UA[r.status]];
  });
  sh.getRange(1, 1).setValue('Аналітика навантаження кафедри, ' + res.year + ' н. р.')
    .setFontWeight('bold').setFontSize(13);
  sh.getRange(3, 1, 1, head.length).setValues([head]).setFontWeight('bold')
    .setBackground('#16181d').setFontColor('#ffffff');
  if (rows.length) sh.getRange(4, 1, rows.length, head.length).setValues(rows);
  res.rows.forEach(function (r, i) { sh.getRange(4 + i, 10).setBackground(STATUS_BG[r.status]); });
  var t = 4 + rows.length;
  var d = res.dept;
  sh.getRange(t, 1, 1, 10).setValues([['Разом по кафедрі', d.teachers + ' викл.', d.plan, d.norm,
    d.pct === null ? '—' : d.pct, d.s1, d.s2, d.d, d.z,
    'перевант.: ' + d.over + ', недовант.: ' + d.under]]).setFontWeight('bold').setBackground('#fff1d6');
  sh.setColumnWidth(1, 210); sh.setColumnWidth(2, 120); sh.setColumnWidth(10, 220);
  sh.setFrozenRows(3);
  return sh;
}

/** Оновлює аркуш «Аналітика» (адміністратор). */
function refreshAnalytics() {
  var res = getDepartmentAnalytics();
  writeAnalyticsSheet_(res);
  return res.dept;
}
