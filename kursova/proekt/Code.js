/**
 * Точка входу веб-застосунку: єдина сторінка viewer.html.
 * Адміністратори додатково бачать вкладку «Керування картками»;
 * доступ до даних і адмін-функцій перевіряється на сервері (config.js, workload.js).
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('viewer')
    .setTitle('Навантаження викладача')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function formatTeacherName(name) {
  if (!name) return "";
  // Розбиваємо рядок за комами
  let parts = name.split(",");
  // Повертаємо перший елемент, обрізавши пробіли
  return parts[0].trim();
}

/**
 * Повертає ID першої знайденої Google‑таблиці, що знаходиться у батьківській папці цього скрипту.
 * Якщо таблиці не знайдено, кидає помилку.
 */
function getSpreadsheetIdFromSameFolder() {
  // Отримуємо ID скрипту
  var scriptId = ScriptApp.getScriptId();
  // Отримуємо файл скрипту (standalone‑проект)
  var scriptFile = DriveApp.getFileById(scriptId);
  // Отримуємо батьківську папку цього файлу
  var parents = scriptFile.getParents();
  if (!parents.hasNext()) {
    throw new Error("Батьківська папка для скрипту не знайдена.");
  }
  var parentFolder = parents.next();
  
  // Шукаємо всі Google Sheets у цій папці
  var files = parentFolder.getFilesByType(MimeType.GOOGLE_SHEETS);
  if (!files.hasNext()) {
    throw new Error("У батьківській папці не знайдено Google таблиці.");
  }
  
  var spreadsheet = SpreadsheetApp.open(files.next());
  return spreadsheet.getId();
}
/**
 * Знаходить ID таблиці з тієї ж папки, що й скрипт, і зберігає його у Script Properties.
 * Повертає знайдений ID.
 */
function storeSpreadsheetIdFromSameFolder() {
  var id = getSpreadsheetIdFromSameFolder();
  PropertiesService.getScriptProperties().setProperty("SPREADSHEET_ID", id);
  return id;
}

/**
 * Повертає папку з назвою folderName, розташовану у тому ж батьківському каталозі,
 * де знаходиться таблиця (spreadsheet). Якщо така папка не існує, вона створюється.
 *
 * @param {Spreadsheet} spreadsheet - об’єкт таблиці.
 * @param {string} folderName - бажана назва папки (наприклад, "Teacher Cards").
 * @return {Folder} Об'єкт знайденої або створеної папки.
 */
function getTeacherCardsFolderInSameFolder(spreadsheet, folderName) {
  var file = DriveApp.getFileById(spreadsheet.getId());
  var parents = file.getParents();
  var parentFolder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  var folders = parentFolder.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  } else {
    return parentFolder.createFolder(folderName);
  }
}

function getSpreadsheetsInFolder() {
  guardAdmin_();
  // Отримуємо ID скрипту
  var scriptId = ScriptApp.getScriptId();
  // Отримуємо файл скрипту
  var scriptFile = DriveApp.getFileById(scriptId);
  // Отримуємо батьківську папку
  var parents = scriptFile.getParents();
  if (!parents.hasNext()) {
    throw new Error("Батьківська папка для скрипту не знайдена.");
  }
  var parentFolder = parents.next();
  
  // Шукаємо всі Google‑таблиці у цій папці
  var files = parentFolder.getFilesByType(MimeType.GOOGLE_SHEETS);
  var spreadsheets = [];
  while (files.hasNext()) {
    var file = files.next();
    spreadsheets.push({ id: file.getId(), name: file.getName() });
  }
  if (spreadsheets.length === 0) {
    throw new Error("У батьківській папці не знайдено Google таблиці.");
  }
  return spreadsheets;
}

function storeChosenSpreadsheetId(spreadsheetId) {
  guardAdmin_();
  if (!spreadsheetId) {
    throw new Error("SpreadsheetId не надано.");
  }
  PropertiesService.getScriptProperties().setProperty("SPREADSHEET_ID", spreadsheetId);
  return spreadsheetId;
}


function createSpreadsheetCopy() {
  guardAdmin_();
  // Отримуємо збережений ID таблиці
  var spreadsheetId = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (!spreadsheetId) {
    throw new Error("Не збережено ID таблиці. Будь ласка, оберіть таблицю перед створенням копії.");
  }
  
  // Отримуємо файл за ID
  var file = DriveApp.getFileById(spreadsheetId);
  var originalName = file.getName();
  
  // Форматуємо поточну дату та час (наприклад: 31.01.2025 14:30)
  var now = new Date();
  var formattedDate = Utilities.formatDate(now, Session.getScriptTimeZone(), "dd.MM.yyyy HH:mm");
  
  // Формуємо нову назву: оригінальна назва + (дата та час)
  var newName = originalName + " (" + formattedDate + ")";
  
  // Створюємо копію файлу з новою назвою
  var newFile = file.makeCopy(newName);
  return newFile.getId();
}
