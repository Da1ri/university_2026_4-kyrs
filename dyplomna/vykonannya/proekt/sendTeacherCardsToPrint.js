/**
 * Генерує PDF-версії карток обраних викладачів та зберігає їх у папку "Картки викладачів" на Google Диску.
 * Використовує CacheService для передачі прогресу у веб-інтерфейс.
 * 
 * @param {Array} selectedTeachers - масив об'єктів {code: <код_викладача>}
 * @return {String} Результат виконання
 */
function sendTeacherCardsToPrint(selectedTeachers) {
  var cache = CacheService.getScriptCache();
  var total = selectedTeachers.length;
  
  cache.put("progress_total", total.toString(), 21600);
  cache.put("progress_count", "0", 21600);
  
  const spreadsheet = getSpreadsheet();
  var folder = getTeacherCardsFolder(spreadsheet);
  var results = [];
  var id = spreadsheet.getId();
  
  selectedTeachers.forEach(function(teacherObj, index) {
    var teacherCode = teacherObj.code;
    var teacherSheet = spreadsheet.getSheetByName(teacherCode);
    
    if (!teacherSheet) {
      results.push("Аркуш для викладача " + teacherCode + " не знайдено.");
      cache.put("progress_count", (index + 1).toString(), 21600);
      return;
    }
    
    var sheetId = teacherSheet.getSheetId();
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
          var delay = 5000 * Math.pow(2, attempt - 1);
          Utilities.sleep(delay);
        } else {
          results.push(teacherCode + " (Помилка завантаження: " + e.toString() + ")");
          cache.put("progress_count", (index + 1).toString(), 21600);
          return;
        }
      }
    }
    
    var teacherName = teacherSheet.getRange("B24").getValue();
    if (!teacherName || teacherName.toString().trim() === "") {
      teacherName = teacherCode;
    }
    teacherName = teacherName.toString().trim();
    
    var fileName = teacherName + ".pdf";
    blob = blob.setName(fileName);
    
    folder.createFile(blob);
    results.push("Файл для " + teacherName + " успішно збережено в Google Drive.");
    
    cache.put("progress_count", (index + 1).toString(), 21600);
    Utilities.sleep(5000);
  });
  
  return results.join("\n");
}

/**
 * Допоміжна функція пошуку або створення папки "Картки викладачів" у тій же папці, де лежить Таблиця.
 */
function getTeacherCardsFolder(spreadsheet) {
  var fileId = spreadsheet.getId();
  var file = DriveApp.getFileById(fileId);
  var parents = file.getParents();
  var parentFolder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  
  var folderName = "Картки викладачів";
  var subFolders = parentFolder.getFoldersByName(folderName);
  if (subFolders.hasNext()) {
    return subFolders.next();
  } else {
    return parentFolder.createFolder(folderName);
  }
}

function getProgress() {
  guardAdmin_();
  var cache = CacheService.getScriptCache();
  return {
    count: cache.get("progress_count") || "0",
    total: cache.get("progress_total") || "0"
  };
}

function sendSelectedTeacherCardsToPrint(teachers) {
  guardAdmin_();
  return sendTeacherCardsToPrint(teachers);
}