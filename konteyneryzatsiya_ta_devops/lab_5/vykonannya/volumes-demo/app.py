import json, os, datetime
from flask import Flask, request

app = Flask(__name__)
DATA_DIR = "/data"
NOTES_FILE = os.path.join(DATA_DIR, "notes.json")

def load_notes():
    if not os.path.exists(NOTES_FILE):
        return []
    with open(NOTES_FILE, "r", encoding="utf-8") as f:
        return json.load(f)

def save_notes(notes):
    os.makedirs(DATA_DIR, exist_ok=True)
    with open(NOTES_FILE, "w", encoding="utf-8") as f:
        json.dump(notes, f, ensure_ascii=False, indent=2)

@app.route("/notes", methods=["GET"])
def get_notes():
    return {"notes": load_notes()}

@app.route("/notes", methods=["POST"])
def add_note():
    text = request.args.get("text", "")
    notes = load_notes()
    notes.append({"text": text, "time": str(datetime.datetime.now())})
    save_notes(notes)
    return {"notes": notes}

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
