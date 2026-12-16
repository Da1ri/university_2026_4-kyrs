function fillTeacherCards(selectedTeachers) {
  guardAdmin_();
  const spreadsheet = getSpreadsheet();
  const cfg = getSettings();
  const svSheet = spreadsheet.getSheetByName(cfg.shSV);
  const kd1Sheet = spreadsheet.getSheetByName(cfg.shK1);
  const kd2Sheet = spreadsheet.getSheetByName(cfg.shK2);
  const nds1Sheet = spreadsheet.getSheetByName(cfg.shNS1);
  const nds2Sheet = spreadsheet.getSheetByName(cfg.shNS2);
  const ndz1Sheet = spreadsheet.getSheetByName(cfg.shNZ1);
  const ndz2Sheet = spreadsheet.getSheetByName(cfg.shNZ2);
  const rozSheet = null; // закоментований блок нижче більше не використовується

  if (!svSheet || !kd1Sheet || !kd2Sheet || !nds1Sheet || !nds2Sheet || !ndz1Sheet || !ndz2Sheet) {
    throw new Error("Один або кілька аркушів відсутні!");
  }

  selectedTeachers.forEach(function(teacherCode) {
    const teacherSheet = spreadsheet.getSheetByName(teacherCode);
    if (!teacherSheet) {
      throw new Error(`Аркуш для викладача ${teacherCode} не знайдено!`);
    }

    let currentRow = 24;
    let disciplineNumber = 1;

    // Заповнюємо картку викладача даними з інших листів
    fillFromSV(svSheet, teacherSheet, teacherCode);
    currentRow = fillFromKD(kd1Sheet, teacherSheet, teacherCode, currentRow, disciplineNumber);
    currentRow = fillFromKD(kd2Sheet, teacherSheet, teacherCode, currentRow, disciplineNumber);
    currentRow = fillFirstSemester(nds1Sheet, teacherSheet, teacherCode, currentRow, disciplineNumber);
    disciplineNumber = currentRow - 23;
    currentRow = fillSecondSemester(nds2Sheet, teacherSheet, teacherCode, currentRow, disciplineNumber);
    disciplineNumber = currentRow - 23;
    currentRow = fillFirstSemesterDistance(ndz1Sheet, teacherSheet, teacherCode, currentRow, disciplineNumber);
    disciplineNumber = currentRow - 23;
    currentRow = fillSecondSemesterDistance(ndz2Sheet, teacherSheet, teacherCode, currentRow, disciplineNumber);

    // Видаляємо порожні рядки після заповнення
    removeEmptyRows(teacherSheet, 24);

    // --- НОВИЙ КОД ПОЧАТОК ---
    deleteTopEightRows(teacherSheet);
    writeTogetherRowToAN1(teacherSheet);


/*
    // *** Перенесення даних до Roz2 ***
    if (rozSheet) {
      // Зчитуємо ім’я викладача з картки (B24)
      const teacherName = teacherSheet.getRange("B24").getValue();
      // Отримуємо загальне навантаження за рік із листа SV (колонка F, індекс 5)
      const overallWorkload = getOverallWorkloadFromSV(svSheet, teacherCode);
      
      // Зчитуємо всі дані з картки викладача (усі рядки)
      const teacherData = teacherSheet.getDataRange().getDisplayValues();
      let togetherRow = null;
      let togetherIndex = -1;
      // Шукаємо рядок, де у будь-якій клітинці записано "разом" (без врахування регістру)
      for (let i = 0; i < teacherData.length; i++) {
        for (let j = 0; j < teacherData[i].length; j++) {
          if (String(teacherData[i][j]).trim().toLowerCase() === "разом") {
            togetherRow = teacherData[i];
            togetherIndex = j;
            Logger.log(`Для викладача ${teacherCode} знайдено "разом" у рядку ${i + 1}, клітинка ${j + 1}.`);
            break;
          }
        }
        if (togetherRow !== null) break;
      }
      
      if (togetherRow !== null) {
        // Беремо дані після "разом"
        let dataToCopy = togetherRow.slice(togetherIndex + 1);
        // Видаляємо початкові пусті клітинки (якщо є)
        while (dataToCopy.length > 0 && String(dataToCopy[0]).trim() === "") {
          dataToCopy.shift();
        }
        
        if (dataToCopy.length === 0) {
          Logger.log(`Для викладача ${teacherCode} після "разом" немає даних для копіювання.`);
        } else {
          Logger.log(`Для викладача ${teacherCode} дані для копіювання (рядок після "разом"): ${JSON.stringify(dataToCopy)}`);
          // Шукаємо у Roz2 рядок, де в колонці D (4-та колонка) міститься teacherCode
          const rozData = rozSheet.getDataRange().getDisplayValues();
          let targetRow = -1;
          for (let r = 0; r < rozData.length; r++) {
            if (normalizeCode(String(rozData[r][3])) === normalizeCode(String(teacherCode))) {
              targetRow = r + 1;
              break;
            }
          }
          if (targetRow > 0) {
            // Записуємо:
            // - Ім'я викладача у колонку C (3-я колонка)
            rozSheet.getRange(targetRow, 3).setValue(teacherName);
            // - Загальне навантаження за рік у колонку E (5-та колонка)
            rozSheet.getRange(targetRow, 5).setValue(overallWorkload);
            // - Дані з картки (після "разом") у Roz2, починаючи з колонки I (9-та колонка)
            rozSheet.getRange(targetRow, 9, 1, dataToCopy.length).setValues([dataToCopy]);
            Logger.log(`Дані для викладача ${teacherCode} перенесено до Roz2 (рядок ${targetRow}, колонки I до ${9 + dataToCopy.length - 1}).`);
          } else {
            Logger.log(`Не знайдено рядка в Roz2 для викладача ${teacherCode}.`);
          }
        }
      } else {
        Logger.log(`У картці викладача ${teacherCode} не знайдено рядка з "разом".`);
      }
    }
    */
  });
}

