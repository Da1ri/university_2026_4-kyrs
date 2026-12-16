/**
 * Налаштування кафедри та ролі користувачів.
 *
 * Усе, що відрізняється від кафедри до кафедри (назва, факультет, адміни,
 * назви аркушів), зберігається на аркуші «Налаштування» в таблиці,
 * тому для іншої кафедри код змінювати не потрібно.
 */

var SETTINGS_SHEET = 'Налаштування';

// ключ у коді -> [підпис у таблиці, значення за замовчуванням]
var SETTINGS_DEFS = {
  dept:      ['Назва кафедри', 'комп’ютерних наук'],
  faculty:   ['Факультет', 'Фізико-математичний'],
  head:      ['Завідувач кафедри', ''],
  year:      ['Навчальний рік (наприклад 2026/2027)', ''],
  admins:    ['Адміністратори (пошти через кому)', 'kn1b23.serebrianskyi@kpnu.edu.ua, m1b21.kozlovsky@kpnu.edu.ua, wivanyuk@kpnu.edu.ua'],
  tplId:     ['ID таблиці-шаблону індивідуального плану', ''],
  shSV:      ['Аркуш викладачів', 'SV'],
  shCard:    ['Аркуш-шаблон картки', 'Kartka'],
  shK1:      ['Аркуш курсових, 1 семестр', 'K_d_1'],
  shK2:      ['Аркуш курсових, 2 семестр', 'K_d_2'],
  shNS1:     ['Аркуш денної форми, 1 семестр', 'N_d_s1'],
  shNS2:     ['Аркуш денної форми, 2 семестр', 'N_d_s2'],
  shNZ1:     ['Аркуш заочної форми, 1 семестр', 'N_d_z1'],
  shNZ2:     ['Аркуш заочної форми, 2 семестр', 'N_d_z2']
};

/** Академічний рік за замовчуванням (з вересня — поточний/наступний). */
function defaultAcademicYear_() {
  var d = new Date();
  var y = d.getFullYear();
  return d.getMonth() >= 7 ? (y + '/' + (y + 1)) : ((y - 1) + '/' + y);
}

/** Створює аркуш «Налаштування» зі значеннями за замовчуванням. */
function createSettingsSheet_(ss) {
  var sh = ss.insertSheet(SETTINGS_SHEET);
  var owner = '';
  try { owner = Session.getEffectiveUser().getEmail(); } catch (e) {}
  var rows = [['Параметр', 'Значення']];
  Object.keys(SETTINGS_DEFS).forEach(function (k) {
    var v = SETTINGS_DEFS[k][1];
    if (k === 'year') v = defaultAcademicYear_();
    rows.push([SETTINGS_DEFS[k][0], v]);
  });
  sh.getRange(1, 1, rows.length, 2).setValues(rows);
  sh.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#e8eaf6');
  sh.setColumnWidth(1, 330);
  sh.setColumnWidth(2, 420);
  sh.setFrozenRows(1);
  return sh;
}

/** Запустіть один раз вручну: створює аркуш «Налаштування» зі значеннями за замовчуванням. */
function setupSettings() {
  var ss = getSpreadsheet();
  if (!ss.getSheetByName(SETTINGS_SHEET)) createSettingsSheet_(ss);
  return getSettings();
}

/** Повертає об'єкт з усіма налаштуваннями (ключі з SETTINGS_DEFS). */
function getSettings() {
  var ss = getSpreadsheet();
  var sh = ss.getSheetByName(SETTINGS_SHEET) || createSettingsSheet_(ss);
  var data = sh.getDataRange().getDisplayValues();
  var byLabel = {};
  for (var i = 1; i < data.length; i++) {
    var label = String(data[i][0] || '').trim();
    if (label) byLabel[label] = String(data[i][1] || '').trim();
  }
  var out = {};
  Object.keys(SETTINGS_DEFS).forEach(function (k) {
    var label = SETTINGS_DEFS[k][0];
    var v = byLabel[label];
    out[k] = (v !== undefined && v !== '') ? v : SETTINGS_DEFS[k][1];
  });
  if (!out.year) out.year = defaultAcademicYear_();
  return out;
}

/** Назва аркуша за ключем (shSV, shCard, shK1 ...). */
function cfgSheet(key) {
  return getSettings()[key];
}

// ---------------------------------------------------------------------------
// Ролі
// ---------------------------------------------------------------------------

/** Пошта користувача, що відкрив застосунок (порожня, якщо не визначено). */
function currentEmail_() {
  var e = '';
  try { e = Session.getActiveUser().getEmail(); } catch (x) {}
  return String(e || '').trim().toLowerCase();
}

function adminList_() {
  var list = getSettings().admins.split(/[,;\s]+/).map(function (s) { return s.trim().toLowerCase(); })
    .filter(function (s) { return s; });
  try {
    var owner = Session.getEffectiveUser().getEmail();
    if (owner) list.push(owner.toLowerCase());
  } catch (e) {}
  return list;
}

function isAdmin_(email) {
  email = email || currentEmail_();
  return !!email && adminList_().indexOf(email) !== -1;
}

function requireAdmin_() {
  if (!isAdmin_()) throw new Error('Недостатньо прав: потрібен доступ адміністратора.');
}

/** Прапорець для внутрішніх викликів адмін-функцій (не доступний клієнту). */
var __internalCall = false;
function guardAdmin_() {
  if (!__internalCall) requireAdmin_();
}
