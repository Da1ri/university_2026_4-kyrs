using System;
using System.Threading;

namespace Lab1
{
    public class Task2
    {
        public static void SecondaryWork()
        {
            Console.WriteLine("Рік навчання 2026");
            Console.WriteLine("Студент Серебрянський Артем Олександрович");
        }

        public static void Main(string[] args)
        {
            Console.OutputEncoding = System.Text.Encoding.UTF8;
            Console.WriteLine("=== Завдання 2. Очікування завершення потоку за допомогою Join() ===");

            Thread worker = new Thread(SecondaryWork);
            worker.Start();

            Console.WriteLine("Лабораторна робота № 1");

            worker.Join();

            Console.WriteLine("Перше завдання виконав");
        }
    }
}
