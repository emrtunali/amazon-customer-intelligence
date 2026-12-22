<div align="center">

# Signal

**Customer intelligence from real-world Amazon reviews**

An interactive analytics and AI workspace for identifying product friction, investigating customer feedback, and understanding machine learning predictions.

[![Python](https://img.shields.io/badge/Python-3.9%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?logo=scikitlearn&logoColor=white)](https://scikit-learn.org/)
[![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)](https://sqlite.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)

[Features](#features) · [Model evaluation](#model-evaluation) · [Architecture](#architecture) · [Quick start](#quick-start)

</div>

![Signal overview dashboard](docs/screenshots/overview.jpg)

## The problem

Product teams receive thousands of customer reviews, but identifying recurring friction, prioritizing product improvements, and investigating customer sentiment manually takes time. Signal turns unstructured review text into measurable signals, review-level evidence, and interactive model diagnostics.

The application integrates data engineering, natural language processing, machine learning, statistical analysis, retrieval-augmented generation, and a responsive web interface.

## Project at a glance

| Metric | Observed result |
| :--- | ---: |
| Source reviews in All Beauty | 701,528 |
| Unique valid reviews in sample | 4,991 |
| Products with matching metadata | 4,055 |
| Average customer rating | 3.98 / 5 |
| Reviews rated 1–2 stars | 20.6% |
| Model accuracy | 90.1% |
| Negative-class F1 | 0.788 |
| ROC AUC | 0.956 |

These results come from a reproducible sample of the Amazon Reviews 2023 All Beauty dataset.

## Features

### 01 · Overview

Explore customer sentiment, verified purchase share, rating distribution, and historical average ratings. Select a product to update the dashboard and associated review analysis. Change the historical window to inspect short- and long-term patterns.

### 02 · Customer journey

Investigate customer experience stages from discovery and delivery to first use, ongoing use, and resolution. Interactive cards disclose complaint frequencies and supporting review excerpts.

![Customer journey and review evidence](docs/screenshots/customer-journey.jpg)

### 03 · Product intelligence

Search products by name, store, or ASIN. Filter by minimum review count, inspect descriptive low-rating risk using the Wilson lower confidence bound, and compare up to four products. Open a selected product directly in the overview.

![Product risk explorer and comparison](docs/screenshots/product-intelligence.jpg)

### 04 · Opportunity finder

Prioritize recurring low-rated review signals and identify areas to investigate, including product quality, delivery, value, usability, and performance. Supporting customer reviews make every signal inspectable.

![Product opportunities with source evidence](docs/screenshots/opportunities.jpg)

### 05 · AI analyst

Ask questions in natural language and retrieve relevant customer feedback using intent-aware sparse search. Complaint-oriented questions focus on low-rated reviews. Each result includes source review IDs, an evidence summary, and a rating distribution chart.

With an OpenAI API key configured, retrieved evidence is supplied to an LLM for grounded synthesis. The included screenshot shows the local retrieval mode.

![AI analyst with matching evidence and rating chart](docs/screenshots/ai-analyst.jpg)

### 06 · Model studio

Explore held-out performance for a TF-IDF logistic regression classifier through a confusion matrix, precision–recall curve, ROC AUC, average precision, and vocabulary weights. Submit your own review text to inspect its estimated low-rating probability and influential terms.

![Model studio with evaluation and prediction](docs/screenshots/model-studio.jpg)

## Architecture

```mermaid
flowchart TD
    A["Amazon Reviews 2023"] --> B["Seeded reservoir sampling"]
    M["Official product metadata"] --> C[("SQLite")]
    B --> N["Normalization and deduplication"]
    N --> C
    C --> D["Rating, journey and opportunity analytics"]
    C --> E["TF-IDF + logistic regression"]
    C --> F["Intent-aware TF-IDF retrieval"]
    F --> G["Local evidence summary"]
    F --> H["Optional LLM synthesis"]
    D --> I["FastAPI REST API"]
    E --> I
    G --> I
    H --> I
    I --> J["Interactive Signal dashboard"]
```

| Layer | Stack and techniques |
| :--- | :--- |
| Data engineering | Python, JSONL/GZIP, reservoir sampling, validation, deduplication |
| Storage | SQLite and indexed product identifiers |
| Analytics | Rating aggregation, temporal trends, keyword-based experience signals, Wilson lower bounds |
| Machine learning | scikit-learn, TF-IDF unigrams/bigrams, class-balanced logistic regression |
| Retrieval and RAG | Sparse cosine similarity, complaint-intent filtering, evidence summaries, optional OpenAI synthesis |
| Backend | FastAPI, Pydantic, HTTPX |
| Frontend | Modular JavaScript, HTML, responsive CSS, interactive charts |
| Delivery | Docker, GitHub Actions, pytest |

## Model evaluation

The classifier uses the review title and body to estimate whether its rating is at most two stars. A stratified 75/25 train/test split with random seed 42 was used. The numerical rating is excluded from model features.

### Holdout results

| Measure | Value |
| :--- | ---: |
| Training examples | 3,743 |
| Test examples | 1,248 |
| Accuracy | 90.1% |
| Negative precision | 70.2% |
| Negative recall | 89.9% |
| Negative F1 | 78.8% |
| ROC AUC | 0.9555 |
| Average precision | 0.8397 |

### Confusion matrix

| Actual / predicted | 3–5 stars | 1–2 stars |
| :--- | ---: | ---: |
| 3–5 stars | 893 | 98 |
| 1–2 stars | 26 | 231 |

The initial sample contains 5,000 records selected by seeded reservoir sampling. Cleaning and deduplication yielded 4,991 valid reviews. Product metadata is joined using the parent ASIN identifier.

## Quick start

### Requirements

- Python 3.9 or later
- An internet connection for the original data download
- Optional OpenAI API key for generative answers

### Local installation

```bash
git clone https://github.com/emrtunali/amazon-customer-intelligence.git
cd amazon-customer-intelligence
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

On Windows, activate the virtual environment with `.venv\Scripts\activate`.

### Import the data

```bash
python -m app.ingest --category All_Beauty --limit 5000
python -m app.metadata --category All_Beauty
```

Both commands can also use official local compressed files.

```bash
python -m app.ingest --file All_Beauty.jsonl.gz --limit 5000
python -m app.metadata --file meta_All_Beauty.jsonl.gz
```

The raw datasets and local database are excluded from the repository.

### Run Signal

```bash
uvicorn app.main:app --reload
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Interactive API documentation is available at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

### Optional LLM integration

Set the environment variable in your local shell before running the application.

```bash
export OPENAI_API_KEY="your-api-key"
export OPENAI_MODEL="gpt-4.1-mini"
uvicorn app.main:app --reload
```

When an API key is configured, only the retrieved evidence excerpts and submitted question are sent to the LLM provider to generate cited answers. Without credentials, the AI Analyst provides local statistical summaries and matching review evidence.

### Docker

Import the data first using the commands above. Then build and run the container with the existing local data directory mounted.

```bash
docker build -t signal .
docker run --rm -p 8000:8000 -v "$PWD/data:/app/data" signal
```

For optional LLM integration, pass `-e OPENAI_API_KEY -e OPENAI_MODEL` to `docker run` after configuring the variables in your shell.

## API endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| GET | `/api/dashboard` | Scoped overview, experience stages and opportunities |
| GET | `/api/products` | Risk-ranked product catalog |
| GET | `/api/compare` | Compare selected product identifiers |
| GET | `/api/model` | Model metrics, confusion matrix, PR curve and vocabulary |
| POST | `/api/predict` | Estimate low-rating probability from text |
| POST | `/api/ask` | Search review evidence and optionally synthesize an answer |

## Repository structure

```text
amazon-customer-intelligence/
├── app/
│   ├── ingest.py           # Review ingestion and sampling
│   ├── metadata.py         # Official product metadata import
│   ├── repository.py       # SQLite persistence
│   ├── analytics.py        # Rating and complaint aggregates
│   ├── intelligence.py    # Journey, risk and opportunity signals
│   ├── model.py           # Training, diagnostics and explanations
│   ├── model_service.py   # Model caching
│   ├── retrieval.py       # Evidence retrieval and optional LLM
│   └── main.py            # API routes
├── static/
│   ├── css/               # Design system and screen styles
│   ├── js/                # View-specific logic and chart rendering
│   └── index.html         # Application shell
├── data/                  # Local database (gitignored)
├── docs/screenshots/      # Screenshots from the running application
├── tests/                 # Automated regression tests
├── .github/workflows/ci.yml
├── Dockerfile
└── requirements.txt
```

## Testing

```bash
python -m pytest -q
```

The automated suite covers normalization, analytics, risk scoring, review retrieval, model evaluation, and feature explanations. The six user-facing workspaces were also exercised manually in a browser with the imported research dataset.

## Methodological limitations

- The dataset is a sample of All Beauty reviews, so observed proportions should not be generalized to Amazon as a whole.
- The model uses already-written review text to classify low ratings. It is a retrospective classifier. Review text can explicitly mention star ratings, and the random holdout may overestimate performance on future reviews or unseen products.
- Product risk uses a Wilson confidence bound and reflects review-sample uncertainty. It is a descriptive signal.
- Journey and opportunity categories are inferred using keyword rules. A review may match multiple stages or themes.
- Retrieval is based on sparse lexical similarity. Its evidence set is a ranked subset of matching reviews.
- Predicted model probabilities are uncalibrated estimates. The external LLM integration requires credentials.

## License

Signal's original source code and documentation are released under the [MIT License](LICENSE). Third-party datasets, review content, product information, and dependencies retain their respective terms.

## Data source and citation

Amazon Reviews 2023, McAuley Lab, University of California San Diego.

- [Dataset website](https://amazon-reviews-2023.github.io/)
- [Dataset card](https://huggingface.co/datasets/McAuley-Lab/Amazon-Reviews-2023)
- [Research paper](https://arxiv.org/abs/2403.03952)

Hou et al. (2024), *Bridging Language and Items for Retrieval and Recommendation*.

Signal is an independent research and engineering portfolio project. The Amazon dataset and product information originate from the cited research source.

---

<div align="center">

**Signal** · Designed and built for customer feedback intelligence.

</div>
