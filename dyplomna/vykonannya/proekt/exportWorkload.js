/**
 * Експорт навантаження викладача: картка (Додаток 3) та «Індивідуальний план».
 * Формати: PDF, XLSX, DOCX.
 */

// Відповідність 13 видів роботи картки номерам граф 7–25 бланка «Індивідуальний план».
// (лекції→7, практичні→8, лабораторні→9, консультації→12, екзам. консультації→13,
//  курсові→18, екзамени→20, практика→21, дипломні+захист→23, атестація→22, аспіранти/докторанти→24)
var PLAN_PARAM_MAP = [7, 8, 9, 12, 13, 18, 20, 21, 23, 23, 22, 24, 24];

// Позиції блоків у шаблоні «І. Навчальна робота» (перший рядок блоку) та кількість рядків
var PLAN_BLOCK_BASE = { s1d: 6, s1z: 16, s2d: 27, s2z: 37 };
var PLAN_SLOTS = 9;
var PLAN_ROW_H = 13;

// ---------------------------------------------------------------------------
// Публічна функція для клієнта
// ---------------------------------------------------------------------------

/**
 * @param {string} personKey  ключ викладача
 * @param {string} kind       'card' | 'plan'
 * @param {string} format     'pdf' | 'xlsx' | 'docx'
 * @param {string} code       для kind='card' — код картки
 * @return {{name:string, mime:string, b64:string}}
 */
function exportWorkload(personKey, kind, format, code) {
  var person = findPerson_(personKey);
  var settings = getSettings();
  var blob, name;
  if (kind === 'card') {
    var ok = person.codes.some(function (c) { return c.code === code; });
    if (!ok) throw new Error('Картку не знайдено.');
    blob = exportCard_(person, code, format, settings);
    name = 'Картка_' + person.name.replace(/\s+/g, '_') + '_' + code;
  } else if (kind === 'plan') {
    if (!settings.tplId) throw new Error('Шаблон індивідуального плану не налаштовано (аркуш «Налаштування»).');
    blob = exportPlan_(person, format, settings);
    name = 'Індивідуальний_план_' + person.name.replace(/\s+/g, '_');
  } else {
    throw new Error('Невідомий тип документа.');
  }
  var ext = format;
  return {
    name: name + '.' + ext,
    mime: blob.getContentType(),
    b64: Utilities.base64Encode(blob.getBytes())
  };
}

// ---------------------------------------------------------------------------
// Картка
// ---------------------------------------------------------------------------

function exportCard_(person, code, format, settings) {
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(code) || ensureCardSheet_(code);
  if (format === 'pdf') {
    return fetchExport_(sheetsUrl_(ss.getId(), 'pdf', {
      gid: sheet.getSheetId(), size: 'A4', portrait: 'false', fitw: 'true',
      sheetnames: 'false', printtitle: 'false', pagenumbers: 'false',
      gridlines: 'false', fzr: 'false'
    }));
  }
  if (format === 'xlsx') {
    var tmp = SpreadsheetApp.create('tmp_card_' + code + '_' + Date.now());
    try {
      var copied = sheet.copyTo(tmp);
      copied.setName(code);
      tmp.deleteSheet(tmp.getSheets()[0]);
      SpreadsheetApp.flush();
      return fetchExport_(sheetsUrl_(tmp.getId(), 'xlsx', {}));
    } finally {
      DriveApp.getFileById(tmp.getId()).setTrashed(true);
    }
  }
  if (format === 'docx') {
    var card = readCard_(code);
    return buildDocx_('Розподіл навчального навантаження', person, [card], settings, 'card');
  }
  throw new Error('Невідомий формат: ' + format);
}

// ---------------------------------------------------------------------------
// Індивідуальний план
// ---------------------------------------------------------------------------

function exportPlan_(person, format, settings) {
  var cards = person.codes.map(function (c) { return readCard_(c.code); })
    .filter(function (c) { return c.disciplines.length > 0; });

  if (format === 'docx') {
    return buildDocx_('Індивідуальний план роботи викладача. І. Навчальна робота', person, cards, settings, 'plan');
  }

  var copyFile = DriveApp.getFileById(settings.tplId).makeCopy('tmp_plan_' + Date.now());
  try {
    var ss = SpreadsheetApp.openById(copyFile.getId());
    fillPlanBook_(ss, person, cards, settings);
    SpreadsheetApp.flush();

    if (format === 'xlsx') {
      return fetchExport_(sheetsUrl_(ss.getId(), 'xlsx', {}));
    }
    if (format === 'pdf') {
      // для друку лишаємо титул, посади та аркуш навчальної роботи за поточний рік
      var keep = ['Титульна сторінка', 'Титулка та посади', 'І. Навчальна робота 1'];
      ss.getSheets().forEach(function (s) {
        if (keep.indexOf(s.getName()) === -1) ss.deleteSheet(s);
      });
      SpreadsheetApp.flush();
      return fetchExport_(sheetsUrl_(ss.getId(), 'pdf', {
        size: 'A4', portrait: 'false', scale: '4', sheetnames: 'false',
        printtitle: 'false', pagenumbers: 'false', gridlines: 'false', fzr: 'false'
      }));
    }
    throw new Error('Невідомий формат: ' + format);
  } finally {
    copyFile.setTrashed(true);
  }
}

