/**
 * Пошук викладачів, читання заповнених карток навантаження та
 * серверні функції веб-сторінки перегляду (viewer.html).
 */

// Короткі назви видів роботи для 13 колонок картки (K..W та Y..AK)
var WORK_TYPES = [
  'Лекції', 'Практичні / семінари', 'Лабораторні', 'Консультації',
  'Екзаменаційні консультації', 'Курсові роботи', 'Семестрові екзамени',
  'Практика', 'Дипломні роботи', 'Захист дипломних', 'Атестація (екзамен)',
  'Аспіранти', 'Докторанти'
];

// ---------------------------------------------------------------------------
// Допоміжне
// ---------------------------------------------------------------------------

function num_(x) {
  if (x === null || x === undefined || x === '') return 0;
  var n = parseFloat(String(x).replace(/\s/g, '').replace(',', '.'));
  return isNaN(n) ? 0 : n;
}

function normName_(s) {
  return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[’'`ʼ]/g, '')
    .replace(/[^a-zа-яіїєґ0-9@._-]+/g, '');
}

/** "Іванюк В.А., доцент, гарант" -> { name, position } */
function splitFullName_(full) {
  var parts = String(full || '').split(',').map(function (s) { return s.trim(); });
  var name = parts[0] || '';
  var rest = parts.slice(1).filter(function (s) { return s; });
  return { name: name, position: rest.join(', ') };
}

// ---------------------------------------------------------------------------
// Викладачі (аркуш SV)
// ---------------------------------------------------------------------------

/** Усі рядки SV: { code, name, position, email, rate, kind }. */
function readTeacherEntries_() {
  var ss = getSpreadsheet();
  var sh = ss.getSheetByName(cfgSheet('shSV'));
  if (!sh) throw new Error('Аркуш викладачів не знайдено: ' + cfgSheet('shSV'));
  var data = sh.getDataRange().getDisplayValues();
  var out = [];
  for (var i = 3; i < data.length; i++) {
    var code = String(data[i][1] || '').trim();
    if (!code) continue;
    var sn = splitFullName_(data[i][0]);
    out.push({
      code: code,
      name: sn.name,
      position: sn.position,
      email: String(data[i][2] || '').trim().toLowerCase(),
      rate: num_(data[i][3]),
      kind: String(data[i][6] || '').trim()
    });
  }
  return out;
}

/** Групує рядки SV в людей (за ПІБ). */
function groupPeople_(entries) {
  var map = {}, order = [];
  entries.forEach(function (e) {
    var key = normName_(e.name);
    if (!key) return;
    if (!map[key]) {
      map[key] = { key: key, name: e.name, position: e.position, email: '', codes: [] };
      order.push(key);
    }
    var p = map[key];
    if (e.email && !p.email) p.email = e.email;
    if (!p.position && e.position) p.position = e.position;
    p.codes.push({ code: e.code, rate: e.rate, kind: e.kind });
  });
  return order.map(function (k) { return map[k]; });
}

function allPeople_() { return groupPeople_(readTeacherEntries_()); }

/** Люди, до яких має доступ поточний користувач (адмін — усі, інші — лише своя пошта). */
function visiblePeople_() {
  var email = currentEmail_();
  var people = allPeople_();
  if (isAdmin_(email)) return people;
  if (!email) return [];
  return people.filter(function (p) { return p.email === email; });
}

function findPerson_(key) {
  var list = visiblePeople_();
  for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
  throw new Error('Викладача не знайдено або немає доступу.');
}

// ---------------------------------------------------------------------------
// Читання картки
// ---------------------------------------------------------------------------

/**
 * Розбирає значення аркуша картки (двовимірний масив, getDisplayValues()).
 * Чиста функція — не залежить від SpreadsheetApp.
 */
function parseCardValues_(v) {
  var res = { annual: 0, disciplines: [], totals: {}, header: '', filled: false };
  if (!v || !v.length) return res;

  // загальне річне навантаження: рядок із "Загальне річне навантаження", колонка C
  for (var r = 0; r < Math.min(v.length, 20); r++) {
    if (String(v[r][0] || '').indexOf('Загальне річне навантаження') !== -1) {
      res.annual = num_(v[r][2]);
      break;
    }
  }

  // рядок із підписами видів роботи (колонка K = «Читання лекцій»)
  var hdr = -1;
  for (r = 0; r < Math.min(v.length, 30); r++) {
    if (String(v[r][10] || '').trim() === 'Читання лекцій') { hdr = r; break; }
  }
  if (hdr < 0) return res;
  // у заповненій картці перші 8 рядків видалено, шапка видів роботи стоїть у ~14 рядку (у порожній — у 22-му)
  res.filled = hdr < 18;

  // підсумкові рядки та кінець даних
  var end = v.length;
  for (r = hdr + 1; r < v.length; r++) {
    var lab = String(v[r][6] || '').trim();
    if (lab === 'Денна форма' || lab === 'Заочна форма' || lab === 'Разом') {
      if (end === v.length) end = r;
      var key = lab === 'Денна форма' ? 'd' : (lab === 'Заочна форма' ? 'z' : 'all');
      res.totals[key] = rowHours_(v[r]);
    }
  }

  for (r = hdr + 1; r < end; r++) {
    var row = v[r];
    var title = String(row[2] || '').trim();
    if (!title || !/^\d+$/.test(String(row[0] || '').trim())) continue;
    var h = rowHours_(row);
    res.disciplines.push({
      n: String(row[0]).trim(),
      title: title,
      faculty: String(row[3] || '').trim(),
      course: String(row[4] || '').trim(),
      students: String(row[5] || '').trim(),
      group: String(row[6] || '').trim(),
      streams: String(row[7] || '').trim(),
      groups: String(row[8] || '').trim(),
      subgroups: String(row[9] || '').trim(),
      form: String(row[39] || '').trim() === 'z' ? 'z' : 'd',
      s1: h.s1, s2: h.s2, s1total: h.s1total, s2total: h.s2total, total: h.total
    });
  }
  return res;
}

/** Години одного рядка: 13 колонок I семестру, 13 колонок II семестру й підсумки. */
function rowHours_(row) {
  var s1 = [], s2 = [], i;
  for (i = 0; i < 13; i++) s1.push(num_(row[10 + i]));
  for (i = 0; i < 13; i++) s2.push(num_(row[24 + i]));
  var s1t = s1.reduce(function (a, b) { return a + b; }, 0);
  var s2t = s2.reduce(function (a, b) { return a + b; }, 0);
  return { s1: s1, s2: s2, s1total: s1t, s2total: s2t, total: s1t + s2t };
}

/** Повертає аркуш картки; якщо його ще немає — створює й заповнює. */
function ensureCardSheet_(code, forceRefresh) {
  var ss = getSpreadsheet();
  var sh = ss.getSheetByName(code);
  if (sh && !forceRefresh) return sh;
  __internalCall = true;
  try {
    createTeacherCards([code]);
    fillTeacherCards([code]);
  } finally {
    __internalCall = false;
  }
  SpreadsheetApp.flush();
  return ss.getSheetByName(code);
}

function readCard_(code, forceRefresh) {
  var sh = ensureCardSheet_(code, forceRefresh);
  var parsed = parseCardValues_(sh.getDataRange().getDisplayValues());
  if (!parsed.filled && !forceRefresh) {
    // картку створено, але ще не заповнено — заповнюємо
    sh = ensureCardSheet_(code, true);
    parsed = parseCardValues_(sh.getDataRange().getDisplayValues());
  }
  parsed.code = code;
  parsed.gid = sh.getSheetId();
  return parsed;
}

// ---------------------------------------------------------------------------
// API для сторінки перегляду
// ---------------------------------------------------------------------------

function getAppContext() {
  var email = currentEmail_();
  var s = getSettings();
  var admin = isAdmin_(email);
  var people = visiblePeople_();
  var url = '';
  try { url = ScriptApp.getService().getUrl(); } catch (e) {}
  return {
    email: email,
    role: email ? (admin ? 'admin' : (people.length ? 'teacher' : 'unknown')) : 'noemail',
    dept: s.dept, faculty: s.faculty, year: s.year,
    planAvailable: !!s.tplId,
    adminUrl: admin ? (url + '?page=admin') : '',
    workTypes: WORK_TYPES,
    ownKey: (!admin && people.length) ? people[0].key : ''
  };
}

/** Пошук викладачів. Для адміна — за ПІБ, поштою чи кодом; для викладача — лише власний запис. */
function searchTeachers(query) {
  var people = visiblePeople_();
  var q = normName_(query);
  if (isAdmin_() && q) {
    people = people.filter(function (p) {
      var hay = normName_(p.name + ' ' + p.email + ' ' + p.codes.map(function (c) { return c.code; }).join(' '));
      // всі слова запиту мають зустрічатися
      return String(query).toLowerCase().split(/\s+/).filter(function (t) { return t; })
        .every(function (t) { return hay.indexOf(normName_(t)) !== -1; });
    });
  } else if (isAdmin_()) {
    people = people.slice(0, 30);
  }
  return people.slice(0, 30);
}

/** Навантаження викладача (усі його коди/ставки). */
function getWorkload(personKey, forceRefresh) {
  var p = findPerson_(personKey);
  if (forceRefresh) requireAdmin_();
  var cards = p.codes.map(function (c) {
    var card = readCard_(c.code, !!forceRefresh);
    card.rate = c.rate; card.kind = c.kind;
    return card;
  }).filter(function (c) { return c.disciplines.length > 0; });
  var sum = { s1: 0, s2: 0, d: 0, z: 0, total: 0 };
  cards.forEach(function (c) {
    c.disciplines.forEach(function (d) {
      sum.s1 += d.s1total; sum.s2 += d.s2total; sum.total += d.total;
      if (d.form === 'z') sum.z += d.total; else sum.d += d.total;
    });
  });
  return {
    person: { key: p.key, name: p.name, position: p.position, email: p.email, codes: p.codes },
    cards: cards, summary: sum, year: getSettings().year
  };
}
