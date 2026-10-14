using System;
using System.Threading;

namespace Lab1
{
    public class Task1
    {
        public static void SecondaryWork()
        {
            Console.WriteLine("Рік навчання 2026");
            Console.WriteLine("Студент Серебрянський Артем Олександрович");
        }

        public static void Main(string[] args)
        {
            Console.OutputEncoding = System.Text.Encoding.UTF8;
            Console.WriteLine("=== Завдання 1. Створення одного додаткового потоку ===");

            Thread worker = new Thread(SecondaryWork);
            worker.Start();

            Console.WriteLine("Лабораторна робота № 1");

            Thread.Sleep(300);
        }
    }
}
