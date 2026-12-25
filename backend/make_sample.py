"""Measures the customers in data/raw_transactions.csv and saves them for the website's sample.

Run from the backend folder:  python make_sample.py
"""

import json
from pathlib import Path

import pandas as pd

from app.core.rfm_pipeline import RFMPipeline

HERE = Path(__file__).parent
pipeline = RFMPipeline()
sales = pipeline.clean_data(pd.read_csv(HERE / "data" / "raw_transactions.csv"))
customers = pipeline.compute_rfm(sales)

sample = {
    "name": "Sample: one year of sales from an online shop",
    "summary": {
        "total_customers": len(customers),
        "total_revenue": round(float(customers["Monetary"].sum()), 2),
        "first_sale": sales["TransactionDate"].min().date().isoformat(),
        "last_sale": sales["TransactionDate"].max().date().isoformat(),
        "revenue_method": pipeline.revenue_method.replace(" x ", " × "),
        "frequency_method": pipeline.frequency_method,
    },
    # One short row per customer: ID, days since last order, orders, spend
    "customers": [
        [c.CustomerID, int(c.Recency), int(c.Frequency), round(float(c.Monetary), 2)] for c in customers.itertuples()
    ],
}
target = HERE.parent / "frontend" / "public" / "sample.json"
target.write_text(json.dumps(sample, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
print(f"Saved {len(customers)} customers to {target}")
