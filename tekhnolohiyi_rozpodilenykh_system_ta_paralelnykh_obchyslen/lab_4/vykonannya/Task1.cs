using System;
using System.Diagnostics;
using System.Threading.Tasks;

namespace Lab4_TPLDecomposition
{
    /// <summary>
    /// Структура джерела загрози (випромінювача / станції)
    /// </summary>
    public struct ThreatSource
    {
        public double X;
        public double Y;
        public double Power;

        public ThreatSource(double x, double y, double power)
        {
            X = x;
            Y = y;
            Power = power;
        }
    }

    /// <summary>
    /// Результати обробки одного сектора карти
    /// </summary>
    public class SectorResult
    {
        public double MaxThreat;
        public int MaxX;
        public int MaxY;
        public double TotalThreat;

        public SectorResult(double maxThreat, int maxX, int maxY, double totalThreat)
        {
            MaxThreat = maxThreat;
            MaxX = maxX;
            MaxY = maxY;
            TotalThreat = totalThreat;
        }
    }

    internal class Program
    {
        // Константи карти території
        private const int MapWidth = 2000;   // N = 2000 комірок
        private const int MapHeight = 2000;  // M = 2000 комірок
        private const int BeaconCount = 25;  // B = 25 джерел загрози

        private static readonly ThreatSource[] Beacons = new ThreatSource[BeaconCount];

        private static void Main(string[] args)
        {
            Console.OutputEncoding = System.Text.Encoding.UTF8;
            Console.Title = "Лабораторна робота №4 - TPL Декомпозиція (Серебрянський Артем)";

            Console.WriteLine("===================================================================================");
            Console.WriteLine("  ЛАБОРАТОРНА РОБОТА №4: Декомпозиція задач та паралельні обчислення за допомогою TPL");
            Console.WriteLine("  Варіант 1: Оцінка безпеки території («Аналіз сумарного рівня загрози на карті»)");
            Console.WriteLine("  Студент: Серебрянський Артем Олександрович | Група: KN1-B23 | 2026");
            Console.WriteLine("===================================================================================\n");

            // 1. Генерація джерел загрози з фіксованим seed
            Console.Write(string.Format("[1/3] Ініціалізація карти {0}x{1} ({2:N0} точок) та {3} джерел... ",
                MapWidth, MapHeight, (long)MapWidth * MapHeight, BeaconCount));
            InitThreatSources();
            Console.WriteLine("ГОТОВО.\n");

            // 2. Набори тестових завдань (гранулярність декомпозиції)
            int[] taskCounts = new int[] { 1, 2, 4, 8, 16, 32 };
            double baselineTimeT1 = 0;

            Console.WriteLine("[2/3] Запуск серії експериментів геометричної декомпозиції карти...\n");

            Console.WriteLine("===================================================================================");
            Console.WriteLine("  РЕЗУЛЬТАТИ ЕКСПЕРИМЕНТУ (Обрана модель: Варіант 1 — Карта загрози 2000x2000)");
            Console.WriteLine("===================================================================================");
            Console.WriteLine(string.Format("| {0,-21} | {1,-12} | {2,-16} | {3,-20} |",
                "Кількість задач (K)", "Час T_K (мс)", "Прискорення S(K)", "Ефективність E(K), %"));
            Console.WriteLine("-----------------------------------------------------------------------------------");

            for (int i = 0; i < taskCounts.Length; i++)
            {
                int K = taskCounts[i];
                SectorResult globalResult;
                long elapsedMs = RunBenchmark(K, out globalResult);

                if (K == 1)
                {
                    baselineTimeT1 = elapsedMs;
                    // Гарантуємо ненульовий baseline
                    if (baselineTimeT1 <= 0) baselineTimeT1 = 1;
                }

                double speedup = baselineTimeT1 / (double)elapsedMs;
                double efficiency = (speedup / (double)K) * 100.0;

                string taskLabel = (K == 1) ? "1 (Послідовно)" : K.ToString();

                Console.WriteLine(string.Format("| {0,-21} | {1,-12} | {2,-16:F2} | {3,-19:F1}% |",
                    taskLabel, elapsedMs, speedup, efficiency));
            }

            Console.WriteLine("===================================================================================");

            // Виведення знайденого глобального максимуму загрози для контролю правильності
            SectorResult finalCheck;
            RunBenchmark(8, out finalCheck);
            Console.WriteLine(string.Format("\n[3/3] Точка з найвищим ризиком: X={0}, Y={1}, Максимальний рівень загрози R_max={2:F4}",
                finalCheck.MaxX, finalCheck.MaxY, finalCheck.MaxThreat));
            Console.WriteLine(string.Format("      Сумарний інтегральний рівень загрози всієї території: {0:N2}", finalCheck.TotalThreat));
            Console.WriteLine("\nОбчислення завершено успішно. Натисніть Enter для виходу...");
            Console.ReadLine();
        }

