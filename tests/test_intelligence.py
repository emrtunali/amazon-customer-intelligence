from app.analytics import summarize
from app.ingest import normalize
from app.retrieval import retrieve
from app.model import train


def row(i, rating):
    return {"id": str(i), "title": "Customer", "body": "broken packaging" if rating == 1 else "excellent quality",
            "product": "X", "rating": rating, "date": "2023-01-01", "verified": 1}


def test_analytics_and_retrieval():
    rows = [row(1, 1), row(2, 5)]
    result = summarize(rows)
    assert result["average"] == 3
    assert result["negative_rate"] == 50
    assert retrieve("broken", rows)[0]["id"] == "1"
    assert not retrieve("unrelated", rows)


def test_model():
    rows = [row(i, 1 if i % 2 else 5) for i in range(40)]
    _, result = train(rows)
    assert result["status"] == "ready"
    assert result["metrics"]["accuracy"] == 1


def test_ingest():
    record = normalize({"text": "Great", "parent_asin": "X", "rating": 5,
                        "timestamp": 1672531200000, "verified_purchase": True})
    assert record[1] == "X"
    assert record[5] == "2023-01-01"
