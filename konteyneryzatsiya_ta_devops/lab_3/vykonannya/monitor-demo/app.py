import time, threading, os
from flask import Flask

app = Flask(__name__)
counter = 0
APP_NAME = os.environ.get("APP_NAME", "monitor-demo")

def heartbeat():
    global counter
    while True:
        counter += 1
        print(f"[{APP_NAME}] серцебиття #{counter}", flush=True)
        time.sleep(3)

threading.Thread(target=heartbeat, daemon=True).start()

@app.route("/")
def index():
    return f"""<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Лабораторна робота №3 - {APP_NAME}</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #1f4037 0%, #99f2c8 100%);
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            color: #333;
        }}
        .card {{
            background: #ffffff;
            border-radius: 16px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.25);
            padding: 40px;
            max-width: 550px;
            text-align: center;
        }}
        h1 {{ color: #1f4037; font-size: 24px; margin-bottom: 10px; }}
        .badge {{ background: #28a745; color: white; padding: 6px 14px; border-radius: 20px; font-weight: bold; font-size: 14px; display: inline-block; margin-bottom: 15px; }}
        .metric {{ background: #e8f8f5; border: 1px solid #28a745; border-radius: 8px; padding: 15px; margin: 20px 0; font-size: 18px; font-weight: bold; color: #1f4037; }}
        .info {{ font-size: 14px; color: #555; text-align: left; background: #f8f9fa; padding: 14px; border-radius: 6px; line-height: 1.6; }}
        .footer {{ margin-top: 20px; font-size: 12px; color: #888; }}
    </style>
</head>
<body>
    <div class="card">
        <div class="badge">Контейнер: {APP_NAME}</div>
        <h1>ЛР №3: Керування контейнерами</h1>
        <div class="metric">💓 Ударів серця (Heartbeat): {counter}</div>
        <div class="info">
            <p>👨‍🎓 <b>Виконав:</b> Серебрянський Артем Олександрович</p>
            <p>🏫 <b>Група:</b> KN1-B23</p>
            <p>🌐 <b>Статус:</b> Застосунок працює у фоновому режимі</p>
            <p>⚙️ <b>Ендпоінти:</b> <code>/health</code> (перевірка стану), <code>/burn</code> (CPU-навантаження)</p>
        </div>
        <div class="footer">Кам'янець-Подільський національний університет імені Івана Огієнка • 2026</div>
    </div>
</body>
</html>"""

@app.route("/health")
def health():
    return "OK", 200

@app.route("/burn")
def burn():
    end = time.time() + 5
    x = 0
    while time.time() < end:
        x += 1
    return f"Навантаження CPU завершено ({x} ітерацій)"

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
