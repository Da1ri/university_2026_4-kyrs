using System;
using System.Diagnostics;
using System.Threading;

namespace Lab2
{
    public class Task1
    {
        private static Stopwatch sw = new Stopwatch();

        private static string stopTime1 = "";
        private static long lifetime1 = 0;

        private static string stopTime2 = "";
        private static long lifetime2 = 0;

        private static string stopTime3 = "";
        private static long lifetime3 = 0;

        public static void Work1()
        {
            Stopwatch localSw = Stopwatch.StartNew();
            Thread.Sleep(3000);
            localSw.Stop();
            lifetime1 = localSw.ElapsedMilliseconds;
            stopTime1 = DateTime.Now.ToString("HH:mm:ss.fff");
        }

        public static void Work2()
        {
            Stopwatch localSw = Stopwatch.StartNew();
            Thread.Sleep(6000);
            localSw.Stop();
            lifetime2 = localSw.ElapsedMilliseconds;
            stopTime2 = DateTime.Now.ToString("HH:mm:ss.fff");
        }

        public static void Work3()
        {
            Stopwatch localSw = Stopwatch.StartNew();
            Thread.Sleep(9000);
            localSw.Stop();
            lifetime3 = localSw.ElapsedMilliseconds;
            stopTime3 = DateTime.Now.ToString("HH:mm:ss.fff");
        }

        public static void Main(string[] args)
        {
            Console.OutputEncoding = System.Text.Encoding.UTF8;
            Console.WriteLine("=== ЛАБОРАТОРНА РОБОТА №2. ЗАВДАННЯ 1 ===");
            Console.WriteLine("Дослідження динаміки станів та часу життя потоків\n");

            Thread t1 = new Thread(Work1) { Name = "Потік 1 (3 с)" };
            Thread t2 = new Thread(Work2) { Name = "Потік 2 (6 с)" };
            Thread t3 = new Thread(Work3) { Name = "Потік 3 (9 с)" };

            Console.WriteLine("[T = 0 с] Стан до запуску:");
            Console.WriteLine("  " + t1.Name + ": " + t1.ThreadState);
            Console.WriteLine("  " + t2.Name + ": " + t2.ThreadState);
            Console.WriteLine("  " + t3.Name + ": " + t3.ThreadState + "\n");

            sw.Start();
            t1.Start();
            t2.Start();
            t3.Start();

            Console.WriteLine("--- Запуск опитування станів кожну 1 секунду ---");

            for (int sec = 1; sec <= 9; sec++)
            {
                Thread.Sleep(1000);
                Console.WriteLine(string.Format("\n[T = {0} с] (Пройшло: {1} мс)", sec, sw.ElapsedMilliseconds));
                Console.WriteLine("  " + t1.Name + ": " + t1.ThreadState);
                Console.WriteLine("  " + t2.Name + ": " + t2.ThreadState);
                Console.WriteLine("  " + t3.Name + ": " + t3.ThreadState);
            }

            long remainingMs = 10000 - sw.ElapsedMilliseconds;
            if (remainingMs > 0)
            {
                Thread.Sleep((int)remainingMs);
            }

            sw.Stop();

            Console.WriteLine("\n==================================================");
            Console.WriteLine("=== ФІНАЛЬНИЙ КОНТРОЛЬНИЙ ЗРІЗ (T = 10.0 с) ===");
            Console.WriteLine("  Головний потік (Main): " + Thread.CurrentThread.ThreadState);
            Console.WriteLine("  " + t1.Name + ": " + t1.ThreadState);
            Console.WriteLine("  " + t2.Name + ": " + t2.ThreadState);
            Console.WriteLine("  " + t3.Name + ": " + t3.ThreadState);
            Console.WriteLine("==================================================\n");

            Console.WriteLine("=== ПІДСУМКОВІ МЕТРИКИ ЗАВЕРШЕННЯ ПОТОКІВ ===");
            Console.WriteLine("Потік 1: Час завершення = " + stopTime1 + ", Фактичний час життя = " + lifetime1 + " мс");
            Console.WriteLine("Потік 2: Час завершення = " + stopTime2 + ", Фактичний час життя = " + lifetime2 + " мс");
            Console.WriteLine("Потік 3: Час завершення = " + stopTime3 + ", Фактичний час життя = " + lifetime3 + " мс");
        }
    }
}
