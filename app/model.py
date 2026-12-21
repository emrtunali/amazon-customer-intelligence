import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (average_precision_score, classification_report,
                             confusion_matrix, precision_recall_curve, roc_auc_score)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline


def prepare(rows):
    texts = [row["title"] + " " + row["body"] for row in rows]
    labels = [int(row["rating"] <= 2) for row in rows]
    return texts, labels


def train(rows):
    texts, labels = prepare(rows)
    if len(rows) < 30 or min(labels.count(0), labels.count(1)) < 5:
        return None, {"status": "insufficient data"}
    x_train, x_test, y_train, y_test = train_test_split(
        texts, labels, test_size=0.25, stratify=labels, random_state=42)
    model = make_pipeline(TfidfVectorizer(ngram_range=(1, 2), max_features=20000),
                          LogisticRegression(class_weight="balanced", max_iter=1000))
    model.fit(x_train, y_train)
    predictions = model.predict(x_test)
    probabilities = model.predict_proba(x_test)[:, 1]
    precision, recall, _ = precision_recall_curve(y_test, probabilities)
    step = max(1, len(precision) // 100)
    curve = [{"recall": float(r), "precision": float(p)}
             for r, p in zip(recall[::step], precision[::step])]
    curve.append({"recall": float(recall[-1]), "precision": float(precision[-1])})
    features = model[0].get_feature_names_out()
    weights = model[1].coef_[0]
    ordered = np.argsort(weights)
    terms = [{"word": str(features[i]), "weight": round(float(weights[i]), 3)}
             for i in [*ordered[-10:][::-1], *ordered[:10]]]
    return model, {
        "status": "ready", "test_size": len(y_test), "train_size": len(y_train),
        "metrics": classification_report(y_test, predictions, output_dict=True, zero_division=0),
        "confusion": confusion_matrix(y_test, predictions, labels=[0, 1]).tolist(),
        "roc_auc": round(float(roc_auc_score(y_test, probabilities)), 4),
        "average_precision": round(float(average_precision_score(y_test, probabilities)), 4),
        "curve": curve, "features": terms,
    }


def explain(model, text):
    vector = model[0].transform([text])
    names = model[0].get_feature_names_out()
    contributions = vector.data * model[1].coef_[0][vector.indices]
    indices = np.argsort(np.abs(contributions))[::-1][:8]
    return {
        "probability": round(float(model.predict_proba([text])[0, 1]), 4),
        "terms": [{"word": str(names[vector.indices[i]]),
                   "weight": round(float(contributions[i]), 3)} for i in indices],
    }
