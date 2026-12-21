from app.intelligence import comparison, journey, opportunities, portfolio, wilson_lower
from app.model import explain, train
from app.retrieval import answer, retrieve


def review(index, product, rating, text):
    return {"id": str(index), "product": product, "title": "Customer review",
            "body": text, "rating": rating, "date": "2023-01-01", "verified": 1}


def test_product_risk_and_comparison():
    rows = [review(i, "A", 1, "broken delivery") for i in range(4)]
    rows += [review(i+4, "B", 5, "excellent") for i in range(4)]
    products = portfolio(rows)
    assert products[0]["id"] == "A"
    assert 0 < products[0]["risk"] < 100
    assert comparison(rows, ["B"])[0]["negative_rate"] == 0
    assert wilson_lower(4, 4) > wilson_lower(1, 1)


def test_journey_and_opportunity_evidence():
    rows = [review(1, "A", 1, "broken packaging and refund"),
            review(2, "A", 5, "great packaging")]
    delivery = next(stage for stage in journey(rows) if stage["name"] == "Delivery")
    assert delivery["count"] == 1
    assert delivery["sources"][0]["id"] == "1"
    assert opportunities([])[0]["count"] == 0


def test_complaint_retrieval_uses_negative_reviews(monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    rows = [review(1, "A", 1, "shipping packaging damaged"),
            review(2, "B", 5, "no complaints fast shipping")]
    found = retrieve("complaints about shipping", rows)
    assert [row["id"] for row in found] == ["1"]
    result = answer("complaints about shipping", rows)
    assert result["mode"] == "retrieval"
    assert sum(item["count"] for item in result["chart"]) == 1
    assert "1 matching review" in result["answer"]


def test_model_diagnostics_and_explanation():
    rows = [review(i, "A", 1 if i % 2 else 5,
                   "broken terrible" if i % 2 else "excellent wonderful") for i in range(60)]
    model, report = train(rows)
    assert sum(map(sum, report["confusion"])) == report["test_size"]
    assert report["average_precision"] == 1
    assert report["curve"]
    prediction = explain(model, "broken terrible")
    assert prediction["probability"] > 0.5
    assert any(term["word"] == "broken" for term in prediction["terms"])
