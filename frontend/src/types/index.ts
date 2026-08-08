export interface RFMMetrics {
  avg_recency_days: number;
  avg_frequency_purchases: number;
  avg_monetary_spend: number;
}

export interface ProfileData {
  cluster_id: number;
  persona_name: string;
  customer_count: number;
  percentage_of_total: number;
  metrics: RFMMetrics;
  churn_risk: string;
  recommended_strategy: string;
}

export interface RecordItem {
  customer_id: string;
  recency: number;
  frequency: number;
  monetary: number;
  cluster: number;
  pca_x: number;
  pca_y: number;
  pca_z: number;
}

export interface ClusterMetrics {
  silhouette_score?: number;
  davies_bouldin_index?: number;
  calinski_harabasz_score?: number;
  valid_clusters?: boolean;
}

export interface ElbowPoint {
  k: number;
  inertia: number;
  silhouette_score: number;
}