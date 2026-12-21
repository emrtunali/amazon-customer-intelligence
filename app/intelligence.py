"""Portfolio analytics and evidence-backed customer experience signals."""
from collections import defaultdict
import math
import re

from app.analytics import TOPICS, summarize

ACTIONS = {
    "Quality": "Audit materials, defects and quality control.",
    "Delivery": "Inspect fulfillment, protective packaging and delivery handoffs.",
    "Value": "Review pricing, value communication and refund policies.",
    "Usability": "Improve onboarding, directions and product education.",
    "Performance": "Validate product claims against customer-reported outcomes.",
}

JOURNEY = {
    "Discovery & value": ("price|expensive|money|worth|expect", "Set accurate expectations."),
    "Delivery": ("shipping|delivery|arrived|packag", "Protect products in transit."),
    "First use": ("instructions|open|apply|first time|difficult", "Make the first experience easier."),
    "Ongoing use": ("work|result|effect|last|quality|broken", "Investigate reliability over time."),
    "Resolution": ("refund|return|replace|support|customer service", "Reduce friction when issues arise."),
}


def wilson_lower(successes, count, z=1.96):
    """Conservative lower bound for a binomial complaint proportion."""
    if not count:
        return 0.0
    p = successes / count
    return (p + z*z/(2*count) - z*math.sqrt((p*(1-p)+z*z/(4*count))/count)) / (1+z*z/count)


def portfolio(rows, minimum=3):
    grouped = defaultdict(list)
    for row in rows:
        grouped[row["product"]].append(row)
    products = []
    for product, group in grouped.items():
        if len(group) < minimum:
            continue
        stats = summarize(group)
        negatives = sum(row["rating"] <= 2 for row in group)
        products.append({
            "id": product, "count": len(group), "average": stats["average"],
            "negative_rate": stats["negative_rate"],
            "risk": round(100 * wilson_lower(negatives, len(group)), 1),
            "leading_issue": next((t["name"] for t in stats["topics"] if t["count"]), None),
        })
    return sorted(products, key=lambda item: (item["risk"], item["count"]), reverse=True)


def evidence_signals(rows, definitions):
    results = []
    negative = [r for r in rows if r["rating"] <= 2]
    for name, (pattern, action) in definitions.items():
        matched = [r for r in negative if re.search(pattern, r["body"], re.I)]
        results.append({
            "name": name, "count": len(matched),
            "share": round(len(matched)/len(negative)*100, 1) if negative else 0,
            "action": action,
            "sources": [{key: r[key] for key in ("id", "title", "body", "rating", "product")}
                        for r in matched[:3]],
        })
    return results


def opportunities(rows):
    definitions = {name: (pattern, ACTIONS[name]) for name, pattern in TOPICS.items()}
    return sorted(evidence_signals(rows, definitions), key=lambda row: row["count"], reverse=True)


def journey(rows):
    return evidence_signals(rows, JOURNEY)


def comparison(rows, products):
    selected = set(products)
    return [item for item in portfolio(rows, minimum=1) if item["id"] in selected]