function removeEmptyRows(sheet, startRow) {
  const lastRow = sheet.getLastRow();
  if (lastRow < startRow) return;
  const numRows = lastRow - startRow + 1;
  const numCols = sheet.getLastColumn();
  const data = sheet.getRange(startRow, 1, numRows, numCols).getValues();
  
  let i = data.length - 1;
  while (i >= 0) {
    if (data[i].every(cell => cell === "" || cell === null || cell === 0)) {
      let blockEnd = i;
      while (i >= 0 && data[i].every(cell => cell === "" || cell === null || cell === 0)) {
        i--;
      }
      const deleteStart = startRow + i + 1;
      const deleteCount = blockEnd - i;
      sheet.deleteRows(deleteStart, deleteCount);
    } else {
      i--;
    }
  }
}

function normalizeCode(code) {
  return String(code)
    .replace(/O/g, "О")
    .replace(/o/g, "о")
    .replace(/S/g, "С")
    .replace(/s/g, "с")
    .replace(/V/g, "В")
    .replace(/v/g, "в")
    .trim()
    .toLowerCase();
}

function fillFromSV(svSheet, teacherSheet, teacherCode) {
  const svData = svSheet.getDataRange().getDisplayValues();
  const targetCode = normalizeCode(teacherCode);
  Logger.log("Шукаємо teacherCode: '" + targetCode + "'");
  
  for (let i = 3; i < svData.length; i++) {
    let codeSV = normalizeCode(svData[i][1]);
    Logger.log("Рядок " + (i + 1) + ": '" + codeSV + "' порівнюється з '" + targetCode + "'");
    
    if (codeSV === targetCode) {
      Logger.log("Збіг знайдено на рядку " + (i + 1) + ". Ім'я: '" + svData[i][0] + "'");
      teacherSheet.getRange(24, 2).setValue(svData[i][0]);
      break;
    }
  }
}

// Функції fillFromKD, fillFirstSemester, fillSecondSemester, fillFirstSemesterDistance, fillSecondSemesterDistance
// залишаються без змін – вставте тут ваш оригінальний код для цих функцій.