/** Заповнює копію шаблону даними викладача. */
function fillPlanBook_(ss, person, cards, settings) {
  var years = String(settings.year).split(/[\/\-–]/).map(function (s) { return s.trim(); });
  var y1 = years[0] || '', y2 = years[1] || '';
  var yearText = y1 + ' / ' + y2;

  // Титульна сторінка
  var t0 = ss.getSheetByName('Титульна сторінка');
  if (t0) {
    t0.getRange('B9').setValue(settings.faculty);
    t0.getRange('B10').setValue(settings.dept);
    t0.getRange('A43').setValue(person.name);
  }
  // Титулка та посади
  var t1 = ss.getSheetByName('Титулка та посади');
  if (t1) {
    var rate = person.codes.reduce(function (a, c) { return a + (c.rate || 0); }, 0);
    t1.getRange('B7').setValue(settings.faculty);
    t1.getRange('B8').setValue(settings.dept);
    t1.getRange('A21').setValue(person.name);
    t1.getRange('A27').setValue(yearText);
    t1.getRange('B27').setValue((person.position || '').split(',')[0].trim());
    if (rate) t1.getRange('E27').setValue(Math.round(rate * 1000) / 1000);
  }
  // І. Навчальна робота (перший рік)
  var st = ss.getSheetByName('І. Навчальна робота 1');
  if (st) {
    st.getRange(1, 1).setValue('І. НАВЧАЛЬНА РОБОТА на ' + yearText + ' навчальний рік');
    fillStudySheet_(st, planBlocks_(cards));
  }
}

/** Рядки плану для чотирьох блоків: s1d, s1z, s2d, s2z. */
function planBlocks_(cards) {
  var blocks = { s1d: [], s1z: [], s2d: [], s2z: [] };
  cards.forEach(function (card) {
    card.disciplines.forEach(function (d) {
      [1, 2].forEach(function (sem) {
        var hours = sem === 1 ? d.s1 : d.s2;
        var sum = hours.reduce(function (a, b) { return a + b; }, 0);
        if (sum <= 0) return;
        var p = {};
        for (var i = 0; i < 13; i++) {
          if (!hours[i]) continue;
          var param = PLAN_PARAM_MAP[i];
          p[param] = (p[param] || 0) + hours[i];
        }
        p[25] = sum;
        blocks['s' + sem + d.form].push({
          title: d.title, faculty: d.faculty, course: d.course,
          students: d.students, group: d.group, p: p
        });
      });
    });
  });
  return blocks;
}

function sumParams_(rows) {
  var t = {};
  rows.forEach(function (r) {
    Object.keys(r.p).forEach(function (k) { t[k] = (t[k] || 0) + r.p[k]; });
  });
  return t;
}
function addParams_(a, b) {
  var t = {};
  [a, b].forEach(function (x) { Object.keys(x).forEach(function (k) { t[k] = (t[k] || 0) + x[k]; }); });
  return t;
}
function paramsToRow_(p) { // 38 колонок: пл. заповнено, вк. порожнє
  var row = [];
  for (var par = 7; par <= 25; par++) {
    var v = p[par];
    row.push(v ? Math.round(v * 100) / 100 : '');
    row.push('');
  }
  return row;
}

function fillStudySheet_(sh, blocks) {
  var order = ['s1d', 's1z', 's2d', 's2z'];
  var extra = {};
  order.forEach(function (k) { extra[k] = Math.max(0, blocks[k].length - PLAN_SLOTS); });

  // 1) додаємо рядки знизу вгору (верхні позиції не зсуваються)
  for (var i = order.length - 1; i >= 0; i--) {
    var k = order[i];
    if (extra[k] > 0) {
      var lastSlot = PLAN_BLOCK_BASE[k] + PLAN_SLOTS - 1;
      sh.insertRowsBefore(lastSlot, extra[k]);
      sh.setRowHeights(lastSlot, extra[k], PLAN_ROW_H);
    }
  }

  // 2) реальні позиції після вставок
  var start = {}, totalRow = {}, shift = 0;
  order.forEach(function (k) {
    start[k] = PLAN_BLOCK_BASE[k] + shift;
    totalRow[k] = start[k] + PLAN_SLOTS + extra[k];
    shift += extra[k];
  });
  var sem1Row = totalRow.s1z + 1;
  var sem2Row = totalRow.s2z + 1;
  var yearD = sem2Row + 1, yearZ = sem2Row + 2, yearAll = sem2Row + 3;

  // 3) рядки дисциплін
  order.forEach(function (k) {
    var rows = blocks[k];
    if (!rows.length) return;
    var values = rows.map(function (r, idx) {
      var line = [idx + 1, r.title, r.faculty, r.course, r.students, r.group];
      return line.concat(paramsToRow_(r.p));
    });
    sh.getRange(start[k], 2, values.length, values[0].length).setValues(values);
  });

  // 4) підсумки
  var tot = {};
  order.forEach(function (k) { tot[k] = sumParams_(blocks[k]); });
  var put = function (row, p) { sh.getRange(row, 8, 1, 38).setValues([paramsToRow_(p)]); };
  order.forEach(function (k) { put(totalRow[k], tot[k]); });
  var s1 = addParams_(tot.s1d, tot.s1z), s2 = addParams_(tot.s2d, tot.s2z);
  put(sem1Row, s1);
  put(sem2Row, s2);
  put(yearD, addParams_(tot.s1d, tot.s2d));
  put(yearZ, addParams_(tot.s1z, tot.s2z));
  put(yearAll, addParams_(s1, s2));
}

