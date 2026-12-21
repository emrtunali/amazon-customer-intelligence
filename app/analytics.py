from collections import Counter, defaultdict
import re

TOPICS = {
    "Quality": r"broken|defect|quality|cheap|durable|crack",
    "Delivery": r"shipping|delivery|arrived|packag",
    "Value": r"price|expensive|money|worth|refund",
    "Usability": r"difficult|easy|instructions|use|apply",
    "Performance": r"work|effect|result|last|performance",
}


def summarize(rows):
    total = len(rows)
    negative = [row for row in rows if row["rating"] <= 2]
    months = defaultdict(list)
    for row in rows:
        months[row["date"][:7]].append(row["rating"])
    topics = Counter()
    for row in negative:
        for name, pattern in TOPICS.items():
            topics[name] += bool(re.search(pattern, row["body"], re.I))
    return {
        "total": total,
        "average": round(sum(r["rating"] for r in rows) / total, 2) if total else None,
        "negative_rate": round(len(negative) / total * 100, 1) if total else None,
        "verified_rate": round(sum(r["verified"] for r in rows) / total * 100, 1) if total else None,
        "distribution": [sum(r["rating"] == star for r in rows) for star in range(1, 6)],
        "trend": [{"month": month, "rating": round(sum(v)/len(v), 2), "count": len(v)}
                  for month, v in sorted(months.items())],
        "topics": [{"name": name, "count": count} for name, count in topics.most_common()],
    }
