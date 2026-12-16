/**
 * Очищує заповнення карточки викладача.
 * Для кожного викладача (аркуша) перевіряється стовпець A,
 * починаючи з 24-го рядка (де записується номер дисципліни).
 * Якщо знаходиться блок послідовно заповнених рядків, то у стовпцях 1–40 
 * очищаються лише ті частини, що відповідають даним для заповнення,
 * а стовпці X (24), AL (38) та AM (39) залишаються незмінними.
 *
 * @param {Array} selectedTeachers - масив кодів викладачів (імен аркушів)
 * @return {String} повідомлення про успішне очищення
 */
function deleteCardData(selectedTeachers) {
const spreadsheet = getSpreadsheet();
  
  selectedTeachers.forEach(function(teacherCode) {
    var teacherSheet = spreadsheet.getSheetByName(teacherCode);
    if (!teacherSheet) {
      throw new Error("Аркуш для викладача " + teacherCode + " не знайдено!");
    }
    
    var lastRow = teacherSheet.getLastRow();
    // Якщо даних для очищення немає (рядків менше 24), нічого не робимо
    if (lastRow < 24) return;
    
    // Отримуємо дані зі стовпця A (номер дисципліни) починаючи з 24-го рядка
    var data = teacherSheet.getRange(24, 1, lastRow - 23, 1).getValues();
    var filledCount = 0;
    
    // Рахуємо кількість послідовних непорожніх рядків (від 24-го рядка)
    for (var i = 0; i < data.length; i++) {
      if (data[i][0] !== "" && data[i][0] !== null) {
        filledCount++;
      } else {
        break;
      }
    }
    
    // Якщо знайдено заповнений блок, очищаємо його за сегментами, 
    // щоб не чіпати стовпці 24, 38 і 39.
    if (filledCount > 0) {
      // Очищуємо стовпці 1–23 (A:W)
      teacherSheet.getRange(24, 1, filledCount, 23).clearContent();
      // Очищуємо стовпці 25–37 (Y:AK); 37 - 25 + 1 = 13 стовпців
      teacherSheet.getRange(24, 25, filledCount, 13).clearContent();
      // Очищуємо стовпець 40 (AN) – 1 стовпець
      teacherSheet.getRange(24, 40, filledCount, 1).clearContent();
    }
  });
  
  return "Заповнення карточок очищено!";
}

/**
 * Wrapper‑функція, яку викликає HTML‑інтерфейс через google.script.run.
 *
 * @param {Array} teachers - масив кодів викладачів (імен аркушів)
 * @return {String} повідомлення про результат очищення
 */
function deleteSelectedCardData(teachers) {
  guardAdmin_();
  return deleteCardData(teachers);
}
