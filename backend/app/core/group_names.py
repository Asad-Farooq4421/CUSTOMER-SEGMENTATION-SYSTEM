"""
Names each group by comparing its averages with the average of all grouped customers.

For recency, frequency and spend a group is "high" (at least 25% above average),
"low" (at least 20% below, the same gap as a ratio) or "average" (in between).
The name is built from the measures that are high or low.
"""
import pandas as pd

HIGH = 1.25
LOW = 0.8

MEASURES = {"Recency": "avg_recency", "Frequency": "avg_frequency", "Monetary": "avg_spend"}

# How to tell apart groups with the same name: (highest, lowest, what is ranked)
MEASURE_WORDS = {
    "Recency": ("older orders", "newest orders", "days since last order"),
    "Frequency": ("most orders", "fewest orders", "number of orders"),
    "Monetary": ("highest spend", "lowest spend", "spend"),
}


def level(value: float, average: float) -> str:
    ratio = value / average
    if ratio >= HIGH:
        return "high"
    if ratio <= LOW:
        return "low"
    return "average"


def name_group(recency: str, frequency: str, spend: str) -> str:
    """Recency counts days since the last order, so "low" recency means a recent buyer."""
    levels = (recency, frequency, spend)
    if levels == ("low", "high", "high"):
        return "Best customers"
    if levels == ("average", "average", "average"):
        return "Average customers"

    words = [
        {"low": "recent", "high": "lapsed"}.get(recency),
        {"low": "occasional", "high": "frequent"}.get(frequency),
        {"low": "small spenders", "high": "big spenders"}.get(spend, "customers"),
    ]
    return " ".join(w for w in words if w).capitalize()


def suggest_action(recency: str, frequency: str, spend: str) -> str:
    valuable = "high" in (frequency, spend)
    if recency == "high":
        if valuable:
            return "Contact them personally to win them back."
        if spend == "low":
            return "Send a low-cost reminder. Do not spend much here."
        return "Remind them with products they bought before."
    if frequency == "high" and spend == "high":
        return "Reward them with early access or a loyalty perk."
    if spend == "high":
        return "Follow up soon to encourage the next order."
    if frequency == "high":
        return "Suggest related products to raise order size."
    if recency == "low":
        return "Send an offer for the next order while they remember you."
    return "Keep in touch with regular offers."


def explain(recency: str, frequency: str, spend: str) -> str:
    return "Against the average: {}, {}, {}.".format(
        {"low": "bought more recently", "high": "bought longer ago",
         "average": "bought about as recently"}[recency],
        {"low": "fewer orders", "high": "more orders",
         "average": "about as many orders"}[frequency],
        {"low": "lower spend", "high": "higher spend",
         "average": "similar spend"}[spend],
    )


def describe_groups(rfm: pd.DataFrame) -> list[dict]:
    """Returns one entry per group: averages, a name, why it got it, and an action."""
    overall = rfm[list(MEASURES)].mean()
    clusters = sorted(rfm["Cluster"].unique())
    real_groups = [c for c in clusters if c != -1]
    noise = [c for c in clusters if c == -1]
    groups = []

    for cluster in real_groups + noise:
        members = rfm[rfm["Cluster"] == cluster]
        average = members[list(MEASURES)].mean()

        if cluster == -1:
            name = "Not in any group"
            reason = "Too far from other customers to join a group."
            action = "Look at these one by one. They do not share a pattern."
        elif len(real_groups) == 1:
            name = "One main group"
            reason = "The method found only one group, so there is nothing to compare."
            action = "Change the settings to split customers into more groups."
        else:
            levels = [level(average[m], overall[m]) for m in MEASURES]
            name = name_group(*levels)
            reason = explain(*levels)
            action = suggest_action(*levels)

        groups.append({
            "cluster": int(cluster),
            "name": name,
            "reason": reason,
            "action": action,
            "customers": len(members),
            "share": len(members) / len(rfm),
            "avg_recency": float(average["Recency"]),
            "avg_frequency": float(average["Frequency"]),
            "avg_spend": float(average["Monetary"]),
            "total_spend": float(members["Monetary"].sum()),
        })

    tell_apart(groups)
    return groups


def tell_apart(groups: list[dict]) -> None:
    """When groups share a name, adds the measure on which they differ the most."""
    by_name = {}
    for group in groups:
        by_name.setdefault(group["name"], []).append(group)

    for same in by_name.values():
        if len(same) < 2:
            continue

        def spread(measure):
            values = [g[MEASURES[measure]] for g in same]
            return max(values) / min(values)

        measure = max(MEASURES, key=spread)
        highest, lowest, ranked_by = MEASURE_WORDS[measure]
        same.sort(key=lambda g: g[MEASURES[measure]], reverse=True)

        if len(same) == 2:
            details = [highest, lowest]
        elif len(same) == 3:
            details = [highest, "in between", lowest]
        else:
            details = [f"{i} of {len(same)} by {ranked_by}" for i in range(1, len(same) + 1)]
        for group, detail in zip(same, details):
            group["name"] += f" ({detail})"