// Дані з K_d_1 та K_d_2
function fillFromKD(kdSheet, teacherSheet, teacherCode, startRow, disciplineNumber) {
  const kdData = kdSheet.getDataRange().getValues(); // Отримуємо дані листа
  let currentRow = startRow;

  // Визначаємо зміщення колонок: для K_d_2 додаємо +14 до номера колонки
  const isSecondSemester = kdSheet.getName() === cfgSheet('shK2');
  const offset = isSecondSemester ? 14 : 0;

  for (let col = 13; col < kdData[4].length; col++) { // Перебираємо колонки з кодами викладачів
    if (kdData[4][col] === teacherCode) { // Перевіряємо, чи код викладача збігається
      for (let row = 5; row < kdData.length; row++) { // Перебираємо рядки з даними
        if (kdData[row][col] !== "") { // Перевіряємо, чи є дані
          const count = kdData[row][10]; // Колонка 11 (тип заняття)
          const dz = kdData[row][11]; // Колонка 12 (додаткова інформація)
          const rowData = kdData[row].slice(2, 10); // Дані дисципліни (C-H)

          // Записуємо основні дані дисципліни
          teacherSheet.getRange(currentRow, 3, 1, rowData.length).setValues([rowData]);
          teacherSheet.getRange(currentRow, 1).setValue(disciplineNumber); // Номер дисципліни

          // Записуємо дані залежно від типу заняття
          if (count === "k") {
            teacherSheet.getRange(currentRow, 16 + offset).setValue(kdData[row][col]); // Колонка P
          } else if (count === "d") {
            teacherSheet.getRange(currentRow, 19 + offset).setValue(kdData[row][col]); // Колонка S
          } else if (count === "a") {
            teacherSheet.getRange(currentRow, 21 + offset).setValue(kdData[row][col]); // Колонка U
          } else if (count === "p") {
            teacherSheet.getRange(currentRow, 18 + offset).setValue(kdData[row][col]); // Колонка R
          } else if (count === "e") {
            teacherSheet.getRange(currentRow, 20 + offset).setValue(kdData[row][col]); // Колонка T
          } else if (count === "g") {
            teacherSheet.getRange(currentRow, 23 + offset).setValue(kdData[row][col]); // Колонка W
          } else {
            Logger.log(`Невідомий тип заняття '${count}' для рядка ${row + 1}`);
          }

          // Записуємо додаткову інформацію у колонку AN
          teacherSheet.getRange(currentRow, 40).setValue(dz);

          // Переходимо до наступного рядка
          currentRow++;
          disciplineNumber++;
        }
      }
    }
  }

  return currentRow; // Повертаємо оновлений рядок
}

// Дані 1 семестру денна
function fillFirstSemester(semesterSheet, teacherSheet, teacherCode, startRow, disciplineNumber) {
  const semesterData = semesterSheet.getDataRange().getValues(); // Отримуємо всі дані листа
  const totalRows = semesterSheet.getLastRow(); // Загальна кількість рядків
  const totalColumns = semesterSheet.getLastColumn(); // Загальна кількість колонок

  // Логуємо діапазон для перевірки
  Logger.log(`Лист '${semesterSheet.getName()}' має:`);
  Logger.log(`Кількість рядків: ${totalRows}`);
  Logger.log(`Кількість колонок: ${totalColumns}`);

  let currentRow = startRow; // Рядок у листі викладача для початку заповнення

  for (let j = 24; j <= 120; j++) { // Рядки для обробки
    if (j > totalRows) {
      Logger.log(`Рядок ${j} виходить за межі листа! Пропускаємо.`);
      continue;
    }

    let g = 0; // Позначка для копіювання даних один раз

    for (let i = 36; i <= 52; i++) { // Колонки з кодами викладачів
      if (i > totalColumns) {
        Logger.log(`Колонка ${i} виходить за межі листа! Пропускаємо.`);
        continue;
      }

      const cellValue = semesterData[j - 1][i - 1]; // Значення з комірки

      if (String(cellValue).trim() === teacherCode) { // Перевірка викладача
        if (g === 0) {
          // Копіюємо основні дані дисципліни (колонки C-H)
          const rowData = semesterData[j - 1].slice(2, 10); // Дані з колонок C-H
          teacherSheet.getRange(currentRow, 3, 1, rowData.length).setValues([rowData]);
          teacherSheet.getRange(currentRow, 1).setValue(disciplineNumber); // Номер дисципліни
          teacherSheet.getRange(currentRow, 40).setValue("d"); // Тип семестру
          g = 1;
        }

        // Додавання годин
        // Лекції
        if (i === 36) {
          const lectures = semesterData[j - 1][20]; // Колонка U
          const other1 = semesterData[j - 1][24]; // Колонка Y
          const other2 = semesterData[j - 1][26]; // Колонка AA
          teacherSheet.getRange(currentRow, 11).setValue(lectures); // Колонка K
          teacherSheet.getRange(currentRow, 15).setValue(other1); // Колонка O
          teacherSheet.getRange(currentRow, 17).setValue(other2); // Колонка Q
        }

        // Практичні заняття
        if ([37, 38, 39].includes(i)) {
          const practical = semesterData[j - 1][21] === "п" ? semesterData[j - 1][21] : semesterData[j - 1][12]; // Колонки V або M
          teacherSheet.getRange(currentRow, 12).setValue(
            teacherSheet.getRange(currentRow, 12).getValue() + practical // Колонка L
          );
        }

        // Лабораторні заняття
        if ([40, 41, 42, 43, 44, 45, 46].includes(i)) {
          const lab = semesterData[j - 1][22] === "п" ? semesterData[j - 1][22] : semesterData[j - 1][13]; // Колонки W або N
          teacherSheet.getRange(currentRow, 13).setValue(
            teacherSheet.getRange(currentRow, 13).getValue() + lab // Колонка M
          );
        }

        // Консультації
        if (i === 47) {
          const consultation = semesterData[j - 1][47]; // Колонка AM
          teacherSheet.getRange(currentRow, 14).setValue(consultation); // Колонка N
        }
        if (i === 49) {
          const consultation = semesterData[j - 1][49]; // Колонка AO
          teacherSheet.getRange(currentRow, 14).setValue(consultation); // Колонка N
        }
        if (i === 51) {
          const consultation = semesterData[j - 1][51]; // Колонка AQ
          teacherSheet.getRange(currentRow, 14).setValue(consultation); // Колонка N
        }
      }
    }

    // Якщо були дані, збільшуємо рядок та дисципліну
    if (g === 1) {
      currentRow++;
      disciplineNumber++;
    }
  }

  return currentRow; // Повертаємо оновлений рядок
}

