import os
import requests
from flask import Flask

app = Flask(__name__)
API_HOST = os.environ.get("API_HOST", "api")

@app.route("/")
def index():
    try:
        r = requests.get(f"http://{API_HOST}:5001/data", timeout=3)
        api_data = r.json()
        return f"""<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Лабораторна робота №4 - Мережі Docker</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #093028 0%, #237a57 100%);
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
        h1 {{ color: #093028; font-size: 24px; margin-bottom: 10px; }}
        .badge {{ background: #28a745; color: white; padding: 6px 14px; border-radius: 20px; font-weight: bold; font-size: 13px; display: inline-block; margin-bottom: 20px; }}
        .box {{ background: #e8f5e9; border: 2px dashed #28a745; border-radius: 10px; padding: 20px; margin: 20px 0; text-align: left; font-size: 14px; line-height: 1.6; }}
        .success {{ color: #155724; font-weight: bold; font-size: 16px; margin-bottom: 8px; }}
        .info {{ background: #f8f9fa; border-radius: 8px; padding: 15px; text-align: left; font-size: 14px; line-height: 1.7; }}
        .footer {{ margin-top: 20px; font-size: 12px; color: #888; }}
    </style>
</head>
<body>
    <div class="card">
        <div class="badge">Docker Network: Bridge DNS Resolution</div>
        <h1>ЛР №4: Мережі Docker</h1>
        <div class="box">
            <div class="success">✅ Успішне з'єднання з мікросервісом API за іменем "{API_HOST}"!</div>
            <div><b>Повідомлення від API:</b> {api_data.get('message')}</div>
            <div><b>Сервіс-відправник:</b> {api_data.get('service')}</div>
        </div>
        <div class="info">
            <p>👨‍🎓 <b>Виконав:</b> Серебрянський Артем Олександрович</p>
            <p>🏫 <b>Група:</b> KN1-B23</p>
            <p>🌐 <b>Внутрішній URL API:</b> <code>http://{API_HOST}:5001/data</code> (DNS-резолюція Docker)</p>
            <p>🔒 <b>Безпека:</b> Сервіс API не опублікований на хості, доступний лише всередині мережі</p>
        </div>
        <div class="footer">Кам'янець-Подільський національний університет імені Івана Огієнка • 2026</div>
    </div>
</body>
</html>"""
    except Exception as e:
        return f"""<!DOCTYPE html>
<html lang="uk">
<head><meta charset="UTF-8"><title>Помилка з'єднання</title></head>
<body style="font-family: sans-serif; padding: 50px; background: #fff0f0; color: #721c24;">
    <h2>❌ Помилка з'єднання з сервісом api ({API_HOST}):</h2>
    <p><code>{e}</code></p>
    <p><i>Примітка: У дефолтній мережі bridge вбудований DNS за іменем контейнера відсутній!</i></p>
</body>
</html>""", 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
