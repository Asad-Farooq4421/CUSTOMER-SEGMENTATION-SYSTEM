from typing import Any, Dict, List
import numpy as np
import pandas as pd


class CustomerProfiler:

    def __init__(self, rfm_clustered_df: pd.DataFrame):
        """Expects a DataFrame containing 'recency', 'frequency', 'monetary', and 'cluster' columns."""
        self.df = rfm_clustered_df.copy()

    def generate_segment_summaries(self) -> List[Dict[str, Any]]:
        """Calculates aggregate metrics per cluster and assigns business persona names."""
        # Calculate overall dataset medians for benchmarking
        overall_r = self.df["recency"].median()
        overall_f = self.df["frequency"].median()
        overall_m = self.df["monetary"].median()

        grouped = self.df.groupby("cluster")
        profiles = []

        total_customers = len(self.df)

        for cluster_id, group in grouped:
            count = len(group)
            pct = round((count / total_customers) * 100, 2)

            mean_r = round(float(group["recency"].mean()), 1)
            mean_f = round(float(group["frequency"].mean()), 1)
            mean_m = round(float(group["monetary"].mean()), 2)

            # Assign business label based on relative RFM values
            persona, churn_risk, strategy = self._assign_persona(
                mean_r, mean_f, mean_m, overall_r, overall_f, overall_m
            )

            profiles.append(
                {
                    "cluster_id": int(cluster_id),
                    "persona_name": persona,
                    "customer_count": count,
                    "percentage_of_total": pct,
                    "metrics": {
                        "avg_recency_days": mean_r,
                        "avg_frequency_purchases": mean_f,
                        "avg_monetary_spend": mean_m,
                    },
                    "churn_risk": churn_risk,
                    "recommended_strategy": strategy,
                }
            )

        return profiles

    def _assign_persona(
        self, r: float, f: float, m: float, med_r: float, med_f: float, med_m: float
    ) -> tuple[str, str, str]:
        """Rules-based heuristic mapping cluster stats to business actions."""
        # Low recency = recent purchase (GOOD). High recency = haven't bought in a while (BAD).
        is_recent = r <= med_r
        is_frequent = f >= med_f
        is_high_spender = m >= med_m

        if is_recent and is_frequent and is_high_spender:
            return (
                "Champions",
                "Low",
                "Offer VIP rewards, early product access, and brand ambassador incentives.",
            )
        elif is_recent and is_frequent:
            return (
                "Loyal Customers",
                "Low",
                "Cross-sell higher value products and offer loyalty program perks.",
            )
        elif is_recent and not is_frequent:
            return (
                "Recent Buyers / Promising",
                "Medium",
                "Provide onboarding discounts and targeted recommendations to encourage repeat buys.",
            )
        elif not is_recent and is_frequent and is_high_spender:
            return (
                "At-Risk High Value",
                "High",
                "Send personalized win-back offers, surveys, and priority customer support.",
            )
        else:
            return (
                "Hibernating / Lost",
                "Critical",
                "Run automated re-engagement email campaigns with aggressive discount coupons.",
            )