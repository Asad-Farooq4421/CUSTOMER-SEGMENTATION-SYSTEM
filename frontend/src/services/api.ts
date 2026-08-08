import axios from 'axios';

// Environment variable for production (Render URL) or fallback to local
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

export interface ClusterRequestParams {
  algorithm: 'kmeans' | 'hierarchical' | 'dbscan';
  n_clusters?: number;
  eps?: number;
  min_samples?: number;
}

export const clusterService = {
  // Upload CSV and calculate RFM metrics
  processRFM: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/api/v1/process-rfm', formData);
    return response.data;
  },

  // Run Clustering algorithm
  runClustering: async (file: File, params: ClusterRequestParams) => {
    const formData = new FormData();
    formData.append('file', file);
    
    // Pass clustering params as query params or json payload
    const response = await apiClient.post('/api/v1/clustering/run', formData, {
      params: params,
    });
    return response.data;
  },

  // Get Elbow Curve metrics for K optimization
  getElbowData: async (file: File, maxK: number = 10) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/api/v1/clustering/elbow', formData, {
      params: { max_k: maxK },
    });
    return response.data;
  },

  // Get Segment Personas & Business Insights
  getProfiles: async (file: File, nClusters: number = 4) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/api/v1/clustering/profiles', formData, {
      params: { n_clusters: nClusters },
    });
    return response.data;
  },
};