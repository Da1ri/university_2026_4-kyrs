import time
import redis
from flask import Flask

app = Flask(__name__)
cache = redis.Redis(host='redis', port=6379)

def get_hit_count():
    retries = 5
    while True:
        try:
            return cache.incr('hits')
        except redis.exceptions.ConnectionError as exc:
            if retries == 0:
                raise exc
            retries -= 1
            time.sleep(0.5)

@app.route('/')
def hello():
    count = get_hit_count()
    return f'''<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Лабораторна робота №1 - Варіант 7</title>
    <style>
        body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f0f2f5; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }}
        .card {{ background: white; padding: 40px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); text-align: center; max-width: 500px; }}
        h1 {{ color: #1a365d; margin-bottom: 20px; }}
        p {{ font-size: 1.2rem; color: #4a5568; }}
        .badge {{ background: #3182ce; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold; display: inline-block; margin-top: 10px; font-size: 1.5rem; }}
    </style>
</head>
<body>
    <div class="card">
        <h1>Лабораторна робота №1 (Варіант 7) Серебрянський Артем (Архангел)</h1>
        <p>Веб-додаток <b>Flask + Redis</b> працює успішно у Docker!</p>
        <p>Цю сторінку відвідано:</p>
        <div class="badge">{count} раз(ів)</div>
    </div>
</body>
</html>'''

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
