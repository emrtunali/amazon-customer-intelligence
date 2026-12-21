from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.analytics import summarize
from app.intelligence import comparison, journey, opportunities, portfolio
from app.model import explain
from app.model_service import current_model
from app.repository import product_catalog, reviews
from app.retrieval import answer

app = FastAPI(title="Signal — Customer Intelligence")


class Question(BaseModel):
    question: str = Field(min_length=3, max_length=500)
    product: str = ""


class Prediction(BaseModel):
    text: str = Field(min_length=3, max_length=5000)


@app.get("/api/dashboard")
def dashboard(product: str = ""):
    all_rows = reviews()
    selected = [r for r in all_rows if r["product"] == product] if product else all_rows
    return {**summarize(selected), "products": sorted({r["product"] for r in all_rows}),
            "reviews": selected[:20], "catalog": product_catalog(), "journey": journey(selected),
            "opportunities": opportunities(selected)}


@app.get("/api/products")
def products(minimum: int = Query(3, ge=1, le=100)):
    catalog = product_catalog()
    return [{**item, **catalog.get(item['id'], {})} for item in portfolio(reviews(), minimum)]


@app.get("/api/compare")
def compare(product: list[str] = Query(default=[])):
    catalog = product_catalog()
    return [{**item, **catalog.get(item['id'], {})} for item in comparison(reviews(), product[:4])]


@app.get("/api/model")
def model():
    return current_model()[1]


@app.post("/api/predict")
def predict(payload: Prediction):
    classifier, _ = current_model()
    if classifier is None:
        raise HTTPException(409, "Insufficient training data.")
    return explain(classifier, payload.text)


@app.post("/api/ask")
def ask(payload: Question):
    try:
        return answer(payload.question, reviews(payload.product))
    except Exception as error:
        raise HTTPException(502, "The answer provider is unavailable.") from error


app.mount("/", StaticFiles(directory=Path(__file__).parent.parent / "static", html=True), name="static")