function fillSecondSemester(semesterSheet, teacherSheet, teacherCode, startRow, disciplineNumber) {
  const semesterData = semesterSheet.getDataRange().getValues(); // Отримуємо всі дані з N_d_s2
  const totalRows = semesterSheet.getLastRow(); // Кількість рядків
  const totalColumns = semesterSheet.getLastColumn(); // Кількість колонок

  Logger.log(`Лист '${semesterSheet.getName()}' має: ${totalRows} рядків, ${totalColumns} колонок`);

  let currentRow = startRow; // Початковий рядок у картці викладача

  for (let j = 7; j <= 104; j++) { // Обхід рядків таблиці N_d_s2
    if (j > totalRows) {
      Logger.log(`Рядок ${j} виходить за межі таблиці! Пропускаємо.`);
      continue;
    }

    let found = false; // Чи знайдено дисципліну для викладача

    for (let i = 36; i <= 52; i++) { // Колонки, де можуть бути шифри викладачів
      if (i > totalColumns) {
        Logger.log(`Колонка ${i} виходить за межі таблиці! Пропускаємо.`);
        continue;
      }

      const cellValue = String(semesterData[j - 1][i - 1]).trim(); // Отримуємо значення комірки

      if (cellValue === teacherCode) { // Якщо знайдено відповідного викладача
        if (!found) {
          // Копіюємо основні дані дисципліни (колонки C-H)
          const rowData = semesterData[j - 1].slice(2, 10);
          teacherSheet.getRange(currentRow, 3, 1, rowData.length).setValues([rowData]);
          teacherSheet.getRange(currentRow, 1).setValue(disciplineNumber); // Номер дисципліни
          teacherSheet.getRange(currentRow, 40).setValue("d"); // Позначаємо семестр
          found = true;
        }

        // Додавання годин
        if (i === 36) { // Лекції
          const lectures = semesterData[j - 1][20] || 0; // Колонка U
          const additional1 = semesterData[j - 1][24] || 0; // Колонка Y
          const additional2 = semesterData[j - 1][26] || 0; // Колонка AA
          teacherSheet.getRange(currentRow, 25).setValue(lectures); // Колонка Y
          teacherSheet.getRange(currentRow, 29).setValue(additional1); // Колонка AC
          teacherSheet.getRange(currentRow, 31).setValue(additional2); // Колонка AE
        }

        if ([37, 38, 39].includes(i)) { // Практичні заняття
          const practical = semesterData[j - 1][21] === "п" ? semesterData[j - 1][21] : semesterData[j - 1][12];
          const currentValue = teacherSheet.getRange(currentRow, 26).getValue() || 0; // Колонка Z
          teacherSheet.getRange(currentRow, 26).setValue(currentValue + practical);
        }

        if ([40, 41, 42, 43, 44, 45, 46].includes(i)) { // Лабораторні заняття
          const lab = semesterData[j - 1][22] === "п" ? semesterData[j - 1][22] : semesterData[j - 1][13];
          const currentValue = teacherSheet.getRange(currentRow, 27).getValue() || 0; // Колонка AA
          teacherSheet.getRange(currentRow, 27).setValue(currentValue + lab);
        }

        if ([47, 49, 51].includes(i)) { // Консультації
          const consultation = semesterData[j - 1][i] || 0;
          teacherSheet.getRange(currentRow, 28).setValue(consultation); // Колонка AB
        }
      }
    }

    // Якщо знайдено дисципліну, оновлюємо рядок для наступної
    if (found) {
      currentRow++;
      disciplineNumber++;
    }
  }

  return currentRow; // Повертаємо оновлений рядок
}

