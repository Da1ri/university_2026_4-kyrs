/**
 * Експорт «Індивідуального плану» за шаблоном кафедри.
 *  - DOCX: збирається з тих самих блоків шаблону (planDocx.js), дзеркальні поля під скобу;
 *  - PDF: кожен аркуш шаблону експортується окремо (A4, власна орієнтація, бокові поля 19 мм)
 *    і зшивається в один файл;
 *  - XLSX: копія шаблону з заповненими полями (поля й орієнтація аркушів — із шаблону).
 */

// Аркуші, які лишаються в PDF (аркуші «І. Навчальна робота 2–5» — для наступних років)
var PLAN_PDF_SKIP = ['І. Навчальна робота 2', 'І. Навчальна робота 3', 'І. Навчальна робота 4', 'І. Навчальна робота 5'];
// Аркуші, що друкуються «на одну сторінку» (fitToHeight = 1 у шаблоні)
var PLAN_FIT_PAGE = ['Титульна сторінка', 'Титулка та посади', 'І. Навчальна робота 1', 'V. Перелік змін', 'VII. Зауваження'];
var PLAN_LANDSCAPE = ['І. Навчальна робота 1'];

/** Дані викладача для полів шаблону. */
function planHeader_(person, settings) {
  var years = String(settings.year).split(/[\/\-–]/).map(function (s) { return s.trim(); });
  var rate = person.codes.reduce(function (a, c) { return a + (c.rate || 0); }, 0);
  return {
    faculty: settings.faculty, dept: settings.dept, name: person.name,
    position: (person.position || '').split(',')[0].trim(),
    rate: rate ? String(Math.round(rate * 1000) / 1000).replace('.', ',') : '',
    head: settings.head || '', yearText: (years[0] || '') + ' / ' + (years[1] || '')
  };
}

function buildPlanDocx_(person, cards, settings) {
  var d = planHeader_(person, settings);
  var parts = docxStaticParts_();
  parts['word/document.xml'] = planDocumentXml_(d, planBlocks_(cards));
  var blobs = Object.keys(parts).map(function (name) {
    return Utilities.newBlob(parts[name], 'application/xml', name);
  });
  var zip = Utilities.zip(blobs, 'plan.docx');
  return zip.setContentType('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}

/** Рік у заголовках розділів ІІ–IV і прізвище завідувача біля підпису. */
function fillPlanExtras_(ss, person, settings, yearText) {
  [['ІІ. Методична робота', 'ІІ. МЕТОДИЧНА РОБОТА'], ['ІІІ. Наукова робота', 'ІІІ. НАУКОВА РОБОТА'],
   ['IV. Організаційна робота', 'IV. ОРГАНІЗАЦІЙНА РОБОТА']].forEach(function (p) {
    var sh = ss.getSheetByName(p[0]);
    if (!sh) return;
    sh.getRange('A1').setValue(p[1] + ' на ' + yearText + ' навчальний рік');
    fillSignatures_(sh, person, settings);
  });
}

/** Ставить прізвища над підписами: перший підпис — викладач, другий — завідувач. */
function fillSignatures_(sh, person, settings) {
  var values = sh.getDataRange().getValues();
  var caps = [];
  for (var r = 0; r < values.length; r++) {
    for (var c = 0; c < values[r].length; c++) {
      if (String(values[r][c]).indexOf('(прізвище та ініціали)') === 0 && r > 0) caps.push([r + 1, c + 1]);
    }
  }
  if (!caps.length) return;
  var first = caps[0];
  // у бланку підпис і прізвище завідувача підписані «(прізвище та ініціали)»; ставимо його над написом
  var cell = sh.getRange(first[0] - 1, first[1]);
  if (!String(cell.getValue()).trim() && settings.head) cell.setValue(settings.head);
}

/** PDF: кожен аркуш окремо з власною орієнтацією, потім зшивання. */
function exportPlanPdf_(ss) {
  var parts = [];
  ss.getSheets().forEach(function (sh) {
    var name = sh.getName();
    if (PLAN_PDF_SKIP.indexOf(name) !== -1) return;
    var landscape = PLAN_LANDSCAPE.indexOf(name) !== -1;
    parts.push(fetchExport_(sheetsUrl_(ss.getId(), 'pdf', {
      gid: sh.getSheetId(), size: 'A4', portrait: landscape ? 'false' : 'true',
      scale: PLAN_FIT_PAGE.indexOf(name) !== -1 ? '4' : '2',
      top_margin: landscape ? '0.3' : '0.4', bottom_margin: landscape ? '0.3' : '0.4',
      left_margin: PLAN_SIDE_MARGIN_IN, right_margin: PLAN_SIDE_MARGIN_IN,
      sheetnames: 'false', printtitle: 'false', pagenumbers: 'false', gridlines: 'false', fzr: 'false'
    })));
  });
  return mergePdfs_(parts, 'Індивідуальний_план.pdf');
}

function blobToBinary_(blob) { return blob.getDataAsString('ISO-8859-1'); }

function binaryToBlob_(str, name) {
  var bytes = new Array(str.length);
  for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i) & 255; bytes[i] = c > 127 ? c - 256 : c; }
  return Utilities.newBlob(bytes, 'application/pdf', name);
}

