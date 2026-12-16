# Інструкція з тестування та перевірки Лабораторної роботи № 1

Цей документ містить опис перевірки правильності виконання програм Лабораторної роботи № 1 у середовищі **Antigravity IDE** або Windows PowerShell.

---

## 1. Як відкрити термінал

- Натисніть **`Ctrl` + `~`** або виберіть у верхньому меню **Terminal** $\rightarrow$ **New Terminal**.

---

## 2. Перехід до папки Лабораторної роботи № 1

Введіть у термінал команду та натисніть **Enter**:

```powershell
cd "C:\Users\Naglo\Desktop\university\tekhnolohiyi_rozpodilenykh_system_ta_paralelnykh_obchyslen\lab_1\vykonannya"
```

---

## 3. Команди запуску завдань Лабораторної роботи № 1

### Завдання 1 (Створення одного додаткового потоку без синхронізації):
```powershell
Add-Type -Path 'Task1.cs'; [Lab1.Task1]::Main(@())
```
*Критерій:* Демонструє конкурентне виведення тексту головного та додаткового потоків.

### Завдання 2 (Очікування завершення через Join):
```powershell
Add-Type -Path 'Task2.cs'; [Lab1.Task2]::Main(@())
```
*Критерій:* Рядок «Перше завдання виконав» виводиться строго після завершення роботи додаткового потоку.

### Завдання 3 (Дослідження затримок через Thread.Sleep):
```powershell
Add-Type -Path 'Task3.cs'; [Lab1.Task3]::Main(@())
```
*Критерій:* Демонструє чергування виводу при різних комбінаціях тривалості сну (варіанти А, Б, В).

### Завдання 5 (Дослідження стану гонитви — Race Condition):
```powershell
Add-Type -Path 'Task5.cs'; [Lab1.Task5]::Main(@())
```
*Критерій:* Обидва потоки без синхронізації модифікують один масив, що спричиняє подвійну модифікацію (наприклад, 8 $\rightarrow$ 9 $\rightarrow$ 10).

### Завдання 6 (Декомпозиція даних — Data Partitioning без lock):
```powershell
Add-Type -Path 'Task6.cs'; [Lab1.Task6]::Main(@())
```
*Критерій:* Масив розділено на неперетинні діапазони індексів `0..3` та `4..7`, кожен елемент обробляється лише одним потоком.

### Завдання 7 (Синхронізація доступу через lock):
```powershell
Add-Type -Path 'Task7.cs'; [Lab1.Task7]::Main(@())
```
*Критерій:* Спільний масив захищено критичною секцією `lock (locker)`, виключаючи стан гонитви.

---

## 4. Перевірка готового звіту

Файл звіту:
`c:\Users\Naglo\Desktop\university\tekhnolohiyi_rozpodilenykh_system_ta_paralelnykh_obchyslen\lab_1\vykonannya\Lab1_Report_Serebrianskyi.docx`
