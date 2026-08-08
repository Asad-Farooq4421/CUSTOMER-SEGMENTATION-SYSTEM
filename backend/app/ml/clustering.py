from typing import Any, Dict, List, Tuple
import numpy as np
import pandas as pd
from sklearn.cluster import DBSCAN, AgglomerativeClustering, KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import (
    calinski_harabasz_score,
    davies_bouldin_score,
    silhouette_score,
)


class ClusterEngine:

    def __init__(self, scaled_data: np.ndarray):
        self.scaled_data = scaled_data
        self.pca_2d = None
        self.pca_3d = None

    def fit_kmeans(
        self, n_clusters: int = 4, random_state: int = 42
    ) -> np.ndarray:
        """Fits K-Means clustering algorithm."""
        kmeans = KMeans(
            n_clusters=n_clusters, init="k-means++", n_init=10, random_state=random_state
        )
        labels = kmeans.fit_predict(self.scaled_data)
        return labels

    def fit_hierarchical(
        self, n_clusters: int = 4, linkage: str = "ward"
    ) -> np.ndarray:
        """Fits Agglomerative Hierarchical clustering algorithm."""
        model = AgglomerativeClustering(n_clusters=n_clusters, linkage=linkage)
        labels = model.fit_predict(self.scaled_data)
        return labels

    def fit_dbscan(
        self, eps: float = 0.5, min_samples: int = 5
    ) -> np.ndarray:
        """Fits Density-Based Spatial Clustering (DBSCAN)."""
        dbscan = DBSCAN(eps=eps, min_samples=min_samples)
        labels = dbscan.fit_predict(self.scaled_data)
        return labels

    def get_elbow_data(
        self, max_k: int = 10
    ) -> List[Dict[str, Any]]:
        """Calculates inertia and silhouette scores across k range for Elbow Method."""
        elbow_results = []
        for k in range(2, max_k + 1):
            km = KMeans(n_clusters=k, init="k-means++", n_init=10, random_state=42)
            labels = km.fit_predict(self.scaled_data)

            sil = silhouette_score(self.scaled_data, labels)
            elbow_results.append(
                {
                    "k": k,
                    "inertia": round(float(km.inertia_), 2),
                    "silhouette_score": round(float(sil), 4),
                }
            )
        return elbow_results

    def compute_pca_coordinates(self) -> Tuple[np.ndarray, np.ndarray]:
        """Reduces feature space to 2D and 3D projections for frontend Plotly graphics."""
        pca_2 = PCA(n_components=2, random_state=42)
        self.pca_2d = pca_2.fit_transform(self.scaled_data)

        pca_3 = PCA(n_components=3, random_state=42)
        self.pca_3d = pca_3.fit_transform(self.scaled_data)

        return self.pca_2d, self.pca_3d

    def evaluate_clusters(
        self, labels: np.ndarray
    ) -> Dict[str, float]:
        """Computes internal validation metrics for cluster quality assessment."""
        # Check if DBSCAN or clustering produced valid multiple clusters
        unique_labels = set(labels) - {-1}  # Exclude noise points in DBSCAN
        if len(unique_labels) < 2:
            return {
                "silhouette_score": 0.0,
                "davies_bouldin_index": 0.0,
                "calinski_harabasz_score": 0.0,
                "valid_clusters": False,
            }

        # Filter out noise points for score calculations if using DBSCAN
        mask = labels != -1
        data_clean = self.scaled_data[mask]
        labels_clean = labels[mask]

        sil = silhouette_score(data_clean, labels_clean)
        db_index = davies_bouldin_score(data_clean, labels_clean)
        ch_score = calinski_harabasz_score(data_clean, labels_clean)

        return {
            "silhouette_score": round(float(sil), 4),
            "davies_bouldin_index": round(float(db_index), 4),
            "calinski_harabasz_score": round(float(ch_score), 4),
            "valid_clusters": True,
        }