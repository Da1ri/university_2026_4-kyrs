/**
 * DOCX «Індивідуальний план» за шаблоном кафедри (13 аркушів → сторінки Word).
 * Усі аркуші — A4 портрет, крім «І. Навчальна робота» (альбомна, як у шаблоні).
 * Для двостороннього друку під скобу: дзеркальні поля (w:mirrorMargins),
 * внутрішнє поле 30 мм, зовнішнє 15 мм.
 *
 * Модуль складається з чистих функцій (без викликів сервісів Google), тому його
 * можна перевірити в Node.js і Word.
 */

var DOCX_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

// A4, twips (1 мм = 56,7)
var PG_PORTRAIT = { w: 11906, h: 16838 };
var MARGIN_INSIDE = 1701;  // 30 мм — біля корінця (скоби)
var MARGIN_OUTSIDE = 851;  // 15 мм

// Підписи граф 7–25 бланка (порядок як у шаблоні)
var PLAN_COLS = [
  [7, 'Читання лекцій'], [8, 'Проведення практичних занять'], [9, 'Проведення лабораторних занять'],
  [10, 'Проведення семінарських занять'], [11, 'Проведення індивідуальних занять'],
  [12, 'Проведення консультацій'], [13, 'Проведення екзаменаційних консультацій'],
  [14, 'Перевірка контрольних (модульних) робіт, що виконуються під час аудиторних занять'],
  [15, 'Перевірка контрольних (модульних) робіт, що виконуються під час самостійної роботи'],
  [16, 'рефератів, аналітичних оглядів, перекладів'],
  [17, 'розрахункових, графічних, розрахунково-графічних робіт'],
  [18, 'курсових проектів (робіт)'],
  [19, 'Проведення заліку'], [20, 'Проведення семестрових екзаменів'],
  [21, 'Керівництво навчальною і виробничою практикою'], [22, 'Проведення державних екзаменів'],
  [23, 'Керівництво, консультування, рецензування та проведення захисту дипломних проектів (робіт)'],
  [24, 'Керівництво аспірантами, здобувачами та стажуванням викладачів'], [25, 'В С Ь О Г О']
];

