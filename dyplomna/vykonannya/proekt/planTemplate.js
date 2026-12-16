/**
 * Шаблон «Індивідуальний план»: підготовка до друку.
 * Ліве і праве поля однакові (19 мм), щоб скріпка не зачепила таблицю на жодній стороні аркуша
 * при двосторонньому друці. Орієнтація аркушів зберігається як у шаблоні:
 * «І. Навчальна робота» — альбомна, решта — портретна A4.
 */

// Файл шаблону в Google Диску (завантажений XLSX)
var PLAN_TEMPLATE_SOURCE_ID = '1FWJpvfv-KxyRjLFAu3dytrXDEQ1gF15L';
var PLAN_SIDE_MARGIN_IN = '0.75'; // 19 мм

/** Прибирає з імені файлу зайве й повертає назву аркуша налаштувань. */
function setPlanTemplateId_(id) {
  var ss = getSpreadsheet();
  var sh = ss.getSheetByName(SETTINGS_SHEET) || createSettingsSheet_(ss);
  var label = SETTINGS_DEFS.tplId[0];
  var data = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === label) { sh.getRange(i + 1, 2).setValue(id); return; }
  }
  sh.appendRow([label, id]);
}

/** Виставляє однакові бокові поля у всіх аркушах XLSX (змінює XML у архіві). */
function patchXlsxMargins_(blob) {
  var files = Utilities.unzip(blob.setContentType('application/zip'));
  var n = 0;
  files.forEach(function (f, i) {
    if (!/^xl\/worksheets\/sheet\d+\.xml$/.test(f.getName())) return;
    var t = f.getDataAsString('UTF-8');
    var t2 = t.replace(/<pageMargins[^>]*\/>/, function (m) {
      return m.replace(/left="[^"]*"/, 'left="' + PLAN_SIDE_MARGIN_IN + '"')
              .replace(/right="[^"]*"/, 'right="' + PLAN_SIDE_MARGIN_IN + '"');
    });
    if (t2 !== t) n++;
    files[i] = Utilities.newBlob(t2, 'application/xml', f.getName());
  });
  Logger.log('Полів змінено в аркушах: ' + n);
  return Utilities.zip(files, 'plan.xlsx');
}

/** Завантажує blob у Диск із конвертацією в Google Таблицю. */
function uploadAsSheet_(blob, name) {
  var boundary = 'b' + Date.now();
  var meta = JSON.stringify({ name: name, mimeType: 'application/vnd.google-apps.spreadsheet' });
  var pre = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta +
    '\r\n--' + boundary + '\r\nContent-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet\r\n\r\n';
  var post = '\r\n--' + boundary + '--';
  var bytes = Utilities.newBlob(pre).getBytes().concat(blob.getBytes()).concat(Utilities.newBlob(post).getBytes());
  var resp = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true', {
    method: 'post',
    contentType: 'multipart/related; boundary=' + boundary,
    payload: bytes,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });
  if (resp.getResponseCode() !== 200) throw new Error('Drive: ' + resp.getResponseCode() + ' ' + resp.getContentText().slice(0, 300));
  return JSON.parse(resp.getContentText()).id;
}

/** Один раз: конвертує шаблон у Google Таблицю з потрібними полями і записує tplId. */
function setupPlanTemplate() {
  var props = PropertiesService.getScriptProperties();
  var existing = props.getProperty('PLAN_TPL_ID');
  if (existing) {
    setPlanTemplateId_(existing);
    Logger.log('Шаблон уже підключено: ' + existing);
    return existing;
  }
  var src = DriveApp.getFileById(PLAN_TEMPLATE_SOURCE_ID);
  Logger.log('Джерело: ' + src.getName() + ' / ' + src.getMimeType());
  var blob = src.getBlob();
  var patched = patchXlsxMargins_(blob);
  var id = uploadAsSheet_(patched, 'Диплом — Шаблон індивідуального плану (Google Таблиця)');
  props.setProperty('PLAN_TPL_ID', id);
  setPlanTemplateId_(id);
  Logger.log('Створено шаблон: ' + id);
  return id;
}

/** Діагностика: експортує шаблон у PDF і виводить розміри сторінок (портрет/альбом). */
function testPlanTemplatePdf() {
  var s = getSettings();
  var blob = fetchExport_(sheetsUrl_(s.tplId, 'pdf', { gridlines: 'false', sheetnames: 'false', printtitle: 'false', pagenumbers: 'false' }));
  var txt = blob.getDataAsString('ISO-8859-1');
  var boxes = txt.match(/\/MediaBox\s*\[[^\]]*\]/g) || [];
  var counts = {};
  boxes.forEach(function (b) { var k = b.replace(/\s+/g, ' '); counts[k] = (counts[k] || 0) + 1; });
  Logger.log('Сторінок (MediaBox): ' + boxes.length + ' ' + JSON.stringify(counts));
  var xb = fetchExport_(sheetsUrl_(s.tplId, 'xlsx', {}));
  var files = Utilities.unzip(xb.setContentType('application/zip'));
  files.forEach(function (f) {
    if (!/^xl\/worksheets\/sheet\d+\.xml$/.test(f.getName())) return;
    var t = f.getDataAsString('UTF-8');
    var m1 = t.match(/<pageMargins[^>]*>/), m2 = t.match(/<pageSetup[^>]*>/);
    Logger.log(f.getName() + ' ' + (m1 ? m1[0] : '-') + ' ' + (m2 ? m2[0] : '-'));
  });
}
