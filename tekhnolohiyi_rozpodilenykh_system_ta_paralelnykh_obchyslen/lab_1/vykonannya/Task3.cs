using System;
using System.Threading;

namespace Lab1
{
    public class Task3
    {
        static int workerSleep = 300;

        public static void SecondaryWork()
        {
            for (int i = 1; i <= 3; i++)
            {
                Console.WriteLine(string.Format("[Додатковий потік] Повідомлення #{0}", i));
                Thread.Sleep(workerSleep);
            }
        }

        public static void Main(string[] args)
        {
            Console.OutputEncoding = System.Text.Encoding.UTF8;
            Console.WriteLine("=== Завдання 3. Дослідження впливу Sleep() ===");

            int mainSleep = 100;
            if (args != null && args.Length > 0) int.TryParse(args[0], out mainSleep);
            if (args != null && args.Length > 1) int.TryParse(args[1], out workerSleep);

            Console.WriteLine(string.Format("Параметри: Main Sleep = {0} ms, Worker Sleep = {1} ms", mainSleep, workerSleep));

            Thread worker = new Thread(SecondaryWork);
            worker.Start();

            for (int i = 1; i <= 3; i++)
            {
                Console.WriteLine(string.Format("[Головний потік] Повідомлення #{0}", i));
                Thread.Sleep(mainSleep);
            }

            worker.Join();
            Console.WriteLine("Завдання 3 завершено.");
        }
    }
}
