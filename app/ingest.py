import argparse
import gzip
import hashlib
import json
import io
import random
from datetime import datetime, timezone

import httpx

from app.repository import connect



def normalize(row):
    body = str(row.get("text") or "").strip()
    product = str(row.get("parent_asin") or row.get("asin") or "")
    rating = float(row["rating"])
    if not body or not product or not 1 <= rating <= 5:
        return None
    date = datetime.fromtimestamp(row["timestamp"] / 1000, timezone.utc).date().isoformat()
    identity = hashlib.sha256(json.dumps(row, sort_keys=True).encode()).hexdigest()[:20]
    return (identity, product, str(row.get("title") or ""), body,
            rating, date, int(bool(row.get("verified_purchase"))))


def sample_rows(lines, limit, seed=42):
    rng = random.Random(seed)
    sample = []
    for index, line in enumerate(lines):
        if index < limit:
            sample.append(line)
        else:
            position = rng.randrange(index + 1)
            if position < limit:
                sample[position] = line
    yield from (json.loads(line) for line in sample)


def download(category, limit):
    url = ("https://mcauleylab.ucsd.edu/public_datasets/data/amazon_2023/"
           f"raw/review_categories/{category}.jsonl.gz")
    with httpx.Client(timeout=90, follow_redirects=True) as client:
        with client.stream("GET", url) as response:
            response.raise_for_status()
            with gzip.GzipFile(fileobj=io.BytesIO(b"".join(response.iter_bytes()))) as source:
                yield from sample_rows(source, limit)


def import_rows(rows):
    count = 0
    with connect() as db:
        for row in rows:
            record = normalize(row)
            if record:
                db.execute("INSERT OR REPLACE INTO reviews VALUES (?, ?, ?, ?, ?, ?, ?)", record)
                count += 1
    return count


def main():
    parser = argparse.ArgumentParser(description="Import Amazon Reviews 2023")
    parser.add_argument("--category", default="All_Beauty")
    parser.add_argument("--limit", type=int, default=2000)
    parser.add_argument("--file", help="Local JSONL export of the official dataset")
    args = parser.parse_args()
    if args.file:
        opener = gzip.open if args.file.endswith(".gz") else open
        with opener(args.file, "rt", encoding="utf-8") as source:
            count = import_rows(sample_rows(source, args.limit))
    else:
        count = import_rows(download(args.category, args.limit))
    print(f"Imported {count} reviews")


if __name__ == "__main__":
    main()
