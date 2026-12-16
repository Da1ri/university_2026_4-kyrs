function createTeacherCards(codes) {
  guardAdmin_();
  var spreadsheet = getSpreadsheet();

  var kartkaName = cfgSheet('shCard');
  var sheetKartka = spreadsheet.getSheetByName(kartkaName); // Шаблон для копіювання
  if (!sheetKartka) {
    throw new Error("Лист '" + kartkaName + "' не знайдено! Створіть шаблон картки з такою назвою.");
  }
  
  // Проходимо через список кодів викладачів
  codes.forEach(function(code) {
    // Перевіряємо, чи існує аркуш із таким ім'ям
    var existingSheet = spreadsheet.getSheetByName(code);
    if (existingSheet) {
      // Видаляємо, якщо існує
      spreadsheet.deleteSheet(existingSheet);
    }
    // Копіюємо шаблон і перейменовуємо
    var newSheet = sheetKartka.copyTo(spreadsheet);
    newSheet.setName(code);
  });
}