function fillFirstSemesterDistance(semesterSheet, teacherSheet, teacherCode, startRow, disciplineNumber) {
  const semesterData = semesterSheet.getDataRange().getValues(); // Отримуємо всі дані листа
  const totalRows = semesterSheet.getLastRow(); // Загальна кількість рядків
  const totalColumns = semesterSheet.getLastColumn(); // Загальна кількість колонок

  Logger.log(`Лист '${semesterSheet.getName()}' має: ${totalRows} рядків, ${totalColumns} колонок`);

  let currentRow = startRow; // Початковий рядок у картці викладача

  for (let j = 24; j <= 51; j++) { // Обхід рядків таблиці N_d_z1
    if (j > totalRows) {
      Logger.log(`Рядок ${j} виходить за межі таблиці! Пропускаємо.`);
      continue;
    }

    let found = false; // Позначка, чи знайдено дисципліну для викладача

    for (let i = 36; i <= 52; i++) { // Колонки, де можуть бути шифри викладачів
      if (i > totalColumns) {
        Logger.log(`Колонка ${i} виходить за межі таблиці! Пропускаємо.`);
        continue;
      }

      const cellValue = String(semesterData[j - 1][i - 1]).trim(); // Отримуємо значення комірки

      if (cellValue === teacherCode) { // Якщо знайдено відповідного викладача
        if (!found) {
          // Копіюємо основні дані дисципліни (колонки C-H)
          const rowData = semesterData[j - 1].slice(2, 10);
          teacherSheet.getRange(currentRow, 3, 1, rowData.length).setValues([rowData]);
          teacherSheet.getRange(currentRow, 1).setValue(disciplineNumber); // Номер дисципліни
          teacherSheet.getRange(currentRow, 40).setValue("z"); // Позначаємо семестр (заочна форма)
          found = true;
        }

        // Додавання годин
        if (i === 36) { // Лекції
          const lectures = semesterData[j - 1][20] || 0; // Колонка U
          const additional1 = semesterData[j - 1][24] || 0; // Колонка Y
          const additional2 = semesterData[j - 1][26] || 0; // Колонка AA
          teacherSheet.getRange(currentRow, 11).setValue(lectures); // Колонка K
          teacherSheet.getRange(currentRow, 15).setValue(additional1); // Колонка O
          teacherSheet.getRange(currentRow, 17).setValue(additional2); // Колонка Q
        }

        if ([37, 38, 39].includes(i)) { // Практичні заняття
          const practical = semesterData[j - 1][21] === "п" ? semesterData[j - 1][21] : semesterData[j - 1][12];
          const currentValue = teacherSheet.getRange(currentRow, 12).getValue() || 0; // Колонка L
          teacherSheet.getRange(currentRow, 12).setValue(currentValue + practical);
        }

        if ([40, 41, 42, 43, 44, 45, 46].includes(i)) { // Лабораторні заняття
          const lab = semesterData[j - 1][22] === "п" ? semesterData[j - 1][22] : semesterData[j - 1][13];
          const currentValue = teacherSheet.getRange(currentRow, 13).getValue() || 0; // Колонка M
          teacherSheet.getRange(currentRow, 13).setValue(currentValue + lab);
        }

        if ([47, 49, 51].includes(i)) { // Консультації
          const consultation = semesterData[j - 1][i] || 0;
          teacherSheet.getRange(currentRow, 14).setValue(consultation); // Колонка N
        }
      }
    }

    // Якщо знайдено дисципліну, оновлюємо рядок для наступної
    if (found) {
      currentRow++;
      disciplineNumber++;
    }
  }

  return currentRow; // Повертаємо оновлений рядок
}

