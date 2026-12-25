"""Run from the backend folder:  python -m pytest"""

import json
from pathlib import Path

import pandas as pd
import pytest

from app.core.group_names import describe_groups
from app.core.rfm_pipeline import RFMPipeline

SAMPLE = Path(__file__).parents[2] / "frontend" / "public" / "sample.json"


def sales(**extra):
    return pd.DataFrame({
        "CustomerID": ["A", "A", "B"],
        "TransactionDate": ["2024-01-01", "2024-01-01", "2024-01-05"],
        "TransactionAmount": [10, 5, 20],
        **extra,
    })


def test_spend_is_price_times_quantity():
    pipeline = RFMPipeline()
    customers = pipeline.compute_rfm(pipeline.clean_data(sales(Quantity=[2, 1, 3]))).set_index("CustomerID")
    assert customers.loc["A", "Monetary"] == 25
    assert customers.loc["B", "Monetary"] == 60
    assert customers.loc["A", "Recency"] == 5


def test_one_invoice_is_one_order():
    pipeline = RFMPipeline()
    customers = pipeline.compute_rfm(pipeline.clean_data(sales(Invoice=[1, 1, 2]))).set_index("CustomerID")
    assert customers.loc["A", "Frequency"] == 1


def test_returns_are_left_out():
    assert len(RFMPipeline().clean_data(sales(Quantity=[2, -2, 3]))) == 2


def test_missing_column_is_named():
    with pytest.raises(ValueError, match="CustomerID"):
        RFMPipeline().clean_data(sales().drop(columns="CustomerID"))


def test_website_sample_matches_the_data():
    raw = pd.read_csv(Path(__file__).parents[1] / "data" / "raw_transactions.csv")
    pipeline = RFMPipeline(raw)
    grouped, _ = pipeline.fit_predict(n_clusters=4)
    assert len(describe_groups(grouped)) == 4
    sample = json.loads(SAMPLE.read_text(encoding="utf-8"))
    everyone = pipeline.all_customers
    assert len(sample["customers"]) == len(everyone)
    assert sample["summary"]["total_revenue"] == pytest.approx(everyone["Monetary"].sum(), abs=0.01)
    assert sum(c[3] for c in sample["customers"]) == pytest.approx(everyone["Monetary"].sum(), abs=1)
