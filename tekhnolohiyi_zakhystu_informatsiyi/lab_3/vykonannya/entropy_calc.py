#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Розрахунок інформаційної ентропії паролів та оцінка часу підбору
Лабораторна робота № 3: «Слабкості автентифікації та хешування»
Студент: Серебрянський Артем Олександрович, група KN1-B23
"""

import math

def calculate_entropy(length, alphabet_size):
    # E = L * log2(R)
    combinations = alphabet_size ** length
    entropy = length * math.log2(alphabet_size)
    return entropy, combinations

def estimate_time(combinations, speed_hps):
    seconds = combinations / speed_hps
    if seconds < 1:
        return f"{seconds*1000:.2f} мілісекунд"
    elif seconds < 60:
        return f"{seconds:.2f} секунд"
    elif seconds < 3600:
        return f"{seconds/60:.2f} хвилин"
    elif seconds < 86400:
        return f"{seconds/3600:.2f} годин"
    elif seconds < 86400 * 365:
        return f"{seconds/86400:.2f} днів"
    elif seconds < 86400 * 365 * 1000:
        return f"{seconds/(86400*365):.2f} років"
    else:
        return f"{seconds/(86400*365):.2e} років (астрономічний час)"

scenarios = [
    ("Лише цифри (0-9)", 6, 10),
    ("Малі літери (a-z)", 6, 26),
    ("Змішаний (a-z, A-Z, 0-9, спец)", 8, 72),
    ("Змішаний (a-z, A-Z, 0-9, спец)", 10, 72),
    ("Змішаний (a-z, A-Z, 0-9, спец)", 12, 72),
    ("Змішаний (a-z, A-Z, 0-9, спец)", 16, 72),
]

print(f"{'Тип та довжина пароля':<35} | {'Алфавіт R':<10} | {'Ентропія (біт)':<15} | {'Час (MD5, 10 GH/s)':<22} | {'Час (bcrypt, 100 H/s)':<25}")
print("-" * 115)

for name, length, R in scenarios:
    entropy, comb = calculate_entropy(length, R)
    time_fast = estimate_time(comb, 10e9) # 10 GH/s GPU cluster
    time_slow = estimate_time(comb, 100)  # 100 H/s CPU bcrypt
    print(f"{name + f' (L={length})':<35} | {R:<10} | {entropy:<15.2f} | {time_fast:<22} | {time_slow:<25}")