function fillSecondSemesterDistance(semesterSheet, teacherSheet, teacherCode, startRow, disciplineNumber) {
  const semesterData = semesterSheet.getDataRange().getValues(); // Отримуємо всі дані листа
  const totalRows = semesterSheet.getLastRow(); // Загальна кількість рядків
  const totalColumns = semesterSheet.getLastColumn(); // Загальна кількість колонок

  Logger.log(`Лист '${semesterSheet.getName()}' має: ${totalRows} рядків, ${totalColumns} колонок`);

  let currentRow = startRow; // Початковий рядок у картці викладача

  for (let j = 7; j <= 23; j++) { // Обхід рядків таблиці N_d_z2
    if (j > totalRows) {
      Logger.log(`Рядок ${j} виходить за межі таблиці! Пропускаємо.`);
      continue;
    }

    let found = false; // Позначка, чи знайдено дисципліну для викладача

    for (let i = 36; i <= 52; i++) { // Колонки, де можуть бути шифри викладачів
      if (i > totalColumns) {
        Logger.log(`Колонка ${i} виходить за межі таблиці! Пропускаємо.`);
        continue;
      }

      const cellValue = String(semesterData[j - 1][i - 1]).trim(); // Отримуємо значення комірки

      if (cellValue === teacherCode) { // Якщо знайдено відповідного викладача
        if (!found) {
          // Копіюємо основні дані дисципліни (колонки C-H)
          const rowData = semesterData[j - 1].slice(2, 10);
          teacherSheet.getRange(currentRow, 3, 1, rowData.length).setValues([rowData]);
          teacherSheet.getRange(currentRow, 1).setValue(disciplineNumber); // Номер дисципліни
          teacherSheet.getRange(currentRow, 40).setValue("z"); // Позначаємо семестр (заочна форма)
          found = true;
        }

        // Додавання годин
        if (i === 36) { // Лекції
          const lectures = semesterData[j - 1][20] || 0; // Колонка U
          const additional1 = semesterData[j - 1][24] || 0; // Колонка Y
          const additional2 = semesterData[j - 1][26] || 0; // Колонка AA
          teacherSheet.getRange(currentRow, 25).setValue(lectures); // Колонка Y
          teacherSheet.getRange(currentRow, 29).setValue(additional1); // Колонка AC
          teacherSheet.getRange(currentRow, 31).setValue(additional2); // Колонка AE
        }

        if ([37, 38, 39].includes(i)) { // Практичні заняття
          const practical = semesterData[j - 1][21] === "п" ? semesterData[j - 1][21] : semesterData[j - 1][12];
          const currentValue = teacherSheet.getRange(currentRow, 26).getValue() || 0; // Колонка Z
          teacherSheet.getRange(currentRow, 26).setValue(currentValue + practical);
        }

        if ([40, 41, 42, 43, 44, 45, 46].includes(i)) { // Лабораторні заняття
          const lab = semesterData[j - 1][22] === "п" ? semesterData[j - 1][22] : semesterData[j - 1][13];
          const currentValue = teacherSheet.getRange(currentRow, 27).getValue() || 0; // Колонка AA
          teacherSheet.getRange(currentRow, 27).setValue(currentValue + lab);
        }

        if ([47, 49, 51].includes(i)) { // Консультації
          const consultation = semesterData[j - 1][i] || 0;
          teacherSheet.getRange(currentRow, 28).setValue(consultation); // Колонка AB
        }
      }
    }

    // Якщо знайдено дисципліну, оновлюємо рядок для наступної
    if (found) {
      currentRow++;
      disciplineNumber++;
    }
  }

  return currentRow; // Повертаємо оновлений рядок
}

function getOverallWorkloadFromSV(svSheet, teacherCode) {
  const svData = svSheet.getDataRange().getDisplayValues();
  const targetCode = normalizeCode(teacherCode);
  for (let i = 3; i < svData.length; i++) {
    if (normalizeCode(svData[i][1]) === targetCode) {
      // Повертаємо значення з колонки F (індекс 5)
      return svData[i][5];
    }
  }
  return "";
}

function processTeacherFill(teacherCode) {
  fillTeacherCards([teacherCode]);
  Utilities.sleep(1000);
  return teacherCode;
}

/**
 * Видаляє перші 8 рядків з аркуша викладача.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} teacherSheet
 */
function deleteTopEightRows(teacherSheet) {
  teacherSheet.deleteRows(1, 8);
}

/**
 * Шукає слово "разом" та записує номер знайденого рядка в комірку AN1.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} teacherSheet
 */
function writeTogetherRowToAN1(teacherSheet) {
  const data = teacherSheet.getDataRange().getDisplayValues();
  for (let r = 0; r < data.length; r++) {
    for (let c = 0; c < data[r].length; c++) {
      if (String(data[r][c]).trim().toLowerCase() === "разом") {
        // r + 1 відповідає реальному номеру рядка на листі
        teacherSheet.getRange("AN1").setValue(r + 1);
        return;
      }
    }
  }
}