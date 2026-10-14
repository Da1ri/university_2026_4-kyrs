using System;
using System.Threading;

namespace Lab1
{
    public class Task6
    {
        static int[] array = { 3, 8, 5, 12, 7 };

        public static void ProcessRange(int start, int end, string threadName)
        {
            for (int i = start; i < end; i++)
            {
                int oldVal = array[i];
                if (oldVal % 2 != 0)
                {
                    array[i] = oldVal + 1;
                    Console.WriteLine(string.Format("[{0}] Елемент [{1}]: {2} (непарне) -> {3} (парне)", threadName, i, oldVal, array[i]));
                }
                else
                {
                    array[i] = oldVal + 1;
                    Console.WriteLine(string.Format("[{0}] Елемент [{1}]: {2} (парне) -> {3} (непарне)", threadName, i, oldVal, array[i]));
                }
            }
        }

        public static void Main(string[] args)
        {
            Console.OutputEncoding = System.Text.Encoding.UTF8;
            Console.WriteLine("=== Завдання 6. Коректна робота зі спільними даними через розподіл елементів ===");
            Console.WriteLine("Початковий масив: " + string.Join(", ", array));

            int mid = array.Length / 2;

            Thread worker1 = new Thread(() => ProcessRange(0, mid, "Потік 1 (індекси 0..1)"));
            Thread worker2 = new Thread(() => ProcessRange(mid, array.Length, "Потік 2 (індекси 2..4)"));

            worker1.Start();
            worker2.Start();

            worker1.Join();
            worker2.Join();

            Console.WriteLine("Результуючий масив: " + string.Join(", ", array));
        }
    }
}
