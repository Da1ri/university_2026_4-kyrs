/**
 * Мінімальне зшивання PDF (без зовнішніх бібліотек, синхронне).
 * Працює з PDF, у яких об'єкти зберігаються звичайним способом (як у файлах, що створює
 * експорт Google Таблиць). PDF з об'єктними потоками (/ObjStm) не підтримуються.
 *
 * Вхід і вихід — «бінарні рядки»: кожен символ = один байт (ISO-8859-1).
 */

function pdfParseObjects_(s) {
  if (s.indexOf('/ObjStm') !== -1) throw new Error('PDF з об’єктними потоками не підтримується.');
  var objs = {};
  var re = /(\d+)\s+(\d+)\s+obj([\s\S]*?)endobj/g, m;
  while ((m = re.exec(s)) !== null) {
    var body = m[3];
    var si = body.indexOf('stream');
    var dict = si === -1 ? body : body.slice(0, si);
    var rest = si === -1 ? '' : body.slice(si);
    objs[m[1]] = { dict: dict, rest: rest };
  }
  return objs;
}

function pdfDictValue_(dict, key) {
  // значення ключа: посилання "N 0 R", масив [..] або слово/число
  var re = new RegExp('/' + key + '\\s*(\\d+\\s+0\\s+R|\\[[^\\]]*\\]|[^\\s/<>\\[\\]]+)');
  var m = dict.match(re);
  return m ? m[1] : null;
}

/** @param {string[]} docs бінарні рядки PDF; @return {string} бінарний рядок зшитого PDF */
function mergePdfBinary_(docs) {
  var pageObjs = [];       // [{num, text}]
  var out = [];            // серіалізовані об'єкти {num, text}
  var offset = 0;

  docs.forEach(function (s) {
    var objs = pdfParseObjects_(s);
    var maxNum = 0;
    Object.keys(objs).forEach(function (k) { maxNum = Math.max(maxNum, +k); });
    var shift = offset;
    var isPages = function (o) { return /\/Type\s*\/Pages\b/.test(o.dict); };
    var isCatalog = function (o) { return /\/Type\s*\/Catalog\b/.test(o.dict); };
    var isPage = function (o) { return /\/Type\s*\/Page\b(?!s)/.test(o.dict); };

    Object.keys(objs).forEach(function (k) {
      var o = objs[k];
      if (isCatalog(o) || isPages(o)) return;
      var dict = o.dict;
      if (isPage(o)) {
        // успадковані атрибути з вузлів /Pages
        var inherit = ['MediaBox', 'Resources', 'CropBox', 'Rotate'];
        var parentRef = pdfDictValue_(dict, 'Parent');
        inherit.forEach(function (key) {
          if (new RegExp('/' + key + '\\b').test(dict)) return;
          var ref = parentRef, guard = 0;
          while (ref && guard++ < 10) {
            var pn = ref.split(/\s+/)[0];
            var p = objs[pn];
            if (!p) break;
            var v = pdfDictValue_(p.dict, key);
            if (v) { dict = dict.replace(/>>\s*$/, '/' + key + ' ' + v.replace(/(\d+)\s+0\s+R/g, function (x, n) { return '@@' + n + '@@'; }) + '>>'); break; }
            ref = pdfDictValue_(p.dict, 'Parent');
          }
        });
        dict = dict.replace(/\/Parent\s*\d+\s+0\s+R/, '/Parent @@PAGES@@');
      }
      // перенумерація посилань тільки в словнику (потік не чіпаємо)
      dict = dict.replace(/(\d+)\s+0\s+R/g, function (x, n) { return (+n + shift) + ' 0 R'; });
      dict = dict.replace(/@@(\d+)@@/g, function (x, n) { return (+n + shift) + ' 0 R'; });
      var text = dict + o.rest;
      var num = +k + shift;
      if (isPage(o)) pageObjs.push({ num: num, text: text });
      else out.push({ num: num, text: text });
    });
    offset += maxNum;
  });

  var pagesNum = offset + 1, catalogNum = offset + 2;
  var fix = function (t) { return t.replace(/@@PAGES@@/g, pagesNum + ' 0 R'); };
  pageObjs.forEach(function (p) { out.push({ num: p.num, text: fix(p.text) }); });
  out.push({ num: pagesNum, text: '<< /Type /Pages /Count ' + pageObjs.length + ' /Kids [' +
    pageObjs.map(function (p) { return p.num + ' 0 R'; }).join(' ') + '] >>\n' });
  out.push({ num: catalogNum, text: '<< /Type /Catalog /Pages ' + pagesNum + ' 0 R >>\n' });

  out.sort(function (a, b) { return a.num - b.num; });
  var pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  var offsets = {};
  out.forEach(function (o) {
    offsets[o.num] = pdf.length;
    pdf += o.num + ' 0 obj\n' + o.text.replace(/^\s*/, '') + '\nendobj\n';
  });
  var xrefPos = pdf.length;
  var size = catalogNum + 1;
  pdf += 'xref\n0 ' + size + '\n0000000000 65535 f \n';
  for (var n = 1; n < size; n++) {
    var off = offsets[n];
    pdf += off === undefined ? '0000000000 65535 f \n' : ('0000000000' + off).slice(-10) + ' 00000 n \n';
  }
  pdf += 'trailer\n<< /Size ' + size + ' /Root ' + catalogNum + ' 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n';
  return pdf;
}

/** Перевірка цілісності: кількість посилань на неіснуючі об'єкти та сторінок. */
function pdfCheck_(s) {
  var objs = pdfParseObjects_(s), missing = 0, refs = 0;
  Object.keys(objs).forEach(function (k) {
    (objs[k].dict.match(/\d+\s+0\s+R/g) || []).forEach(function (r) {
      refs++;
      if (!objs[r.split(/\s+/)[0]]) missing++;
    });
  });
  var xrefOk = /startxref\s+(\d+)\s+%%EOF/.exec(s);
  var atXref = xrefOk ? s.substr(+xrefOk[1], 4) === 'xref' : false;
  return { objects: Object.keys(objs).length, refs: refs, missing: missing, xrefAtOffset: atXref };
}

if (typeof module !== 'undefined') module.exports = { mergePdfBinary_: mergePdfBinary_, pdfCheck_: pdfCheck_ };