function xe_(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Абзац. o: sz (пт), b, i, u, jc, before, after, keep */
function dp_(text, o) {
  o = o || {};
  var ppr = '';
  if (o.before !== undefined || o.after !== undefined) {
    ppr += '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after || 0) + '"/>';
  }
  if (o.jc) ppr += '<w:jc w:val="' + o.jc + '"/>';
  // розмір знака абзацу, інакше порожні клітинки мають висоту 10 пт
  if (o.sz) ppr += '<w:rPr><w:sz w:val="' + Math.round(o.sz * 2) + '"/><w:szCs w:val="' + Math.round(o.sz * 2) + '"/></w:rPr>';
  var rpr = '';
  if (o.b) rpr += '<w:b/>';
  if (o.i) rpr += '<w:i/>';
  if (o.sz) rpr += '<w:sz w:val="' + Math.round(o.sz * 2) + '"/><w:szCs w:val="' + Math.round(o.sz * 2) + '"/>';
  if (o.u) rpr += '<w:u w:val="single"/>';
  var run = text === '' ? '' : '<w:r>' + (rpr ? '<w:rPr>' + rpr + '</w:rPr>' : '') +
    '<w:t xml:space="preserve">' + xe_(text) + '</w:t></w:r>';
  return '<w:p>' + (ppr ? '<w:pPr>' + ppr + '</w:pPr>' : '') + run + '</w:p>';
}

/** Клітинка. o: w, span, vm ('restart'|'cont'), vert, jc, sz, b, shade, noB (без рамок), bb (лише нижня рамка), valign */
function dc_(text, o) {
  o = o || {};
  var pr = '<w:tcW w:w="' + (o.w || 0) + '" w:type="dxa"/>';
  if (o.span > 1) pr += '<w:gridSpan w:val="' + o.span + '"/>';
  if (o.vm) pr += '<w:vMerge' + (o.vm === 'restart' ? ' w:val="restart"' : '') + '/>';
  if (o.noB) pr += '<w:tcBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="' + (o.bb ? 'single' : 'nil') + '" w:sz="4" w:space="0" w:color="000000"/><w:right w:val="nil"/></w:tcBorders>';
  if (o.shade) pr += '<w:shd w:val="clear" w:color="auto" w:fill="' + o.shade + '"/>';
  if (o.vert) pr += '<w:textDirection w:val="btLr"/>';
  pr += '<w:vAlign w:val="' + (o.valign || 'center') + '"/>';
  var inner;
  if (text && typeof text === 'object' && text.raw) inner = text.raw;
  else inner = dp_(text === undefined ? '' : text, { sz: o.sz || 8, b: o.b, i: o.i, jc: o.jc || 'center', before: 0, after: 0 });
  return '<w:tc><w:tcPr>' + pr + '</w:tcPr>' + inner + '</w:tc>';
}

function dr_(cells, h, exact) {
  var trpr = '<w:cantSplit/>' + (h ? '<w:trHeight w:val="' + h + '" w:hRule="' + (exact ? 'exact' : 'atLeast') + '"/>' : '');
  return '<w:tr><w:trPr>' + trpr + '</w:trPr>' + cells.join('') + '</w:tr>';
}

function dt_(rows, widths, o) {
  o = o || {};
  var total = widths.reduce(function (a, b) { return a + b; }, 0);
  var bd = o.noBorders ? '' :
    '<w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:left w:val="single" w:sz="4" w:space="0" w:color="000000"/>' +
    '<w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:right w:val="single" w:sz="4" w:space="0" w:color="000000"/>' +
    '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="000000"/></w:tblBorders>';
  return '<w:tbl><w:tblPr><w:tblW w:w="' + total + '" w:type="dxa"/><w:jc w:val="center"/>' + bd +
    '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="' + (o.padX || 40) + '" w:type="dxa"/>' +
    '<w:bottom w:w="0" w:type="dxa"/><w:right w:w="' + (o.padX || 40) + '" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
    '<w:tblGrid>' + widths.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>' +
    rowsJoin_(rows) + '</w:tbl>';
}
function rowsJoin_(rows) { return rows.join(''); }

/** Розрив розділу (кінець розділу: орієнтація та дзеркальні поля діють на попередні сторінки). */
function sect_(landscape) {
  var pg = landscape
    ? '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="340" w:right="' + MARGIN_OUTSIDE + '" w:bottom="340" w:left="' + MARGIN_INSIDE + '" w:header="227" w:footer="227" w:gutter="0"/>'
    : '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="680" w:right="' + MARGIN_OUTSIDE + '" w:bottom="680" w:left="' + MARGIN_INSIDE + '" w:header="340" w:footer="340" w:gutter="0"/>';
  return '<w:sectPr>' + pg + '</w:sectPr>';
}
function sectBreak_(landscape) { return '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr>' + sect_(landscape) + '</w:pPr></w:p>'; }

function numFmt_(v) {
  if (!v) return '';
  var n = Math.round(v * 100) / 100;
  return String(n).replace('.', ',');
}

// ---------------------------------------------------------------------------
// Сторінки
// ---------------------------------------------------------------------------

function ministryHead_() {
  return dp_('Міністерство освіти і науки України', { sz: 14, jc: 'center', before: 0, after: 60 }) +
    dp_('Кам’янець-Подільський національний університет імені Івана Огієнка', { sz: 14, jc: 'center', before: 0, after: 0 });
}

function facDeptTable_(d) {
  var w = [1600, 7754];
  var row = function (label, val) {
    return dr_([dc_(label, { w: w[0], noB: true, jc: 'left', sz: 12, b: true, valign: 'bottom' }),
      dc_(val, { w: w[1], noB: true, bb: true, jc: 'center', sz: 12, valign: 'bottom' })], 400);
  };
  return dt_([row('Факультет', d.faculty), row('Кафедра', d.dept)], w, { noBorders: true });
}

function nameLine_(d) {
  return dp_(d.name, { sz: 16, b: true, jc: 'center', before: 0, after: 0 }) +
    '<w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="1" w:color="000000"/></w:pBdr><w:spacing w:before="0" w:after="0"/><w:jc w:val="center"/></w:pPr>' +
    '<w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:t>(прізвище, ім’я, по батькові)</w:t></w:r></w:p>';
}

function pageTitle_(d) {
  return ministryHead_() + dp_('', { before: 2600, after: 0 }) + facDeptTable_(d) +
    dp_('', { before: 4200, after: 0 }) +
    dp_('ІНДИВІДУАЛЬНИЙ ПЛАН', { sz: 28, b: true, jc: 'center', before: 0, after: 120 }) +
    dp_('РОБОТИ ВИКЛАДАЧА ТА ЇЇ ОБЛІК', { sz: 16, b: true, jc: 'center', before: 0, after: 0 }) +
    dp_('', { before: 4300, after: 0 }) + nameLine_(d) + sectBreak_(false);
}

function pagePosts_(d) {
  var w = [1500, 2000, 1500, 1500, 1354, 1500];
  var head = ['Навчальний рік', 'Посада', 'Науковий ступінь', 'Вчене звання', 'Ставка або її частина', 'Примітка'];
  var rows = [dr_(head.map(function (h, i) { return dc_(h, { w: w[i], sz: 10, b: true }); }), 700)];
  for (var i = 0; i < 5; i++) {
    var vals = i === 0 ? [d.yearText, d.position, d.degree || '', d.title || '', d.rate || '', ''] :
      ['20___ / 20___', '', '', '', '', ''];
    rows.push(dr_(vals.map(function (v, k) { return dc_(v, { w: w[k], sz: 10 }); }), 600));
  }
  return ministryHead_() + dp_('', { before: 1600, after: 0 }) + facDeptTable_(d) +
    dp_('', { before: 2400, after: 0 }) +
    dp_('ІНДИВІДУАЛЬНИЙ ПЛАН', { sz: 22, b: true, jc: 'center', before: 0, after: 100 }) +
    dp_('РОБОТИ ВИКЛАДАЧА ТА ЇЇ ОБЛІК', { sz: 14, b: true, jc: 'center', before: 0, after: 0 }) +
    dp_('', { before: 1500, after: 0 }) + nameLine_(d) +
    dp_('', { before: 1400, after: 0 }) + dt_(rows, w) + sectBreak_(false);
}

/** Таблиця підписів: Викладач / Завідувач кафедри. */
function sigTable_(label, name, widths) {
  var w = widths || [1500, 2200, 300, 2800];
  var line = function (v, bb, ww) { return dc_(v, { w: ww, noB: true, bb: bb, sz: 10, jc: 'center', valign: 'bottom' }); };
  return dt_([
    dr_([dc_(label, { w: w[0], noB: true, sz: 10, b: true, jc: 'left', valign: 'bottom' }), line('', true, w[1]), line('', false, w[2]), line(name, true, w[3])], 360),
    dr_([line('', false, w[0]), dc_('(підпис)', { w: w[1], noB: true, sz: 7 }), line('', false, w[2]), dc_('(прізвище та ініціали)', { w: w[3], noB: true, sz: 7 })], 200)
  ], w, { noBorders: true });
}

function pageFreeForm_(heading, cols, d, nRows, rowH) {
  // cols: [{t:'заголовок', w:ширина}]
  var widths = cols.map(function (c) { return c.w; });
  var rows = [dr_(cols.map(function (c) { return dc_(c.t, { w: c.w, sz: 9, b: true }); }), 700),
    dr_(cols.map(function (c, i) { return dc_(String(i + 1), { w: c.w, sz: 8 }); }), 240)];
  for (var i = 0; i < nRows; i++) rows.push(dr_(cols.map(function (c) { return dc_('', { w: c.w }); }), rowH));
  return dp_(heading, { sz: 12, b: true, jc: 'center', before: 0, after: 120 }) + dt_(rows, widths);
}

function pageWork_(roman, name, d, resultTitle) {
  var cols = [{ t: '№ з/п', w: 500 }, { t: 'Зміст', w: 3700 }, { t: resultTitle, w: 2300 }, { t: 'Термін виконання', w: 1500 }, { t: 'Позначка про виконання', w: 1354 }];
  return pageFreeForm_(roman + ' ' + name + ' на ' + d.yearText + ' навчальний рік', cols, d, 16, 640) +
    dp_('', { before: 200, after: 0 }) + sigTable_('Викладач', d.name) + dp_('', { before: 120, after: 0 }) +
    sigTable_('Завідувач кафедри', d.head) + sectBreak_(false);
}

function pageChanges_(d) {
  var cols = [{ t: 'Дата, вид робіт', w: 2400 }, { t: 'Зміст внесених змін та їх обгрунтування', w: 4954 }, { t: 'Підпис завідувача кафедри', w: 2000 }];
  return pageFreeForm_('V. ПЕРЕЛІК ЗМІН У ПЛАНІ РОБОТИ ВИКЛАДАЧА', cols, d, 31, 440) + sectBreak_(false);
}
function pageConclusion_(d) {
  var cols = [{ t: 'Навчальний рік, семестр', w: 2400 }, { t: 'Зміст', w: 4954 }, { t: 'Підпис завідувача кафедри', w: 2000 }];
  return pageFreeForm_('VI. ВИСНОВОК ПРО ВИКОНАННЯ ПЛАНУ', cols, d, 31, 440) + sectBreak_(false);
}
function pageRemarks_(d) {
  var cols = [{ t: 'Дата', w: 1800 }, { t: 'Зміст зауважень', w: 5554 }, { t: 'Підпис', w: 2000 }];
  var notes = [
    'Примітки:',
    '1. Форму призначено для планування персональної роботи викладача на навчальний рік.',
    '2. Наукова робота здійснюється і планується з урахуванням етапів програми наукових досліджень.',
    '3. План розглядається і затверджується на засіданні кафедри. Плани завідувачів кафедр затверджуються першим проректором.',
    '4. Узагальнений облік виконання плану ведеться на цьому самому бланку. Фактичне виконання плану візується завідувачем кафедрою. Після завершення семестру, навчального року або терміну дії трудового договору (контракту) завідувач кафедри дає висновок про виконання робіт за планом і про роботу викладача в цілому.'
  ];
  return pageFreeForm_('VII. ЗАУВАЖЕННЯ ОСІБ, ЯКІ ПЕРЕВІРЯЮТЬ РОБОТУ КАФЕДРИ', cols, d, 20, 440) +
    dp_('', { before: 160, after: 0 }) +
    notes.map(function (t, i) { return dp_(t, { sz: 9, b: i === 0, jc: 'left', before: 0, after: 40 }); }).join('');
}

// ---------------------------------------------------------------------------
// «І. Навчальна робота» (альбомна)
// ---------------------------------------------------------------------------

function sumP_(rows) {
  var t = {};
  rows.forEach(function (r) { Object.keys(r.p).forEach(function (k) { t[k] = (t[k] || 0) + r.p[k]; }); });
  return t;
}
function addP_(a, b) {
  var t = {};
  [a, b].forEach(function (x) { Object.keys(x).forEach(function (k) { t[k] = (t[k] || 0) + x[k]; }); });
  return t;
}

function pageStudy_(d, blocks) {
  var SLOTS = 9, RH = 142, FS = 6;
  var wFixed = [380, 340, 2500, 1350, 360, 400, 720];
  var usable = 16838 - MARGIN_INSIDE - MARGIN_OUTSIDE;
  var cw = Math.floor((usable - wFixed.reduce(function (a, b) { return a + b; }, 0)) / 38);
  var widths = wFixed.concat(Array.apply(null, Array(38)).map(function () { return cw; }));
  var fixedHead = ['Форма навчання', '№ з/п', 'Назви навчальних дисциплін і видів навчальної роботи',
    'Напрям підготовки, спеціальність, факультет', 'Курс навчання', 'Кількість студентів', 'Шифр груп (потоків)'];
  var vertFixed = [true, true, false, false, true, true, false];

  var r1 = [], r2 = [], r3 = [], r4 = [];
  fixedHead.forEach(function (t, i) {
    r1.push(dc_(t, { w: wFixed[i], vm: 'restart', vert: vertFixed[i], sz: FS + 1 }));
    r2.push(dc_('', { w: wFixed[i], vm: 'cont' }));
    r3.push(dc_('', { w: wFixed[i], vm: 'cont' }));
    r4.push(dc_(String(i + 1), { w: wFixed[i], sz: FS }));
  });
  PLAN_COLS.forEach(function (c, idx) {
    var p = c[0];
    var span2 = cw * 2;
    if (p === 16) {
      r1.push(dc_('Керівництво і приймання індивідуальних завдань', { w: span2 * 3, span: 6, sz: FS, b: true }));
    }
    if (p >= 16 && p <= 18) {
      r2.push(dc_(c[1], { w: span2, span: 2, vert: true, sz: FS }));
    } else {
      r1.push(dc_(c[1], { w: span2, span: 2, vm: 'restart', vert: true, sz: p === 25 ? FS + 1 : FS, b: p === 25 }));
      r2.push(dc_('', { w: span2, span: 2, vm: 'cont' }));
    }
    r3.push(dc_('пл.', { w: cw, sz: FS }), dc_('вк.', { w: cw, sz: FS }));
    r4.push(dc_(String(p), { w: span2, span: 2, sz: FS }));
  });
  var rows = [dr_(r1, 420), dr_(r2, 1500, true), dr_(r3, 180), dr_(r4, 170)];

  var vals = function (p) {
    var out = [];
    for (var par = 7; par <= 25; par++) { out.push(dc_(numFmt_(p[par]), { w: cw, sz: FS })); out.push(dc_('', { w: cw, sz: FS })); }
    return out;
  };
  var totalRow = function (label, p, bold) {
    var wl = wFixed.reduce(function (a, b) { return a + b; }, 0);
    return dr_([dc_(label, { w: wl, span: 7, sz: FS + 1, b: bold !== false, jc: 'center' })].concat(vals(p)), RH, true);
  };
  var blockRows = function (list, label) {
    var n = Math.max(SLOTS, list.length), out = [];
    for (var i = 0; i < n; i++) {
      var r = list[i];
      var cells = [dc_(i === 0 ? label : '', { w: wFixed[0], vm: i === 0 ? 'restart' : 'cont', vert: true, sz: FS })];
      var base = r ? [r.idx, r.title, r.faculty, r.course, r.students, r.group] : ['', '', '', '', '', ''];
      base.forEach(function (v, k) {
        cells.push(dc_(v, { w: wFixed[k + 1], sz: FS, jc: k === 1 || k === 2 ? 'left' : 'center' }));
      });
      cells = cells.concat(vals(r ? r.p : {}));
      out.push(dr_(cells, RH, !r));
    }
    return out;
  };
  var withIdx = function (list) { return list.map(function (r, i) { var c = {}; Object.keys(r).forEach(function (k) { c[k] = r[k]; }); c.idx = i + 1; return c; }); };
  var tot = {};
  ['s1d', 's1z', 's2d', 's2z'].forEach(function (k) { tot[k] = sumP_(blocks[k]); });
  var s1 = addP_(tot.s1d, tot.s1z), s2 = addP_(tot.s2d, tot.s2z);

  rows = rows.concat(blockRows(withIdx(blocks.s1d), 'денна'), [totalRow('Всього', tot.s1d)],
    blockRows(withIdx(blocks.s1z), 'заочна, екстернат'), [totalRow('Всього', tot.s1z), totalRow('Разом за I семестр', s1)],
    blockRows(withIdx(blocks.s2d), 'денна'), [totalRow('Всього', tot.s2d)],
    blockRows(withIdx(blocks.s2z), 'заочна, екстернат'), [totalRow('Всього', tot.s2z), totalRow('Разом за II семестр', s2),
      totalRow('Разом за навчальний рік (денна)', addP_(tot.s1d, tot.s2d)),
      totalRow('Разом за навчальний рік (заочна, екстернат)', addP_(tot.s1z, tot.s2z)),
      totalRow('Всього за навчальний рік', addP_(s1, s2))]);

  var foot = dt_([dr_([
    dc_('Затверджено на засіданні кафедри «____» ________________ 20___ року', { w: 7000, noB: true, jc: 'left', sz: 8, b: true }),
    dc_('Протокол № ________', { w: usable - 7000, noB: true, jc: 'right', sz: 8, b: true })], 260)], [7000, usable - 7000], { noBorders: true });
  var sig = dt_([dr_([
    dc_('Викладач', { w: 900, noB: true, jc: 'left', sz: 8, b: true, valign: 'bottom' }),
    dc_('', { w: 1800, noB: true, bb: true }), dc_('', { w: 200, noB: true }),
    dc_(d.name, { w: 2800, noB: true, bb: true, sz: 8, valign: 'bottom' }),
    dc_('', { w: 1700, noB: true }),
    dc_('Завідувач кафедри', { w: 1500, noB: true, jc: 'left', sz: 8, b: true, valign: 'bottom' }),
    dc_('', { w: 1800, noB: true, bb: true }), dc_('', { w: 200, noB: true }),
    dc_(d.head, { w: 2800, noB: true, bb: true, sz: 8, valign: 'bottom' })], 280),
    dr_([dc_('', { w: 900, noB: true }), dc_('(підпис)', { w: 1800, noB: true, sz: 6 }), dc_('', { w: 200, noB: true }),
      dc_('(прізвище та ініціали)', { w: 2800, noB: true, sz: 6 }), dc_('', { w: 1700, noB: true }), dc_('', { w: 1500, noB: true }),
      dc_('(підпис)', { w: 1800, noB: true, sz: 6 }), dc_('', { w: 200, noB: true }), dc_('(прізвище та ініціали)', { w: 2800, noB: true, sz: 6 })], 180)
  ], [900, 1800, 200, 2800, 1700, 1500, 1800, 200, 2800], { noBorders: true });

  return dp_('І. НАВЧАЛЬНА РОБОТА на ' + d.yearText + ' навчальний рік', { sz: 10, b: true, jc: 'center', before: 0, after: 40 }) +
    dt_(rows, widths, { padX: 15 }) + foot + sig + sectBreak_(true);
}

// ---------------------------------------------------------------------------
// Збірка документа
// ---------------------------------------------------------------------------

/**
 * @param {Object} d { faculty, dept, name, position, rate, head, yearText }
 * @param {Object} blocks { s1d, s1z, s2d, s2z } — як planBlocks_()
 */
function planDocumentXml_(d, blocks) {
  var body = pageTitle_(d) + pagePosts_(d) + pageStudy_(d, blocks) +
    pageWork_('ІІ.', 'МЕТОДИЧНА РОБОТА', d, 'Підсумковий результат (рукопис, друкована праця, обсяг, тираж тощо)') +
    pageWork_('ІІІ.', 'НАУКОВА РОБОТА', d, 'Підсумковий результат (рукопис, друкована праця, обсяг, тираж тощо)') +
    pageWork_('IV.', 'ОРГАНІЗАЦІЙНА РОБОТА', d, 'Підсумковий результат') +
    pageChanges_(d) + pageConclusion_(d) + pageRemarks_(d);
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + DOCX_NS + '><w:body>' + body + sect_(false) + '</w:body></w:document>';
}

function docxStaticParts_() {
  var T = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
  var rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  return {
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="' + T + 'document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="' + T + 'styles+xml"/>' +
      '<Override PartName="/word/settings.xml" ContentType="' + T + 'settings+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="' + rel + 'officeDocument" Target="word/document.xml"/></Relationships>',
    'word/_rels/document.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="' + rel + 'styles" Target="styles.xml"/><Relationship Id="rId2" Type="' + rel + 'settings" Target="settings.xml"/></Relationships>',
    'word/styles.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ' + DOCX_NS + '><w:docDefaults><w:rPrDefault><w:rPr>' +
      '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="uk-UA"/></w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>',
    'word/settings.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings ' + DOCX_NS + '><w:mirrorMargins/><w:defaultTabStop w:val="708"/>' +
      '<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>'
  };
}

if (typeof module !== 'undefined') {
  module.exports = { planDocumentXml_: planDocumentXml_, docxStaticParts_: docxStaticParts_ };
}