/** Зшиває кілька PDF в один (порядок збережено). */
function mergePdfs_(blobs, name) {
  var merged = mergePdfBinary_(blobs.map(blobToBinary_));
  return binaryToBlob_(merged, name);
}

/** Діагностика: експорт двох аркушів шаблону, зшивання й перевірка сторінок. */
function testPdfMerge() {
  var s = getSettings();
  var ss = SpreadsheetApp.openById(s.tplId);
  var a = ss.getSheetByName('Титульна сторінка'), b = ss.getSheetByName('І. Навчальна робота 1');
  var mk = function (sh, land) {
    return fetchExport_(sheetsUrl_(ss.getId(), 'pdf', { gid: sh.getSheetId(), size: 'A4', portrait: land ? 'false' : 'true', scale: '4',
      top_margin: '0.4', bottom_margin: '0.4', left_margin: PLAN_SIDE_MARGIN_IN, right_margin: PLAN_SIDE_MARGIN_IN,
      sheetnames: 'false', printtitle: 'false', pagenumbers: 'false', gridlines: 'false', fzr: 'false' }));
  };
  var pa = mk(a, false), pb = mk(b, true);
  var sa = blobToBinary_(pa), sb = blobToBinary_(pb);
  Logger.log('ObjStm: ' + (sa.indexOf('/ObjStm') !== -1) + ' / ' + (sb.indexOf('/ObjStm') !== -1) + '; байт: ' + sa.length + ' / ' + sb.length);
  Logger.log('MediaBox A: ' + (sa.match(/\/MediaBox\s*\[[^\]]*\]/g) || []).join(' ') + ' | B: ' + (sb.match(/\/MediaBox\s*\[[^\]]*\]/g) || []).join(' '));
  Logger.log('Початок PDF: ' + JSON.stringify(sa.slice(0, 120)));
  Logger.log('Об’єктів (парсер): ' + Object.keys(pdfParseObjects_(sa)).length + '; слів obj: ' + (sa.match(/ obj/g) || []).length +
    '; endobj: ' + (sa.match(/endobj/g) || []).length);
  var sample = sa.match(/\d+ \d+ obj[\s\S]{0,160}/);
  Logger.log('Перший об’єкт: ' + JSON.stringify(sample ? sample[0] : null));
  var merged = mergePdfs_([pa, pb], 'test.pdf');
  var ms = blobToBinary_(merged);
  Logger.log('Зшито: ' + merged.getBytes().length + ' байт; /Type /Page: ' + (ms.match(/\/Type\s*\/Page\b(?!s)/g) || []).length +
    '; MediaBox: ' + (ms.match(/\/MediaBox\s*\[[^\]]*\]/g) || []).join(' '));
  Logger.log('Перевірка цілісності: ' + JSON.stringify(pdfCheck_(ms)));
}

/** Діагностика: експорт плану Іванюка в PDF, XLSX, DOCX і перевірка параметрів сторінок. */
function testPlanExportAll() {
  var person = personByCode_('IVA');
  var settings = getSettings();
  var t0 = Date.now();
  ['pdf', 'xlsx', 'docx'].forEach(function (fmt) {
    var blob = exportPlan_(person, fmt, settings);
    var bytes = blob.getBytes().length;
    var msg = fmt.toUpperCase() + ': ' + bytes + ' байт, ' + Math.round((Date.now() - t0) / 1000) + ' с від початку';
    if (fmt === 'pdf') {
      var s = blobToBinary_(blob);
      var boxes = (s.match(/\/MediaBox\s*\[[^\]]*\]/g) || []).map(function (b) { return b.replace(/\s+/g, ' ').replace('/MediaBox ', ''); });
      var cnt = {}; boxes.forEach(function (b) { cnt[b] = (cnt[b] || 0) + 1; });
      msg += '; сторінки: ' + boxes.length + ' ' + JSON.stringify(cnt) + '; ' + JSON.stringify(pdfCheck_(s));
    } else {
      var files = Utilities.unzip(blob.setContentType('application/zip'));
      if (fmt === 'docx') {
        var st = files.filter(function (f) { return f.getName() === 'word/settings.xml'; })[0].getDataAsString();
        var doc = files.filter(function (f) { return f.getName() === 'word/document.xml'; })[0].getDataAsString();
        msg += '; mirrorMargins=' + (st.indexOf('<w:mirrorMargins/>') !== -1) + '; розділів=' + (doc.match(/<w:sectPr>/g) || []).length +
          '; альбомних=' + (doc.match(/w:orient="landscape"/g) || []).length;
      } else {
        var info = [];
        files.forEach(function (f) {
          if (!/^xl\/worksheets\/sheet\d+\.xml$/.test(f.getName())) return;
          var t = f.getDataAsString('UTF-8');
          var m = t.match(/<pageMargins[^>]*>/), o = t.match(/orientation="(\w+)"/);
          var l = m && m[0].match(/left="([^"]*)"/), r = m && m[0].match(/right="([^"]*)"/);
          info.push((o ? o[1][0] : '?') + ' L' + (l ? l[1] : '?') + '/R' + (r ? r[1] : '?'));
        });
        msg += '; аркуші (орієнтація, поля): ' + info.join(' | ');
      }
    }
    Logger.log(msg);
  });
}
