function deleteTeacherCards(codes) {
  guardAdmin_();
  // Отримуємо таблицю за збереженим ID
  var spreadsheet = getSpreadsheet();
  
  codes.forEach(function(code) {
    var sheet = spreadsheet.getSheetByName(code);
    if (sheet) {
      spreadsheet.deleteSheet(sheet); // Видаляємо лист
    }
  });
}
