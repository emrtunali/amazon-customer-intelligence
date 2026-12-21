from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.analytics import summarize
from app.model import train
from app.repository import reviews
from app.retrieval import answer

app = FastAPI(title="Signal — Customer Intelligence")


class Question(BaseModel):
    question: str = Field(min_length=3, max_length=500)
    product: str = ""


@app.get("/api/dashboard")
def dashboard(product: str = ""):
    all_rows = reviews()
    selected = [r for r in all_rows if r["product"] == product] if product else all_rows
    return {**summarize(selected), "products": sorted({r["product"] for r in all_rows}),
            "reviews": selected[:20]}


@app.get("/api/model")
def model():
    _, report = train(reviews())
    return report


@app.post("/api/ask")
def ask(payload: Question):
    try:
        return answer(payload.question, reviews(payload.product))
    except Exception as error:
        raise HTTPException(502, "The answer provider is unavailable.") from error


app.mount("/", StaticFiles(directory=Path(__file__).parent.parent / "static", html=True), name="static")
