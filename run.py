"""Serve the birthday tribute and its local assets on loopback."""

import argparse
from pathlib import Path

from flask import Flask, render_template, send_from_directory

app = Flask(__name__)
app.config["TEMPLATES_AUTO_RELOAD"] = True
AUDIO_DIR = Path(app.root_path) / "audio"
PHOTO_DIR = Path(app.root_path) / "pics"


@app.get("/audio/<path:filename>")
def audio_file(filename):
    return send_from_directory(AUDIO_DIR, filename, mimetype="audio/mpeg", conditional=True)


@app.get("/photos/<path:filename>")
def photo_file(filename):
    return send_from_directory(PHOTO_DIR, filename, conditional=True)


@app.get("/")
@app.get("/spine")
@app.get("/month/<slug>")
@app.get("/farewell")
def tribute(slug=None):
    return render_template("index.html")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    options = parser.parse_args()
    app.run(host="127.0.0.1", port=options.port, debug=False)
