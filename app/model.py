from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline


def train(rows):
    texts = [row["title"] + " " + row["body"] for row in rows]
    labels = [int(row["rating"] <= 2) for row in rows]
    if len(rows) < 30 or min(labels.count(0), labels.count(1)) < 5:
        return None, {"status": "insufficient data"}
    x_train, x_test, y_train, y_test = train_test_split(
        texts, labels, test_size=0.25, stratify=labels, random_state=42)
    model = make_pipeline(TfidfVectorizer(ngram_range=(1, 2), max_features=20000),
                          LogisticRegression(class_weight="balanced", max_iter=1000))
    model.fit(x_train, y_train)
    report = classification_report(y_test, model.predict(x_test), output_dict=True, zero_division=0)
    return model, {"status": "ready", "test_size": len(y_test), "metrics": report}
