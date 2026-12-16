from flask import Flask
import redis

app = Flask(__name__)
r = redis.Redis(host="cache", port=6379, decode_responses=True)

@app.route("/data")
def data():
    count = r.incr("hits")
    return {"message": "Привіт від сервісу api!", "service": "api", "hits": count}

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001)
