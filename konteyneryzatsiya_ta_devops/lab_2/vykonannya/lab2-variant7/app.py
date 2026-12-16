import os
from flask import Flask

app = Flask(__name__)

@app.route("/")
def home():
    app_name = os.environ.get("APP_NAME", "Не визначено (дефолтне значення)")
    return f"""<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Лабораторна робота №2 - Варіант 7</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%);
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
            box-shadow: 0 15px 35px rgba(0,0,0,0.3);
            padding: 40px;
            max-width: 600px;
            width: 90%;
            text-align: center;
        }}
        h1 {{
            color: #1e3c72;
            font-size: 24px;
            margin-bottom: 8px;
        }}
        h2 {{
            color: #555;
            font-size: 17px;
            font-weight: 500;
            margin-top: 0;
            margin-bottom: 24px;
        }}
        .badge {{
            display: inline-block;
            background-color: #007bff;
            color: white;
            padding: 6px 14px;
            border-radius: 20px;
            font-size: 13px;
            font-weight: 600;
            margin-bottom: 20px;
        }}
        .env-box {{
            background-color: #e8f4fd;
            border: 2px dashed #007bff;
            border-radius: 10px;
            padding: 20px;
            margin: 20px 0;
        }}
        .env-label {{
            font-size: 13px;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #0056b3;
            font-weight: bold;
            margin-bottom: 6px;
        }}
        .env-value {{
            font-size: 20px;
            font-weight: bold;
            color: #111;
            word-break: break-word;
        }}
        .meta-list {{
            background: #f8f9fa;
            border-radius: 8px;
            padding: 15px 20px;
            text-align: left;
            font-size: 15px;
            line-height: 1.8;
            margin-top: 20px;
        }}
        .meta-list b {{
            color: #2c5364;
        }}
        .footer {{
            margin-top: 25px;
            font-size: 12px;
            color: #888;
        }}
    </style>
</head>
<body>
    <div class="card">
        <div class="badge">Варіант №7 • Індивідуальне завдання</div>
        <h1>Контейнеризація та DevOps — ЛР №2</h1>
        <h2>Тема: Створення власних образів за допомогою Dockerfile</h2>

        <div class="env-box">
            <div class="env-label">Значення змінної оточення ENV APP_NAME:</div>
            <div class="env-value">{app_name}</div>
        </div>

        <div class="meta-list">
            <div>👨‍🎓 <b>Виконав:</b> Серебрянський Артем Олександрович</div>
            <div>🏫 <b>Група:</b> KN1-B23 (4-й курс)</div>
            <div>🐳 <b>Базовий образ:</b> python:3.12-slim</div>
            <div>🌐 <b>Порт контейнера:</b> 5000</div>
            <div>⚙️ <b>Механізм передачі:</b> Інструкція ENV у Dockerfile / прапорець -e команди docker run</div>
        </div>

        <div class="footer">
            Кам'янець-Подільський національний університет імені Івана Огієнка &bull; 2026
        </div>
    </div>
</body>
</html>"""

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