        /// <summary>
        /// Ініціалізація джерел загрози з фіксованим генератором
        /// </summary>
        private static void InitThreatSources()
        {
            Random rng = new Random(2026);
            for (int b = 0; b < BeaconCount; b++)
            {
                double x = rng.Next(50, MapWidth - 50);
                double y = rng.Next(50, MapHeight - 50);
                double power = rng.Next(500, 2500);
                Beacons[b] = new ThreatSource(x, y, power);
            }
        }

        /// <summary>
        /// Виконання бенчмарку декомпозиції карти на K паралельних завдань TPL Task
        /// </summary>
        private static long RunBenchmark(int K, out SectorResult globalResult)
        {
            int stripHeight = MapHeight / K;
            Task<SectorResult>[] tasks = new Task<SectorResult>[K];

            Stopwatch sw = Stopwatch.StartNew();

            for (int k = 0; k < K; k++)
            {
                int sectorId = k;
                int startY = sectorId * stripHeight;
                int endY = (sectorId == K - 1) ? MapHeight : startY + stripHeight;

                tasks[sectorId] = Task.Run(delegate()
                {
                    return ProcessSector(startY, endY);
                });
            }

            // Очікування завершення всіх паралельних обчислень у ThreadPool
            Task.WaitAll(tasks);

            sw.Stop();

            // Агрегація результатів від усіх підзадач
            double maxR = 0;
            int bestX = 0;
            int bestY = 0;
            double totalThreat = 0;

            for (int k = 0; k < K; k++)
            {
                SectorResult res = tasks[k].Result;
                totalThreat += res.TotalThreat;
                if (res.MaxThreat > maxR)
                {
                    maxR = res.MaxThreat;
                    bestX = res.MaxX;
                    bestY = res.MaxY;
                }
            }

            globalResult = new SectorResult(maxR, bestX, bestY, totalThreat);
            return sw.ElapsedMilliseconds;
        }

        /// <summary>
        /// Обчислення рівня загрози для окремої горизонтальної смуги карти
        /// </summary>
        private static SectorResult ProcessSector(int startY, int endY)
        {
            double localMax = 0;
            int localBestX = 0;
            int localBestY = 0;
            double localTotal = 0;

            for (int y = startY; y < endY; y++)
            {
                for (int x = 0; x < MapWidth; x++)
                {
                    double threatAtPoint = 0;

                    for (int b = 0; b < BeaconCount; b++)
                    {
                        double dx = x - Beacons[b].X;
                        double dy = y - Beacons[b].Y;
                        double dist = Math.Sqrt(dx * dx + dy * dy) + 1.0;
                        threatAtPoint += Beacons[b].Power / dist;
                    }

                    localTotal += threatAtPoint;

                    if (threatAtPoint > localMax)
                    {
                        localMax = threatAtPoint;
                        localBestX = x;
                        localBestY = y;
                    }
                }
            }

            return new SectorResult(localMax, localBestX, localBestY, localTotal);
        }
    }
}
