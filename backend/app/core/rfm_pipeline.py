import pandas as pd
import numpy as np
from datetime import datetime
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans, AgglomerativeClustering, DBSCAN


class RFMPipeline:
    def __init__(self, df: pd.DataFrame = None):
        self.df = df
        self.rfm_df = None
        self.scaler = StandardScaler()
        self.model = None

    def clean_data(self, df: pd.DataFrame = None) -> pd.DataFrame:
        """
        Cleans raw transaction data:
        - Maps common column aliases
        - Standardizes datatypes
        - Drops nulls and invalid records
        """
        target_df = df if df is not None else self.df
        if target_df is None:
            raise ValueError("No DataFrame provided for cleaning.")

        data = target_df.copy()

        # Map potential column name variations
        col_mapping = {
            'Customer ID': 'CustomerID',
            'Customer_ID': 'CustomerID',
            'InvoiceDate': 'TransactionDate',
            'Invoice_Date': 'TransactionDate',
            'Price': 'TransactionAmount',
            'UnitPrice': 'TransactionAmount',
            'TotalAmount': 'TransactionAmount'
        }
        data = data.rename(columns=col_mapping)

        # Drop missing CustomerIDs
        data = data.dropna(subset=['CustomerID'])
        data['CustomerID'] = data['CustomerID'].astype(str)

        # Parse dates strictly
        data['TransactionDate'] = pd.to_datetime(data['TransactionDate'], errors='coerce')
        data = data.dropna(subset=['TransactionDate'])

        # Ensure numeric transaction values
        data['TransactionAmount'] = pd.to_numeric(data['TransactionAmount'], errors='coerce').fillna(0)
        
        if 'Quantity' in data.columns:
            data['Quantity'] = pd.to_numeric(data['Quantity'], errors='coerce').fillna(1)
            data = data[(data['Quantity'] > 0) & (data['TransactionAmount'] > 0)]

        self.df = data
        return self.df

    def compute_rfm(self, df: pd.DataFrame = None) -> pd.DataFrame:
        """
        Calculates Recency, Frequency, and Monetary metrics for each customer.
        """
        data = df if df is not None else self.df
        if data is None or data.empty:
            raise ValueError("No cleaned data available to calculate RFM metrics.")

        data = data.copy()

        # Explicitly ensure datetime type before performing Timedelta arithmetic
        data['TransactionDate'] = pd.to_datetime(data['TransactionDate'], errors='coerce')
        data = data.dropna(subset=['TransactionDate'])

        # Reference date set to 1 day past maximum transaction date
        max_date = data['TransactionDate'].max()
        reference_date = max_date + pd.Timedelta(days=1)

        # Compute RFM per customer
        rfm = data.groupby('CustomerID').agg({
            'TransactionDate': lambda x: (reference_date - x.max()).days,  # Recency
            'CustomerID': 'count',                                         # Frequency
            'TransactionAmount': 'sum'                                     # Monetary
        }).rename(columns={
            'TransactionDate': 'Recency',
            'CustomerID': 'Frequency',
            'TransactionAmount': 'Monetary'
        }).reset_index()

        self.rfm_df = rfm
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

        # Predict and convert NumPy integers to standard Python ints for FastAPI JSON safety
        rfm['Cluster'] = model.fit_predict(rfm_scaled)
        rfm['Cluster'] = rfm['Cluster'].astype(int)
        
        self.model = model

        return rfm, self.model