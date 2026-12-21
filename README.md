# Signal — Customer Intelligence

An end-to-end customer feedback analytics application using the Amazon Reviews 2023 research dataset. Signal helps product teams identify recurring complaints, inspect rating trends, classify low-rating review text and explore evidence through a retrieval-augmented assistant.

## Quick start

Requires Python 3.9+.

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m app.ingest --category All_Beauty --limit 5000
python -m app.metadata --category All_Beauty
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000. The API documentation is at http://127.0.0.1:8000/docs.

The ingestion command samples the official compressed dataset using a fixed random seed. It also accepts a local JSONL or JSONL.GZ source with `--file`. Review text and metadata are saved in a local SQLite database; the database is excluded from Git.

## Workspaces

- **Overview:** customer pulse, rating distribution, time-window filtering and highest-frequency complaint themes.
- **Customer journey:** five inferred experience stages, frequency and directly inspectable review evidence.
- **Products:** named product catalog, ASIN or brand search, review-count filtering, Wilson lower-bound risk and comparison of up to four products.
- **Opportunities:** actionable investigation prompts with complaint counts and supporting reviews.
- **AI analyst:** intent-aware TF-IDF retrieval, matched-evidence rating chart, local statistical summary, and optional LLM synthesis.
- **Model studio:** confusion matrix, precision–recall curve, ROC AUC, average precision, vocabulary coefficients and interactive text classification with feature contributions.

Product metadata is imported separately from the official `meta_All_Beauty` dataset. Product names and store names are available where their ASIN matches the sample. Both ingestion commands accept local official compressed files via `--file`.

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
| ROC AUC | 0.956 |
| Average precision | 0.840 |

The classifier uses review title and text, a 75/25 stratified split, and a class-balanced logistic regression model. Rating defines the target and is excluded from features. This is a retrospective low-rating classification baseline; it does not predict outcomes before review submission. Random splitting may overestimate performance on new products or future reviews; review language can explicitly mention a star rating. Model coefficients and predictions are descriptive and the probability estimates are not calibrated.

Complaint matching uses transparent keyword rules and may include false positives. Counts can overlap. Journey stages are inferred from low-rated review keywords. Wilson lower bounds prioritize products with more statistically supported low-rating rates. Retrieval uses sparse TF-IDF cosine similarity with complaint-intent filtering. The dashboard reflects the sample rather than the entire Amazon marketplace.

## LLM-assisted answers

Set `OPENAI_API_KEY` in your shell and optionally `OPENAI_MODEL` to enable generated answers with cited review IDs. Without credentials, the assistant displays a local statistical summary and matching review evidence directly. Retrieved review excerpts are sent to the configured LLM provider only when you submit a question with an API key configured.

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
