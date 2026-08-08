'use client';

import React, { useState } from 'react';
import axios from 'axios';
import Cluster3DPlot from '../../components/Cluster3DPlot';
import ElbowChart from '../../components/ElbowChart';
import MetricCard from '../../components/MetricCard';
import ProfileCard from '../../components/ProfileCard';
import { clusterService } from '../../services/api';
import { ClusterMetrics, ElbowPoint, ProfileData, RecordItem } from '../../types';

export default function SegmentationPage() {
  const [file, setFile] = useState<File | null>(null);
  const [algorithm, setAlgorithm] = useState<'kmeans' | 'hierarchical' | 'dbscan'>('kmeans');
  const [nClusters, setNClusters] = useState<number>(4);
  const [eps, setEps] = useState<number>(0.5);
  const [minSamples, setMinSamples] = useState<number>(5);

  const [loading, setLoading] = useState<boolean>(false);
  const [records, setRecords] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [profiles, setProfiles] = useState<ProfileData[]>([]);
  const [elbowData, setElbowData] = useState<ElbowPoint[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const runAnalysis = async () => {
    if (!file) {
      setError('Please select or upload a transaction CSV file first.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Run Cluster Execution
      const clusterRes = await clusterService.runClustering(file, {
        algorithm,
        n_clusters: nClusters,
        eps,
        min_samples: minSamples,
      });

      setRecords(clusterRes.records || []);
      setMetrics(clusterRes.metrics || {});

      // 2. Fetch Profiles for KMeans or Hierarchical
      if (algorithm !== 'dbscan') {
        const profileRes = await clusterService.getProfiles(file, nClusters);
        setProfiles(profileRes.profiles || []);

        // 3. Fetch Elbow Curve Data
        const elbowRes = await clusterService.getElbowData(file, 10);
        setElbowData(elbowRes.elbow_data || []);
      } else {
        setProfiles([]);
        setElbowData([]);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Execution failed. Ensure FastAPI is active.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-slate-100 font-sans">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Title & Banner */}
        <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between border-b border-slate-800 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-100">
              Customer Segmentation Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Unsupervised Behavioral Analytics, RFM Clustering & Business Intelligence
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full self-start md:self-auto">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            FastAPI Connected
          </div>
        </header>

        {/* Control Panel: Data Upload & Algorithm Selection */}
        <section className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl lg:grid-cols-3">
          {/* File Input */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              1. Upload Transaction Dataset (.CSV)
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-300 file:mr-4 file:rounded-md file:border-0 file:bg-indigo-600 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-500"
            />
          </div>

          {/* Algorithm Switcher */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              2. Choose Clustering Algorithm
            </label>
            <select
              value={algorithm}
              onChange={(e: any) => setAlgorithm(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="kmeans">K-Means Clustering</option>
              <option value="hierarchical">Hierarchical (Agglomerative)</option>
              <option value="dbscan">DBSCAN (Density-Based)</option>
            </select>
          </div>

          {/* Hyperparameter Sliders */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              3. Configure Hyperparameters
            </label>
            {algorithm !== 'dbscan' ? (
              <div className="flex items-center gap-4">
                <span className="text-sm font-semibold text-slate-300">
                  Clusters ($K$): <strong className="text-indigo-400">{nClusters}</strong>
                </span>
                <input
                  type="range"
                  min="2"
                  max="10"
                  value={nClusters}
                  onChange={(e) => setNClusters(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-xs text-slate-400">Eps: {eps}</span>
                  <input
                    type="range"
                    min="0.1"
                    max="2.0"
                    step="0.1"
                    value={eps}
                    onChange={(e) => setEps(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>
                <div>
                  <span className="text-xs text-slate-400">Min Samples: {minSamples}</span>
                  <input
                    type="range"
                    min="2"
                    max="20"
                    value={minSamples}
                    onChange={(e) => setMinSamples(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Run Button */}
          <div className="lg:col-span-3">
            <button
              onClick={runAnalysis}
              disabled={loading}
              className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/30 transition-all hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500"
            >
              {loading ? 'Processing Data Pipeline & Machine Learning...' : 'Run Clustering & Analytics Pipeline'}
            </button>
            {error && <p className="mt-2 text-center text-xs text-rose-400">{error}</p>}
          </div>
        </section>

        {/* Evaluation Metrics Cards */}
        {metrics && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <MetricCard
              title="Silhouette Score"
              value={metrics.silhouette_score ?? 'N/A'}
              description="Measures cluster separation (-1 to +1). Higher is better."
              badge="Separation"
            />
            <MetricCard
              title="Davies-Bouldin Index"
              value={metrics.davies_bouldin_index ?? 'N/A'}
              description="Measures cluster similarity. Lower values indicate better separation."
              badge="Cohesion"
            />
            <MetricCard
              title="Calinski-Harabasz Index"
              value={metrics.calinski_harabasz_score ?? 'N/A'}
              description="Ratio of between-cluster variance to within-cluster variance."
              badge="Variance Ratio"
            />
          </section>
        )}

        {/* 3D Visualizer & Elbow Curve */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Cluster3DPlot data={records} />
          {algorithm !== 'dbscan' && <ElbowChart data={elbowData} />}
        </section>

        {/* Business Personas & Actionable Insights */}
        {profiles.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-100">
              Customer Personas & Strategic Recommendations
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {profiles.map((profile) => (
                <ProfileCard key={profile.cluster_id} profile={profile} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}