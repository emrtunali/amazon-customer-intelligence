import os
import sqlite3
from pathlib import Path

DB_PATH = Path(os.getenv("REVIEW_DB", "data/reviews.db"))
SCHEMA = """
CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY, product TEXT NOT NULL, title TEXT NOT NULL,
    body TEXT NOT NULL, rating REAL NOT NULL CHECK(rating BETWEEN 1 AND 5),
    date TEXT NOT NULL, verified INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reviews_product ON reviews(product);
CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, store TEXT NOT NULL
);
"""


def connect():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(DB_PATH)
    db.row_factory = sqlite3.Row
    db.executescript(SCHEMA)
    return db


def reviews(product=None):
    with connect() as db:
        if product:
            rows = db.execute("SELECT * FROM reviews WHERE product = ?", (product,))
        else:
            rows = db.execute("SELECT * FROM reviews")
        return [dict(row) for row in rows]


def product_catalog():
    with connect() as db:
        return {row["id"]: {"title": row["title"], "store": row["store"]}
                for row in db.execute("SELECT * FROM products")}
