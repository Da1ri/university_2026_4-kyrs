/**
 * Генерує PDF‑версію картки викладача та відправляє її на вказану електронну адресу.
 * Для кожного викладача (аркуша) формується URL для експорту цього листа у формат PDF.
 * Ім'я PDF‑файлу формується за даними з клітинки B24 (якщо вона порожня, використовується teacherCode).
 *
 * Використовує експоненціальний відкат (backoff) для повторних спроб у випадку помилки 429.
 *
 * @param {Array} selectedTeachers - масив об’єктів типу {code: <код>, email: <email>}
 * @return {String} Повідомлення з результатами відправлення листів.
 */
function sendTeacherCardsToEmail(selectedTeachers) {
  // Відкриваємо таблицю за її ім'ям
  const spreadsheet = getSpreadsheet();
  
  var results = [];
  
  // Отримуємо ID таблиці за допомогою методу getId()
  var id = spreadsheet.getId();
  
  selectedTeachers.forEach(function(teacherObj) {
    var teacherCode = teacherObj.code;
    var teacherEmail = teacherObj.email;
    
    if (!teacherEmail || teacherEmail.toString().trim() === "") {
      results.push("Для викладача " + teacherCode + " не задана електронна адреса.");
      return;
    }
    teacherEmail = teacherEmail.toString().trim();
    
    var teacherSheet = spreadsheet.getSheetByName(teacherCode);
    if (!teacherSheet) {
      results.push("Аркуш для викладача " + teacherCode + " не знайдено.");
      return;
    }
    
    var sheetId = teacherSheet.getSheetId();
    // Формуємо URL для експорту, використовуючи отриманий id таблиці
    var url_base = "https://docs.google.com/spreadsheets/d/" + id + "/export?";
    var url_ext = 'exportFormat=pdf&format=pdf' +
                  '&gid=' + sheetId +
                  '&size=A4' +
                  '&portrait=false' +
                  '&fitw=true' +
                  '&sheetnames=false&printtitle=false&pagenumbers=false' +
                  '&gridlines=false' +
                  '&fzr=false';
    
    var token = ScriptApp.getOAuthToken();
    var options = {
      headers: { 'Authorization': 'Bearer ' + token }
    };
    
    // Експоненціальний відкат: максимальна кількість спроб
    var maxAttempts = 5;
    var attempt = 0;
    var success = false;
    var response, blob;
    
    while (attempt < maxAttempts && !success) {
      try {
        response = UrlFetchApp.fetch(url_base + url_ext, options);
        if (response.getResponseCode() == 429) {
          throw new Error("429 Too Many Requests");
        }
        blob = response.getBlob();
        success = true;
      } catch(e) {
        attempt++;
        Logger.log("Спроба " + attempt + " для " + teacherCode + " помилка: " + e.toString());
        if (attempt < maxAttempts) {
          var delay = 5000 * Math.pow(2, attempt - 1); // Наприклад: 5000, 10000, 20000 мс...
          Logger.log("Затримка " + delay + " мс для " + teacherCode);
          Utilities.sleep(delay);
        } else {
          Logger.log("Максимальна кількість спроб для " + teacherCode + " вичерпана.");
          results.push(teacherCode + " (" + e.toString() + ")");
          // Якщо спроб не вдалося – переходимо до наступного викладача
          return;
        }
      }
    }
    
    // Отримуємо ім'я викладача з клітинки B24; якщо порожня – використовуємо teacherCode
    var teacherName = teacherSheet.getRange("B24").getValue();
    if (!teacherName || teacherName.toString().trim() === "") {
      teacherName = teacherCode;
      Logger.log("B24 порожня для " + teacherCode + ". Використовуємо teacherCode.");
    }
    teacherName = teacherName.toString().trim();
    
    var fileName = teacherName + ".pdf";
    blob = blob.setName(fileName);
    
    var subject = "Ваша картка викладача";
    var body = "Доброго дня,\n\nВаша картка навантаження.";
    
    try {
      MailApp.sendEmail({
         to: teacherEmail,
         subject: subject,
         body: body,
         attachments: [blob]
      });
      
      results.push("Пошта для " + teacherName + " (" + teacherEmail + ") відправлена.");
    } catch(e) {
      results.push("Помилка при відправленні для " + teacherCode + ": " + e.toString());
    }
    
    // Додаткова затримка після успішного відправлення (5 секунд)
    Utilities.sleep(5000);
  });
  
  return results.join("\n");
}

/**
 * Wrapper‑функція, яку викликає HTML‑інтерфейс через google.script.run.
 *
 * @param {Array} teachers - масив об’єктів {code, email}
 * @return {String} Повідомлення з результатами відправлення листів.
 */
function sendSelectedTeacherCardsToEmail(teachers) {
  guardAdmin_();
  return sendTeacherCardsToEmail(teachers);
}
