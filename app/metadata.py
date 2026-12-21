"""Import official product metadata for products represented in the review corpus."""
import argparse
import gzip
import json
import tempfile

import httpx

from app.repository import connect


def import_metadata(lines):
    with connect() as db:
        ids = {row[0] for row in db.execute("SELECT DISTINCT product FROM reviews")}
        records = []
        for line in lines:
            row = json.loads(line)
            product = row.get("parent_asin")
            if product in ids:
                records.append((product, str(row.get("title") or product), str(row.get("store") or "")))
        db.executemany("INSERT OR REPLACE INTO products VALUES (?, ?, ?)", records)
    return len(records)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--file", help="Local official metadata JSONL.GZ")
    parser.add_argument("--category", default="All_Beauty")
    args = parser.parse_args()
    if args.file:
        with gzip.open(args.file, "rt", encoding="utf-8") as source:
            print(f"Imported {import_metadata(source)} product records")
        return
    url = ("https://mcauleylab.ucsd.edu/public_datasets/data/amazon_2023/"
           f"raw/meta_categories/meta_{args.category}.jsonl.gz")
    with tempfile.TemporaryFile() as download:
        with httpx.stream("GET", url, timeout=90, follow_redirects=True) as response:
            response.raise_for_status()
            for chunk in response.iter_bytes():
                download.write(chunk)
        download.seek(0)
        with gzip.GzipFile(fileobj=download) as source:
            print(f"Imported {import_metadata(source)} product records")


if __name__ == "__main__":
    main()
