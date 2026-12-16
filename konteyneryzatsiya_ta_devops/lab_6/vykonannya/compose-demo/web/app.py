import os
from flask import Flask
import requests

app = Flask(__name__)
API_URL = os.environ.get("API_URL", "http://api:5001")

@app.route("/")
def index():
    try:
        r = requests.get(f"{API_URL}/data", timeout=3)
        return f"Відповідь від api: {r.json()}"
    except Exception as e:
        return f"Помилка з'єднання з api: {e}", 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
