# Signal — Customer Intelligence

An end-to-end customer feedback analytics application using the Amazon Reviews 2023 research dataset. Signal helps product teams identify recurring complaints, inspect rating trends, classify low-rating review text and explore evidence through a retrieval-augmented assistant.

## Quick start

Requires Python 3.9+.

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m app.ingest --category All_Beauty --limit 5000
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000. The API documentation is at http://127.0.0.1:8000/docs.

The ingestion command samples the official compressed dataset using a fixed random seed. It also accepts a local JSONL or JSONL.GZ source with `--file`. Review text and metadata are saved in a local SQLite database; the database is excluded from Git.

## Workflow

```mermaid
flowchart LR
  A[Amazon Reviews 2023] --> B[Sampling and normalization]
  B --> C[(SQLite)]
  C --> D[Rating and complaint analytics]
  C --> E[TF-IDF and logistic regression]
  C --> F[TF-IDF retrieval]
  F --> G[Optional LLM synthesis with review IDs]
  D --> H[FastAPI]
  E --> H
  G --> H
  H --> I[Signal dashboard]
```

## Real-data baseline

A seeded reservoir sample of 5,000 rows from the 701,528-row All_Beauty file yielded 4,991 unique valid reviews.

| Measure | Value |
|---|---:|
| Average rating | 3.98 / 5 |
| Low ratings (1–2 stars) | 20.6% |
| Verified purchases | 90.6% |
| Held-out examples | 1,248 |
| Accuracy | 90.1% |
| Negative precision | 70.2% |
| Negative recall | 89.9% |
| Negative F1 | 78.8% |

The classifier uses review title and text, a 75/25 stratified split, and a class-balanced logistic regression model. Rating defines the target and is excluded from features. This is a retrospective low-rating classification baseline; it does not predict outcomes before review submission. Random splitting may overestimate performance on new products or future reviews.

Complaint matching uses transparent keyword rules and may include false positives. Counts can overlap. Retrieval uses sparse TF-IDF cosine similarity. The dashboard reflects the sample rather than the entire Amazon marketplace.

## LLM-assisted answers

Set `OPENAI_API_KEY` in your shell and optionally `OPENAI_MODEL` to enable generated answers with cited review IDs. Without credentials, the assistant displays matching review evidence directly. Retrieved review excerpts are sent to the configured LLM provider only when you submit a question with an API key configured.

## Docker

```bash
docker build -t signal .
docker run --rm -p 8000:8000 -v "$PWD/data:/app/data" signal
```

## Verification

```bash
python -m pytest
```

The included CI workflow runs the automated tests on pushes and pull requests.

## Data source

Hou et al., Amazon Reviews 2023, McAuley Lab. See the [dataset documentation](https://amazon-reviews-2023.github.io/) and [dataset card](https://huggingface.co/datasets/McAuley-Lab/Amazon-Reviews-2023) for usage details and citation. This is an independent research portfolio project.
