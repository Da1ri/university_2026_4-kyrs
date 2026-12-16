from flask import Flask, jsonify

app = Flask(__name__)

@app.route("/data")
def data():
    return jsonify({
        "message": "Привіт від сервісу api!",
        "service": "api",
        "author": "Серебрянський Артем Олександрович",
        "group": "KN1-B23",
        "lab": "Лабораторна робота №4 (Мережі Docker)"
    })

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001)