// ---------------------------------------------------------------------------
// DOCX
// ---------------------------------------------------------------------------

function buildDocx_(title, person, cards, settings, kind) {
  var doc = DocumentApp.create('tmp_doc_' + Date.now());
  try {
    var body = doc.getBody();
    body.setPageWidth(842).setPageHeight(595);
    body.setMarginTop(28).setMarginBottom(28).setMarginLeft(28).setMarginRight(28);
    body.clear();

    var add = function (text, size, bold, align) {
      var p = body.appendParagraph(text);
      p.setFontSize(size).setBold(!!bold).setFontFamily('Times New Roman');
      p.setAlignment(align || DocumentApp.HorizontalAlignment.CENTER);
      p.setSpacingAfter(2);
      return p;
    };
    add('Кам’янець-Подільський національний університет імені Івана Огієнка', 11);
    add('Факультет ' + settings.faculty + ', кафедра ' + settings.dept, 11);
    add(title.toUpperCase(), 13, true);
    add('на ' + settings.year + ' навчальний рік', 11);
    add(person.name + (person.position ? ', ' + person.position : ''), 12, true);

    var head = ['№', 'Назва навчальних дисциплін і видів навчальної роботи', 'Факультет', 'Курс',
      'Студ.', 'Шифр групи', 'Форма', 'Види роботи (години)', 'І сем.', 'ІІ сем.', 'Всього'];

    cards.forEach(function (card) {
      add('Картка ' + card.code + (card.kind ? ' (' + card.kind + ')' : ''), 10, true, DocumentApp.HorizontalAlignment.LEFT);
      var rows = [head];
      var t1 = 0, t2 = 0, tt = 0;
      card.disciplines.forEach(function (d) {
        var parts = [];
        for (var i = 0; i < 13; i++) {
          var h = (d.s1[i] || 0) + (d.s2[i] || 0);
          if (h) parts.push(WORK_TYPES[i] + ' ' + h);
        }
        rows.push([d.n, d.title, d.faculty, d.course, d.students, d.group,
          d.form === 'z' ? 'заочна' : 'денна', parts.join('; '),
          d.s1total || '', d.s2total || '', d.total || '']);
        t1 += d.s1total; t2 += d.s2total; tt += d.total;
      });
      rows.push(['', 'Разом', '', '', '', '', '', '', t1, t2, tt]);
      var table = body.appendTable(rows);
      for (var r = 0; r < table.getNumRows(); r++) {
        var row = table.getRow(r);
        for (var c = 0; c < row.getNumCells(); c++) {
          var cell = row.getCell(c);
          cell.setFontSize(8).setFontFamily('Times New Roman').setPaddingTop(2).setPaddingBottom(2);
          if (r === 0 || r === table.getNumRows() - 1) cell.setBold(true);
        }
      }
      body.appendParagraph('');
    });
    if (kind === 'plan') {
      add('Ставки та підписи: викладач ____________   завідувач кафедри ____________ ' + (settings.head || ''), 10, false,
        DocumentApp.HorizontalAlignment.LEFT);
    }
    doc.saveAndClose();
    return fetchExport_('https://docs.google.com/document/d/' + doc.getId() + '/export?format=docx');
  } finally {
    DriveApp.getFileById(doc.getId()).setTrashed(true);
  }
}

// ---------------------------------------------------------------------------
// Експорт Google-файлів
// ---------------------------------------------------------------------------

function sheetsUrl_(id, format, params) {
  var url = 'https://docs.google.com/spreadsheets/d/' + id + '/export?format=' + format;
  Object.keys(params || {}).forEach(function (k) { url += '&' + k + '=' + encodeURIComponent(params[k]); });
  return url;
}

function fetchExport_(url) {
  var options = { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true };
  var lastErr;
  for (var attempt = 0; attempt < 4; attempt++) {
    var resp = UrlFetchApp.fetch(url, options);
    var code = resp.getResponseCode();
    if (code === 200) return resp.getBlob();
    lastErr = 'HTTP ' + code;
    if (code === 429 || code >= 500) Utilities.sleep(2000 * Math.pow(2, attempt));
    else break;
  }
  throw new Error('Не вдалося створити файл (' + lastErr + ').');
}
