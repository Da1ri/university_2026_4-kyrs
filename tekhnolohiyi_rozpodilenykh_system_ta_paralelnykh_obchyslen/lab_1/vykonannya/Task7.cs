using System;
using System.Threading;

namespace Lab1
{
    public class Task7
    {
        static int[] array = { 3, 8, 5, 12, 7 };
        static object locker = new object();

        public static void ConvertOddToEven()
        {
            for (int i = 0; i < array.Length; i++)
            {
                lock (locker)
                {
                    int val = array[i];
                    if (val % 2 != 0)
                    {
                        array[i] = val + 1;
                        Console.WriteLine(string.Format("[Потік 1 (lock)] Елемент [{0}]: {1} -> {2}", i, val, array[i]));
                    }
                }
                Thread.Sleep(20);
            }
        }

        public static void ConvertEvenToOdd()
        {
            for (int i = 0; i < array.Length; i++)
            {
                lock (locker)
                {
                    int val = array[i];
                    if (val % 2 == 0)
                    {
                        array[i] = val + 1;
                        Console.WriteLine(string.Format("[Потік 2 (lock)] Елемент [{0}]: {1} -> {2}", i, val, array[i]));
                    }
                }
                Thread.Sleep(20);
            }
        }

        public static void Main(string[] args)
        {
            Console.OutputEncoding = System.Text.Encoding.UTF8;
            Console.WriteLine("=== Завдання 7. Синхронізація доступу до спільних даних за допомогою lock ===");
            Console.WriteLine("Початковий масив: " + string.Join(", ", array));

            Thread worker1 = new Thread(ConvertOddToEven);
            Thread worker2 = new Thread(ConvertEvenToOdd);

            worker1.Start();
            worker2.Start();

            worker1.Join();
            worker2.Join();

            Console.WriteLine("Результуючий масив: " + string.Join(", ", array));
        }
    }
}
