using System;
using System.Threading;

namespace Lab2
{
    public class TankData
    {
        public int TankNumber { get; set; }
        public int PrepTimeMs { get; set; }
        public int AttackTimeMs { get; set; }
        public string Outcome { get; set; }
        public string FinalState { get; set; }
        public Thread ThreadObj { get; set; }

        public TankData(int number)
        {
            TankNumber = number;
            Outcome = "В процесі";
            FinalState = "Unstarted";
        }
    }

    public class Task2
    {
        private static TankData[] tanks = new TankData[4];
        private static Random rand = new Random();

        public static void TankCrewMethod(object param)
        {
            TankData tank = (TankData)param;

            // Phase 1: Preparation (1 - 3 seconds)
            int prep = rand.Next(1000, 3001);
            tank.PrepTimeMs = prep;
            Thread.Sleep(prep);

            // Phase 2: Attack (5 - 10 seconds) with 20% casualty chance
            int attack = rand.Next(5000, 10001);
            tank.AttackTimeMs = attack;

            // Check for casualty during attack (20% chance)
            bool isDestroyed = (rand.Next(1, 101) <= 20);

            if (isDestroyed)
            {
                // Simulated combat damage after part of the attack
                Thread.Sleep(attack / 2);
                tank.Outcome = "Вибув з бою (Уражений противником)";
                tank.FinalState = Thread.CurrentThread.ThreadState.ToString();
                return;
            }

            Thread.Sleep(attack);
            tank.Outcome = "Успішно виконав завдання";
            tank.FinalState = Thread.CurrentThread.ThreadState.ToString();
        }

        public static void Main(string[] args)
        {
            Console.OutputEncoding = System.Text.Encoding.UTF8;
            Console.WriteLine("=== ЛАБОРАТОРНА РОБОТА №2. ЗАВДАННЯ 2 ===");
            Console.WriteLine("Моделювання військової наступальної операції танкової групи\n");

            // Initialize tanks and threads
            for (int i = 0; i < 4; i++)
            {
                tanks[i] = new TankData(i + 1);
                int tankIndex = i;
                tanks[i].ThreadObj = new Thread(TankCrewMethod) { Name = "Танк " + (i + 1) };
            }

            Console.WriteLine("--- ФАЗА 0: Стан екіпажів до запуску двигунів (Unstarted) ---");
            for (int i = 0; i < 4; i++)
            {
                Console.WriteLine("  " + tanks[i].ThreadObj.Name + ": " + tanks[i].ThreadObj.ThreadState);
            }

            Console.WriteLine("\n--- ФАЗА 1: Запуск екіпажів та передстартова підготовка ---");
            for (int i = 0; i < 4; i++)
            {
                tanks[i].ThreadObj.Start(tanks[i]);
            }

            // Monitor preparation phase
            Thread.Sleep(500);
            Console.WriteLine("\nМоніторинг станів під час підготовки (запуск двигунів):");
            for (int i = 0; i < 4; i++)
            {
                Console.WriteLine("  " + tanks[i].ThreadObj.Name + ": " + tanks[i].ThreadObj.ThreadState);
            }

            // Wait for all tanks to finish preparation (max 3 sec + buffer)
            Thread.Sleep(3000);

            Console.WriteLine("\n--- ФАЗА 2: Вихід на рубіж атаки та бойова робота ---");
            Console.WriteLine("Моніторинг станів під час активного бою:");
            for (int i = 0; i < 4; i++)
            {
                Console.WriteLine("  " + tanks[i].ThreadObj.Name + ": " + tanks[i].ThreadObj.ThreadState);
            }

            // Wait for all threads to finish operation completely
            for (int i = 0; i < 4; i++)
            {
                tanks[i].ThreadObj.Join();
                tanks[i].FinalState = tanks[i].ThreadObj.ThreadState.ToString();
            }

            Console.WriteLine("\n=========================================================================================");
            Console.WriteLine("=== ЗВЕДЕНИЙ ЗВІТ БОЙОВОЇ ОПЕРАЦІЇ ТАНКОВОЇ ГРУПИ ===");
            Console.WriteLine("=========================================================================================");
            Console.WriteLine(string.Format("{0,-10} | {1,-18} | {2,-18} | {3,-32} | {4,-12}",
                "Танк №", "Час підготовки", "Тривалість атаки", "Результат виконання", "Фінальний стан"));
            Console.WriteLine(new string('-', 97));

            for (int i = 0; i < 4; i++)
            {
                Console.WriteLine(string.Format("{0,-10} | {1,-18} | {2,-18} | {3,-32} | {4,-12}",
                    "Танк №" + tanks[i].TankNumber,
                    tanks[i].PrepTimeMs + " мс",
                    tanks[i].AttackTimeMs + " мс",
                    tanks[i].Outcome,
                    tanks[i].FinalState));
            }
            Console.WriteLine("=========================================================================================");
        }
    }
}
