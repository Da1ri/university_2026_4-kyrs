/**
 * Отримує об'єкт таблиці за збереженим SPREADSHEET_ID.
 */
function getSpreadsheet() {
  var props = PropertiesService.getScriptProperties();
  var spreadsheetId = props.getProperty("SPREADSHEET_ID");
  if (!spreadsheetId) {
    // перший запуск: беремо таблицю з тієї ж папки, що й скрипт
    spreadsheetId = storeSpreadsheetIdFromSameFolder();
  }
  return SpreadsheetApp.openById(spreadsheetId);
}

/**
 * Допоміжна функція для форматування імені викладача (якщо вона відсутня в інших файлах).
 * Обрізає посадку/титули, залишаючи лише ПІБ (до першої коми).
 */
function formatTeacherName(rawName) {
  if (!rawName) return "";
  return rawName.split(',')[0].trim();
}

/**
 * Зчитує дані про викладачів із листа SV.
 * - Колонка A (індекс 0): ПІБ викладача (з можливими посадами)
 * - Колонка B (індекс 1): Код викладача
 * - Колонка C (індекс 2): Email
 * 
 * @return {Array<Object>} Масив об'єктів { name, code, email }
 */
function getTeacherList() {
  guardAdmin_();
  const spreadsheet = getSpreadsheet();
  var svSheet = spreadsheet.getSheetByName(cfgSheet('shSV'));
  if (!svSheet) {
    throw new Error("Лист 'SV' не знайдено в таблиці.");
  }
  
  // Отримуємо всі відображувані дані
  var data = svSheet.getDataRange().getDisplayValues();
  var teachers = [];
  
  // Дані починаються з 4-го рядка (індекс 3)
  for (var i = 3; i < data.length; i++) {
    var rawName = data[i][0]; // Повне ім'я
    var name = formatTeacherName(rawName); // Очищене ім'я
    var code = data[i][1];   // Код викладача
    var email = data[i][2];  // Email (колонка C)
    
    if (code && code.trim() !== "") {
      teachers.push({
        name: name,
        code: code.trim(),
        email: email ? email.trim() : ""
      });
    }
  }
  
  return teachers;
}