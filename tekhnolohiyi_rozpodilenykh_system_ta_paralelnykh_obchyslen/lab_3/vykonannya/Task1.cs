using System;
using System.Diagnostics;
using System.Threading;

namespace Lab3_SynchronizationBench
{
    internal class Program
    {
        // Константи експерименту
        private const int ArraySize = 10000000; // M = 10^7 елементів
        private const int AlphabetSize = 10;     // K = 10 (значення від 0 до 9)

        // Вхідні дані
        private static readonly int[] DataArray = new int[ArraySize];

        // Об'єкт синхронізації для lock
        private static readonly object Locker = new object();

        private static void Main(string[] args)
        {
            Console.OutputEncoding = System.Text.Encoding.UTF8;
            Console.Title = "Лабораторна робота №3 - Синхронізація потоків (Серебрянський Артем)";

            Console.WriteLine("==========================================================================");
            Console.WriteLine("  ЛАБОРАТОРНА РОБОТА №3: Дослідження методів синхронізації у C#");
            Console.WriteLine("  Студент: Серебрянський Артем Олександрович | Група: KN1-B23 | 2026");
            Console.WriteLine("==========================================================================\n");

            // 1. Генерація тестових даних
            Console.Write(string.Format("[1/3] Генерація масиву з {0:N0} елементів (0..{1})... ", ArraySize, AlphabetSize - 1));
            GenerateData();
            Console.WriteLine("ГОТОВО.\n");

            // 2. Набори тестових потоків для експериментів
            int[] threadCounts = new int[] { 1, 2, 4, 8, 16 };
            Console.WriteLine("[2/3] Запуск серії експериментів для різних режимів...\n");

            // Шапка таблиці для звіту
            Console.WriteLine(new string('-', 85));
            Console.WriteLine(string.Format("| {0,-10} | {1,-15} | {2,-15} | {3,-12} | {4,-12} |",
                "Потоки (N)", "Режим", "Фактична сума", "Помилка (Δ)", "Час (мс)"));
            Console.WriteLine(new string('-', 85));

            // 3. Проведення запусків
            for (int i = 0; i < threadCounts.Length; i++)
            {
                int N = threadCounts[i];
                RunExperiment(N, ExecutionMode.Unsafe);
                RunExperiment(N, ExecutionMode.Interlocked);
                RunExperiment(N, ExecutionMode.Lock);
                Console.WriteLine(new string('-', 85));
            }

            Console.WriteLine("\n[3/3] Експерименти завершено успішно.");
            Console.WriteLine("Натисніть Enter для завершення...");
            Console.ReadLine();
        }

        /// <summary>
        /// Генерація масиву випадкових чисел від 0 до AlphabetSize - 1
        /// </summary>
        private static void GenerateData()
        {
            Random rng = new Random(42); // Фіксований seed для відтворюваності
            for (int i = 0; i < ArraySize; i++)
            {
                DataArray[i] = rng.Next(0, AlphabetSize);
            }
        }

        /// <summary>
        /// Виконання експерименту для фіксованої кількості потоків та режиму
        /// </summary>
        private static void RunExperiment(int threadCount, ExecutionMode mode)
        {
            int[] frequency = new int[AlphabetSize];
            Thread[] threads = new Thread[threadCount];
            int chunkSize = ArraySize / threadCount;
            Stopwatch sw = Stopwatch.StartNew();

            // Створення та запуск потоків
            for (int t = 0; t < threadCount; t++)
            {
                int threadId = t;
                int startIndex = threadId * chunkSize;
                int endIndex = (threadId == threadCount - 1) ? ArraySize : startIndex + chunkSize;
                threads[t] = new Thread(delegate()
                {
                    ProcessChunk(startIndex, endIndex, frequency, mode);
                });
                threads[t].Start();
            }

            // Очікування завершення всіх потоків
            for (int t = 0; t < threadCount; t++)
            {
                threads[t].Join();
            }

            sw.Stop();

            // Перевірка результатів
            long totalElementsProcessed = 0;
            for (int i = 0; i < AlphabetSize; i++)
            {
                totalElementsProcessed += frequency[i];
            }

            long errorDelta = ArraySize - totalElementsProcessed;

            // Вивід рядка таблиці
            Console.WriteLine(string.Format("| {0,-10} | {1,-15} | {2,-15:N0} | {3,-12:N0} | {4,-12} |",
                threadCount, mode, totalElementsProcessed, errorDelta, sw.ElapsedMilliseconds));
        }

        /// <summary>
        /// Метод обробки підмасиву в окремому потоці
        /// </summary>
        private static void ProcessChunk(int startIndex, int endIndex, int[] frequency, ExecutionMode mode)
        {
            switch (mode)
            {
                case ExecutionMode.Unsafe:
                    for (int i = startIndex; i < endIndex; i++)
                    {
                        int val = DataArray[i];
                        // Прямий інкремент -> Race Condition
                        frequency[val]++;
                    }
                    break;
                case ExecutionMode.Interlocked:
                    for (int i = startIndex; i < endIndex; i++)
                    {
                        int val = DataArray[i];
                        // Апаратно атомарна інструкція
                        Interlocked.Increment(ref frequency[val]);
                    }
                    break;
                case ExecutionMode.Lock:
                    for (int i = startIndex; i < endIndex; i++)
                    {
                        int val = DataArray[i];
                        // Програмне блокування критичної секції
                        lock (Locker)
                        {
                            frequency[val]++;
                        }
                    }
                    break;
            }
        }
    }

    /// <summary>
    /// Режими виконання синхронізації
    /// </summary>
    public enum ExecutionMode
    {
        Unsafe,
        Interlocked,
        Lock
    }
}
