import re

import numpy as np
import pandas as pd
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans, AgglomerativeClustering, DBSCAN


class RFMPipeline:
    def __init__(self, df: pd.DataFrame = None):
        self.df = df
        self.rfm_df = None
        self.all_customers = None    # every customer, before unusual ones are left out
        self.revenue_method = None   # which columns made up the revenue
        self.frequency_method = None # what one "order" is: an invoice or a row
        self.quality_score = None
        self.scaler = StandardScaler()
        self.model = None

    def clean_data(self, df: pd.DataFrame = None) -> pd.DataFrame:
        """
        Cleans raw transaction data:
        - Maps common column names to CustomerID, TransactionDate, Invoice, Quantity
        - Works out LineTotal, the money each row is worth
        - Drops rows without a customer or date, and returns or free items
        """
        target_df = df if df is not None else self.df
        if target_df is None:
            raise ValueError("No data was provided.")

        # "Customer ID", "customer_id" and "CustomerID" should all match.
        by_plain_name = {
            re.sub(r'[^a-z]', '', str(col).lower()): col for col in target_df.columns
        }

        def find(*names):
            return next((by_plain_name[n] for n in names if n in by_plain_name), None)

        customer = find('customerid')
        date = find('transactiondate', 'invoicedate')
        line_total = find('totalamount')
        unit_price = find('transactionamount', 'unitprice', 'price')
        quantity = find('quantity')
        invoice = find('invoice', 'invoiceno', 'invoiceid')

        missing = []
        if customer is None:
            missing.append('CustomerID')
        if date is None:
            missing.append('TransactionDate')
        if line_total is None and unit_price is None:
            missing.append('TransactionAmount')
        if missing:
            raise ValueError(
                f"The file has no column for: {', '.join(missing)}. "
                "Add or rename the column and try again."
            )

        data = pd.DataFrame({
            'CustomerID': target_df[customer],
            'TransactionDate': pd.to_datetime(target_df[date], errors='coerce'),
        })
        if invoice is not None:
            data['Invoice'] = target_df[invoice]

        # A total column is already the row's value. Any other amount column is
        # the price of one item, so it is multiplied by the quantity if there is one.
        amount = line_total if line_total is not None else unit_price
        data['LineTotal'] = pd.to_numeric(target_df[amount], errors='coerce')
        self.revenue_method = str(amount)
        if quantity is not None:
            data['Quantity'] = pd.to_numeric(target_df[quantity], errors='coerce').fillna(1)
            if line_total is None:
                data['LineTotal'] *= data['Quantity']
                self.revenue_method = f'{amount} x {quantity}'
            data = data[data['Quantity'] > 0]

        data = data.dropna(subset=['CustomerID', 'TransactionDate'])
        data = data[data['LineTotal'] > 0]
        if data.empty:
            raise ValueError(
                "No usable sales rows were found. Each row needs a customer, "
                "a date and an amount above zero."
            )

        # pandas reads IDs as decimals (17850.0) when some are blank.
        data['CustomerID'] = (
            data['CustomerID'].astype(str).str.replace(r'\.0$', '', regex=True)
        )

        self.df = data
        return self.df

    def compute_rfm(self, df: pd.DataFrame = None) -> pd.DataFrame:
        """
        Calculates Recency, Frequency, and Monetary metrics for each customer.
        """
        data = df if df is not None else self.df
        if data is None or data.empty:
            raise ValueError("No cleaned data available to calculate RFM metrics.")

        # Days are counted back from one day after the last sale in the file
        reference_date = data['TransactionDate'].max() + pd.Timedelta(days=1)

        # One invoice has many rows, so count different invoices, not rows.
        # Without an invoice column each row is taken as one order.
        if 'Invoice' in data.columns:
            frequency = ('Invoice', 'nunique')
            self.frequency_method = 'invoices'
        else:
            frequency = ('LineTotal', 'size')
            self.frequency_method = 'rows'

        rfm = data.groupby('CustomerID').agg(
            LastPurchase=('TransactionDate', 'max'),
            Frequency=frequency,
            Monetary=('LineTotal', 'sum'),
        ).reset_index()
        rfm['Recency'] = (reference_date - rfm['LastPurchase']).dt.days

        self.all_customers = rfm[['CustomerID', 'Recency', 'Frequency', 'Monetary']]
        self.rfm_df = self.all_customers.copy()
        return self.rfm_df

    def calculate_rfm(self, df: pd.DataFrame = None) -> pd.DataFrame:
        return self.compute_rfm(df)

    def remove_outliers_iqr(self, df: pd.DataFrame = None, factor: float = 1.5) -> pd.DataFrame:
        """
        Removes statistical outliers using the Interquartile Range (IQR) method safely.
        """
        target_df = df if df is not None else self.rfm_df
        if target_df is None or target_df.empty:
            return target_df

        data = target_df.copy()
        numeric_cols = ['Recency', 'Frequency', 'Monetary']
        cols_to_use = [col for col in numeric_cols if col in data.columns]

        mask = pd.Series(True, index=data.index)
        for col in cols_to_use:
            q1 = data[col].quantile(0.25)
            q3 = data[col].quantile(0.75)
            iqr = q3 - q1
            lower_bound = q1 - factor * iqr
            upper_bound = q3 + factor * iqr
            mask = mask & (data[col] >= lower_bound) & (data[col] <= upper_bound)

        filtered_df = data[mask]
        
        # Fallback: If outlier filter strips too much data, keep original to avoid crash
        if len(filtered_df) < 4:
            self.rfm_df = data
        else:
            self.rfm_df = filtered_df

        return self.rfm_df

    def scale_features(self, df: pd.DataFrame = None):
        """
        Log-transforms and scales RFM features using StandardScaler.
        Returns tuple of (scaled_array, scaler_instance).
        """
        target_df = df if df is not None else self.rfm_df
        if target_df is None or target_df.empty:
            raise ValueError("No data available to scale features.")

        features = ['Recency', 'Frequency', 'Monetary']
        cols_to_use = [c for c in features if c in target_df.columns]

        rfm_log = np.log1p(target_df[cols_to_use])
        scaled_features = self.scaler.fit_transform(rfm_log)
        return scaled_features, self.scaler

    def scale_data(self, df: pd.DataFrame = None):
        return self.scale_features(df)

    def fit_predict(
        self, 
        n_clusters: int = 4, 
        algorithm: str = 'kmeans', 
        eps: float = 0.5, 
        min_samples: int = 5, 
        df: pd.DataFrame = None
    ):
        """
        Executes complete end-to-end pipeline. Supports K-Means, Agglomerative, and DBSCAN.
        """
        cleaned_df = self.clean_data(df)
        rfm = self.compute_rfm(cleaned_df)
        rfm = self.remove_outliers_iqr(rfm)

        if rfm.empty:
            raise ValueError("RFM dataset is empty after processing.")
        if len(rfm) < 3:
            raise ValueError("The file needs sales from at least 3 customers to form groups.")

        rfm_scaled, _ = self.scale_features(rfm)

        n_samples = len(rfm_scaled)
        # Cap clusters dynamically so k never exceeds sample count
        safe_k = max(2, min(n_clusters, n_samples))

        algo_key = algorithm.lower().replace(" ", "").replace("-", "")
        
        if 'dbscan' in algo_key:
            model = DBSCAN(eps=eps, min_samples=min_samples)
        elif 'agglomerative' in algo_key or 'hierarchical' in algo_key:
            model = AgglomerativeClustering(n_clusters=safe_k)
        else:
            model = KMeans(n_clusters=safe_k, random_state=42, n_init=10)

        labels = model.fit_predict(rfm_scaled)
        self.quality_score = self.score_groups(rfm_scaled, labels)

        rfm = rfm.copy()
        rfm['Cluster'] = labels
        rfm['Cluster'] = self.number_by_spend(rfm)
        self.rfm_df = rfm
        self.model = model

        return rfm, self.model

    @staticmethod
    def number_by_spend(rfm: pd.DataFrame) -> pd.Series:
        """Renumbers groups so 0 has the highest average spend. DBSCAN's -1 stays -1."""
        spend = rfm[rfm['Cluster'] != -1].groupby('Cluster')['Monetary'].mean()
        order = spend.sort_values(ascending=False).index
        new_number = {old: new for new, old in enumerate(order)}
        new_number[-1] = -1
        return rfm['Cluster'].map(new_number).astype(int)

    @staticmethod
    def score_groups(scaled, labels):
        """
        Silhouette score (-1 to 1), leaving out DBSCAN's ungrouped customers.
        None when there are fewer than two groups to compare.
        """
        in_group = labels != -1
        groups = len(set(labels[in_group]))
        if groups < 2 or groups >= in_group.sum():
            return None
        return float(silhouette_score(scaled[in_group], labels[in_group]))
