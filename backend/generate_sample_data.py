from datetime import datetime, timedelta
from pathlib import Path
import numpy as np
import pandas as pd

# Set seeds for reproducibility
np.random.seed(42)


def generate_transactions(num_records: int = 100000, num_customers: int = 5000):
    """Generates synthetic e-commerce transaction dataset for RFM analysis."""
    print(
        f"Generating {num_records} transaction logs across {num_customers} customers..."
    )

    customer_ids = [f"CUST_{i:05d}" for i in range(1, num_customers + 1)]
    categories = [
        "Electronics",
        "Apparel",
        "Home & Kitchen",
        "Books",
        "Beauty",
    ]

    # Generate dates across the last 365 days
    end_date = datetime.now()
    start_date = end_date - timedelta(days=365)

    data = {
        "invoice_id": [
            f"INV_{np.random.randint(100000, 999999)}"
            for _ in range(num_records)
        ],
        "customer_id": np.random.choice(customer_ids, size=num_records),
        "transaction_date": [
            start_date
            + timedelta(seconds=np.random.randint(0, int(365 * 86400)))
            for _ in range(num_records)
        ],
        "category": np.random.choice(
            categories, size=num_records, p=[0.2, 0.3, 0.25, 0.15, 0.1]
        ),
        "quantity": np.random.randint(1, 10, size=num_records),
        "unit_price": np.round(np.random.uniform(5.0, 350.0, size=num_records), 2),
    }

    df = pd.DataFrame(data)
    df["total_amount"] = np.round(df["quantity"] * df["unit_price"], 2)

    # Save to data directory
    output_dir = Path(__file__).parent / "data"
    output_dir.mkdir(exist_ok=True)
    file_path = output_dir / "sample_transactions.csv"
    df.to_csv(file_path, index=False)

    print(f"Generated dataset saved successfully to: {file_path}")
    return df


if __name__ == "__main__":
    generate_transactions()