'use client';

import React, { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';

// Disable SSR for Plotly to prevent server-side hydration mismatches
const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

interface RFMRecord {
  CustomerID: string;
  Recency: number;
  Frequency: number;
  Monetary: number;
  Cluster: number;
}

interface SegmentPersona {
  clusterId: number;
  name: string;
  badgeColor: string;
  avgRecency: number;
  avgFrequency: number;
  avgMonetary: number;
  customerCount: number;
  percentOfTotal: number;
  strategy: string;
}

export default function SegmentationPage() {
  const [file, setFile] = useState<File | null>(null);
  const [algorithm, setAlgorithm] = useState('K-Means Clustering');
  const [clusters, setClusters] = useState(4);
  const [eps, setEps] = useState(0.5);
  const [minSamples, setMinSamples] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plotData, setPlotData] = useState<any[]>([]);
  const [rfmRecords, setRfmRecords] = useState<RFMRecord[]>([]);
  
  // Advanced UI States
  const [activeTab, setActiveTab] = useState<'3d' | 'centroids' | 'raw'>('3d');
  const [searchQuery, setSearchQuery] = useState('');

  // Animated Popup States
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [showModelPopup, setShowModelPopup] = useState(false);
  const [modelChangeMessage, setModelChangeMessage] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  // Handle Animated Model Switching Popup
  const handleAlgorithmChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newAlgo = e.target.value;
    setAlgorithm(newAlgo);
    setModelChangeMessage(`Switched clustering engine to ${newAlgo}. Adjust parameters below before running.`);
    setShowModelPopup(true);
    setTimeout(() => {
      setShowModelPopup(false);
    }, 3000);
  };

  const handleRunPipeline = async () => {
    if (!file) {
      setError('Please upload a valid CSV transaction dataset first.');
      return;
    }

    setLoading(true);
    setError(null);
    setShowSuccessPopup(false);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('algorithm', algorithm);
    formData.append('n_clusters', clusters.toString());
    formData.append('eps', eps.toString());
    formData.append('min_samples', minSamples.toString());

    try {
      // Direct, robust URL parsing to eliminate invalid formatting and relative fallbacks
      let rawEnv = process.env.NEXT_PUBLIC_API_URL || 'https://customer-segmentation-8wad.onrender.com';
      
      // Clean quotes, brackets, parens, and spaces
      let cleaned = rawEnv.replace(/[\[\]()"'`]/g, '').trim();

      // Fix missing protocol colons (e.g., "https//" -> "https://")
      if (cleaned.startsWith('https//')) {
        cleaned = cleaned.replace('https//', 'https://');
      } else if (cleaned.startsWith('http//')) {
        cleaned = cleaned.replace('http//', 'http://');
      } else if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) {
        cleaned = `https://${cleaned}`;
      }

      // Strip trailing slashes and any existing /api suffix to standardize host domain
      cleaned = cleaned.replace(/\/+$/, '').replace(/\/api$/, '');

      // Construct absolute API target URL
      const targetUrl = `${cleaned}/api/segment`;

      const response = await fetch(targetUrl, {
        method: 'POST',
        body: formData,
      });

      // Safely capture raw output to prevent "Unexpected end of JSON input" errors
      const rawText = await response.text();
      let result: any = {};

      try {
        result = rawText ? JSON.parse(rawText) : {};
      } catch (e) {
        throw new Error(`Server returned non-JSON response (${response.status}): ${rawText.slice(0, 150)}`);
      }

      if (!response.ok) {
        throw new Error(result.detail || `Pipeline execution failed with status code ${response.status}`);
      }

      if (result.rfm_data) {
        setRfmRecords(result.rfm_data);
      }

      if (result.scatter_data) {
        setPlotData(result.scatter_data);
      } else if (result.rfm_data) {
        const uniqueClusters = Array.from(
          new Set(result.rfm_data.map((item: RFMRecord) => item.Cluster))
        );
        const traces = uniqueClusters.map((clusterId) => {
          const clusterItems = result.rfm_data.filter(
            (item: RFMRecord) => item.Cluster === clusterId
          );
          return {
            x: clusterItems.map((i: RFMRecord) => i.Recency),
            y: clusterItems.map((i: RFMRecord) => i.Frequency),
            z: clusterItems.map((i: RFMRecord) => i.Monetary),
            mode: 'markers',
            type: 'scatter3d',
            name: clusterId === -1 ? 'Noise / Outliers' : `Cluster ${clusterId}`,
            marker: { size: 4 },
          };
        });
        setPlotData(traces);
      }

      // Trigger Animated Success Popup
      setShowSuccessPopup(true);
      setTimeout(() => {
        setShowSuccessPopup(false);
      }, 4000);

    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred during execution.');
    } finally {
      setLoading(false);
    }
  };

  // Export Segmented CSV File
  const handleExportCSV = () => {
    if (rfmRecords.length === 0) return;
    const headers = ['CustomerID', 'Recency', 'Frequency', 'Monetary', 'Cluster'];
    const rows = rfmRecords.map((r) => [r.CustomerID, r.Recency, r.Frequency, r.Monetary, r.Cluster]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `segmented_customers_${algorithm.toLowerCase().replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Aggregated top-level analytics KPIs
  const kpiMetrics = useMemo(() => {
    if (rfmRecords.length === 0) {
      return { totalCustomers: 0, totalRevenue: 0, avgRecency: 0, avgFrequency: 0, activeClusters: 0 };
    }
    const totalCustomers = rfmRecords.length;
    const totalRevenue = rfmRecords.reduce((acc, curr) => acc + curr.Monetary, 0);
    const avgRecency = Math.round(rfmRecords.reduce((acc, curr) => acc + curr.Recency, 0) / totalCustomers);
    const avgFrequency = Math.round((rfmRecords.reduce((acc, curr) => acc + curr.Frequency, 0) / totalCustomers) * 10) / 10;
    const activeClusters = new Set(rfmRecords.map((r) => r.Cluster)).size;

    return { totalCustomers, totalRevenue, avgRecency, avgFrequency, activeClusters };
  }, [rfmRecords]);

  // Compute behavioral personas for each cluster
  const personas: SegmentPersona[] = useMemo(() => {
    if (rfmRecords.length === 0) return [];

    const totalCount = rfmRecords.length;
    const clusterGroups: { [key: number]: RFMRecord[] } = {};
    rfmRecords.forEach((record) => {
      if (!clusterGroups[record.Cluster]) clusterGroups[record.Cluster] = [];
      clusterGroups[record.Cluster].push(record);
    });

    const badgeStyles = [
      'bg-amber-100 text-amber-900 border-amber-300',
      'bg-emerald-100 text-emerald-900 border-emerald-300',
      'bg-orange-100 text-orange-900 border-orange-300',
      'bg-stone-200 text-stone-800 border-stone-300',
      'bg-amber-50 text-amber-800 border-amber-200',
      'bg-rose-100 text-rose-900 border-rose-300',
    ];

    const personaNames = [
      'Champions & High Value',
      'Loyal Frequent Shoppers',
      'At-Risk Premium Accounts',
      'Dormant / Churned Segment',
      'Recent New Converts',
      'Promising Core Segment',
    ];

    const strategies = [
      'Enroll in VIP loyalty perks and exclusive early-access offerings.',
      'Upsell premium product bundles and offer milestone reward tiers.',
      'Deploy win-back automated email discounts and personal outreach.',
      'Low-cost re-engagement drip campaign or seasonal retargeting ads.',
      'Onboarding discount series to accelerate repeat purchase behavior.',
      'Targeted push notifications with curated product recommendations.',
    ];

    return Object.keys(clusterGroups).map((clusterKey, index) => {
      const cid = Number(clusterKey);
      const items = clusterGroups[cid];
      const count = items.length;
      const percentOfTotal = Math.round((count / totalCount) * 1000) / 10;
      const avgRecency = Math.round(items.reduce((a, b) => a + b.Recency, 0) / count);
      const avgFrequency = Math.round((items.reduce((a, b) => a + b.Frequency, 0) / count) * 10) / 10;
      const avgMonetary = Math.round(items.reduce((a, b) => a + b.Monetary, 0) / count);

      const isNoise = cid === -1;

      return {
        clusterId: cid,
        name: isNoise ? 'Unclustered Outliers' : personaNames[index % personaNames.length],
        badgeColor: isNoise
          ? 'bg-stone-200 text-stone-700 border-stone-300'
          : badgeStyles[index % badgeStyles.length],
        avgRecency,
        avgFrequency,
        avgMonetary,
        customerCount: count,
        percentOfTotal,
        strategy: isNoise
          ? 'Isolated transactional anomalies. Exclude from standard marketing campaigns.'
          : strategies[index % strategies.length],
      };
    });
  }, [rfmRecords]);

  // Filtered Personas for Search Bar
  const filteredPersonas = useMemo(() => {
    if (!searchQuery) return personas;
    return personas.filter(
      (p) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.strategy.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.clusterId.toString().includes(searchQuery)
    );
  }, [personas, searchQuery]);

  // Generate Centroid Bar Chart Traces
  const centroidChartData: any[] = useMemo(() => {
    if (personas.length === 0) return [];
    return [
      {
        x: personas.map((p) => p.name),
        y: personas.map((p) => p.avgMonetary),
        name: 'Avg Spend ($)',
        type: 'bar' as const,
        marker: { color: '#B45309' }, // Warm Amber
      },
      {
        x: personas.map((p) => p.name),
        y: personas.map((p) => p.avgRecency),
        name: 'Avg Recency (Days)',
        type: 'bar' as const,
        marker: { color: '#C2410C' }, // Terracotta
      },
      {
        x: personas.map((p) => p.name),
        y: personas.map((p) => p.avgFrequency),
        name: 'Avg Orders',
        type: 'bar' as const,
        marker: { color: '#44403C' }, // Espresso
      },
    ];
  }, [personas]);

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-stone-900 p-4 md:p-8 lg:p-10 font-sans selection:bg-amber-200 selection:text-stone-900 w-full overflow-x-hidden relative">
      
      {/* Background Warm Ambient Lighting */}
      <div className="fixed top-0 left-1/4 w-[500px] h-[500px] bg-amber-100/60 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="fixed bottom-0 right-1/4 w-[500px] h-[500px] bg-orange-100/50 rounded-full blur-[140px] pointer-events-none"></div>

      {/* ----------------- ANIMATED POPUPS SECTION ----------------- */}

      {/* 1. Full-Screen Vector Processing Overlay Modal */}
      {loading && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-[#FAF8F5] border border-stone-200 rounded-3xl p-8 max-w-md w-full shadow-2xl flex flex-col items-center text-center space-y-5 animate-in zoom-in-95 duration-300">
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-4 border-amber-200 border-t-amber-700 animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-amber-600/20 animate-ping"></div>
              </div>
            </div>
            <div>
              <h3 className="text-xl font-black text-stone-900 tracking-tight">Processing Analytics Pipeline</h3>
              <p className="text-stone-600 text-xs mt-1.5 leading-relaxed">
                Transforming transaction vectors and executing {algorithm}...
              </p>
            </div>
            <div className="w-full bg-stone-200 rounded-full h-1.5 overflow-hidden">
              <div className="bg-gradient-to-r from-amber-600 to-orange-500 h-full w-full animate-pulse"></div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Top-Right Floating Success Toast Popup */}
      {showSuccessPopup && (
        <div className="fixed top-6 right-6 z-50 animate-in slide-in-from-top-5 duration-300">
          <div className="bg-[#FAF8F5] border border-emerald-300 rounded-2xl p-4 shadow-xl backdrop-blur-xl flex items-center gap-3.5 max-w-md">
            <div className="p-2.5 bg-emerald-100 rounded-xl text-emerald-800 border border-emerald-200">
              <svg className="w-6 h-6 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h4 className="text-sm font-bold text-stone-900">Pipeline Execution Complete</h4>
              <p className="text-xs text-stone-600">
                Segmented {personas.length} clusters across {rfmRecords.length.toLocaleString()} customer profiles.
              </p>
            </div>
            <button
              onClick={() => setShowSuccessPopup(false)}
              className="text-stone-400 hover:text-stone-700 text-xs p-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* 3. Top-Center Model Changed Toast Notification */}
      {showModelPopup && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-5 duration-300">
          <div className="bg-[#FAF8F5] border border-amber-300 rounded-2xl px-5 py-3 shadow-xl backdrop-blur-xl flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600 animate-ping"></span>
            <p className="text-xs font-semibold text-stone-800">{modelChangeMessage}</p>
          </div>
        </div>
      )}

      {/* ----------------- MAIN STUDIO DASHBOARD LAYOUT ----------------- */}

      <div className="w-full space-y-8 relative z-10">
        
        {/* Top Cream Studio Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white/70 border border-stone-200/80 rounded-3xl p-7 backdrop-blur-xl shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-amber-100/60 border border-amber-200/80 rounded-2xl text-amber-900 shadow-sm">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 30a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1h5a1 1 0 011 1v25zM16 30a1 1 0 01-1 1h-5a1 1 0 01-1-1V12a1 1 0 011-1h5a1 1 0 011 1v18zM21 30a1 1 0 01-1 1h-5a1 1 0 01-1-1V18a1 1 0 011-1h5a1 1 0 011 1v12z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-black tracking-tight text-stone-900">
                  Customer Behavioral Intelligence Studio
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-100/80 text-amber-900 border border-amber-200">
                  Cream Elegance Edition
                </span>
              </div>
              <p className="text-stone-500 text-sm mt-1 font-medium">
                Unsupervised RFM Vector Segmentation, Scaled Clustering & Automated Strategic Personas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start lg:self-auto">
            {rfmRecords.length > 0 && (
              <button
                onClick={handleExportCSV}
                className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-2xl transition flex items-center gap-2 shadow-md shadow-stone-900/10"
              >
                <svg className="w-4 h-4 text-amber-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Export Labeled CSV
              </button>
            )}

            <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse"></span>
              FastAPI Connected
            </span>
          </div>
        </div>

        {/* 5-Column High-Level KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white/70 border border-stone-200/80 rounded-3xl p-6 backdrop-blur-xl shadow-sm hover:shadow-md hover:border-amber-300 transition-all">
            <div className="text-stone-500 text-xs font-bold uppercase tracking-wider mb-2">Total Analyzed</div>
            <div className="text-3xl font-black text-stone-900">
              {kpiMetrics.totalCustomers > 0 ? kpiMetrics.totalCustomers.toLocaleString() : '—'}
            </div>
            <div className="text-[11px] text-stone-500 mt-2 font-medium">Active customer profiles</div>
          </div>

          <div className="bg-white/70 border border-stone-200/80 rounded-3xl p-6 backdrop-blur-xl shadow-sm hover:shadow-md hover:border-emerald-300 transition-all">
            <div className="text-stone-500 text-xs font-bold uppercase tracking-wider mb-2">Total Revenue</div>
            <div className="text-3xl font-black text-emerald-800">
              {kpiMetrics.totalRevenue > 0 ? `$${kpiMetrics.totalRevenue.toLocaleString()}` : '—'}
            </div>
            <div className="text-[11px] text-stone-500 mt-2 font-medium">Cumulative monetary volume</div>
          </div>

          <div className="bg-white/70 border border-stone-200/80 rounded-3xl p-6 backdrop-blur-xl shadow-sm hover:shadow-md hover:border-amber-400 transition-all">
            <div className="text-stone-500 text-xs font-bold uppercase tracking-wider mb-2">Active Segments</div>
            <div className="text-3xl font-black text-amber-800">
              {kpiMetrics.activeClusters > 0 ? kpiMetrics.activeClusters : '—'}
            </div>
            <div className="text-[11px] text-stone-500 mt-2 font-medium">Identified cluster partitions</div>
          </div>

          <div className="bg-white/70 border border-stone-200/80 rounded-3xl p-6 backdrop-blur-xl shadow-sm hover:shadow-md hover:border-orange-300 transition-all">
            <div className="text-stone-500 text-xs font-bold uppercase tracking-wider mb-2">Mean Recency</div>
            <div className="text-3xl font-black text-orange-800">
              {kpiMetrics.avgRecency > 0 ? `${kpiMetrics.avgRecency} Days` : '—'}
            </div>
            <div className="text-[11px] text-stone-500 mt-2 font-medium">Average days since purchase</div>
          </div>

          <div className="bg-white/70 border border-stone-200/80 rounded-3xl p-6 backdrop-blur-xl shadow-sm hover:shadow-md hover:border-stone-400 transition-all">
            <div className="text-stone-500 text-xs font-bold uppercase tracking-wider mb-2">Mean Frequency</div>
            <div className="text-3xl font-black text-stone-800">
              {kpiMetrics.avgFrequency > 0 ? `${kpiMetrics.avgFrequency} Orders` : '—'}
            </div>
            <div className="text-[11px] text-stone-500 mt-2 font-medium">Average order volume per profile</div>
          </div>
        </div>

        {/* Control & File Upload Panel */}
        <div className="bg-white/70 border border-stone-200/80 rounded-3xl p-7 shadow-sm backdrop-blur-xl space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* 1. Drag & Drop File Loader */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold text-stone-700 uppercase tracking-wider">
                1. Select Transaction Log (.CSV)
              </label>
              <div className="relative border-2 border-dashed border-stone-300 hover:border-amber-500/60 bg-[#FAF8F5] rounded-2xl p-4 transition-colors text-center group cursor-pointer h-28 flex flex-col items-center justify-center">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <svg className="w-7 h-7 text-stone-400 group-hover:text-amber-700 transition-colors mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-xs text-stone-800 font-semibold truncate max-w-[260px]">
                  {file ? file.name : 'Click or drop transaction CSV file'}
                </p>
                <p className="text-[10px] text-stone-500 mt-0.5">Auto-maps CustomerID, Date, & Amount</p>
              </div>
            </div>

            {/* 2. Algorithm Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold text-stone-700 uppercase tracking-wider">
                2. Unsupervised Clustering Model
              </label>
              <div className="space-y-2.5">
                <select
                  value={algorithm}
                  onChange={handleAlgorithmChange}
                  className="w-full bg-[#FAF8F5] border border-stone-300 rounded-2xl p-3.5 text-sm text-stone-900 font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none transition-all"
                >
                  <option value="K-Means Clustering">K-Means Clustering</option>
                  <option value="Agglomerative Clustering">Agglomerative Hierarchical</option>
                  <option value="DBSCAN Clustering">DBSCAN (Density-Based Noise Discovery)</option>
                </select>
                <p className="text-[11px] text-stone-500 leading-relaxed">
                  Log-transforms metrics and scales features using StandardScaler prior to clustering.
                </p>
              </div>
            </div>

            {/* 3. Dynamic Model Hyperparameters */}
            <div className="space-y-2">
              {algorithm.includes('DBSCAN') ? (
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold text-stone-700 uppercase tracking-wider">
                    3. DBSCAN Parameters
                  </label>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-[11px] font-bold text-stone-500 uppercase">Epsilon (eps)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        max="5.0"
                        value={eps}
                        onChange={(e) => setEps(Number(e.target.value))}
                        className="w-full bg-[#FAF8F5] border border-stone-300 rounded-xl p-2 text-sm text-stone-900 font-medium mt-1 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-stone-500 uppercase">Min Samples</label>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={minSamples}
                        onChange={(e) => setMinSamples(Number(e.target.value))}
                        className="w-full bg-[#FAF8F5] border border-stone-300 rounded-xl p-2 text-sm text-stone-900 font-medium mt-1 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-extrabold text-stone-700 uppercase tracking-wider">
                      3. Cluster Count (k)
                    </label>
                    <span className="px-3 py-0.5 rounded-lg bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold">
                      k = {clusters}
                    </span>
                  </div>
                  <div className="pt-3">
                    <input
                      type="range"
                      min="2"
                      max="8"
                      value={clusters}
                      onChange={(e) => setClusters(Number(e.target.value))}
                      className="w-full h-2 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-amber-800"
                    />
                    <div className="flex justify-between text-[10px] text-stone-500 mt-2 font-mono font-bold">
                      <span>k=2</span>
                      <span>k=4</span>
                      <span>k=6</span>
                      <span>k=8</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Action Button */}
          <button
            onClick={handleRunPipeline}
            disabled={loading}
            className="w-full bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-stone-50 font-extrabold text-sm py-4 px-6 rounded-2xl transition duration-200 shadow-lg shadow-stone-900/10 tracking-wide"
          >
            Run Behavioral Segmentation Pipeline
          </button>

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-bold text-center">
              {error}
            </div>
          )}
        </div>

        {/* Multi-View Visual Analytics Section */}
        <div className="bg-white/70 border border-stone-200/80 rounded-3xl p-7 backdrop-blur-xl shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200/80 pb-4">
            <div>
              <h2 className="text-lg font-black text-stone-900 tracking-tight">Interactive Cluster Analytics Canvas</h2>
              <p className="text-xs text-stone-500 font-medium">Explore customer behavioral distributions in 3D or compare cluster centroids</p>
            </div>

            <div className="flex items-center gap-1.5 bg-[#FAF8F5] border border-stone-200 p-1.5 rounded-2xl text-xs font-bold">
              <button
                onClick={() => setActiveTab('3d')}
                className={`px-4 py-2 rounded-xl transition-all ${
                  activeTab === '3d'
                    ? 'bg-stone-900 text-white shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                3D Feature Space
              </button>
              <button
                onClick={() => setActiveTab('centroids')}
                className={`px-4 py-2 rounded-xl transition-all ${
                  activeTab === 'centroids'
                    ? 'bg-stone-900 text-white shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Centroid Comparisons
              </button>
            </div>
          </div>

          <div className="min-h-[550px] bg-[#FAF8F5] rounded-2xl border border-stone-200/80 flex items-center justify-center p-2">
            {activeTab === '3d' && (
              plotData.length > 0 ? (
                <Plot
                  data={plotData}
                  layout={{
                    autosize: true,
                    paper_bgcolor: 'transparent',
                    plot_bgcolor: 'transparent',
                    font: { color: '#292524', family: 'sans-serif' },
                    margin: { l: 0, r: 0, b: 0, t: 0 },
                    scene: {
                      xaxis: { title: 'Recency (Days)', gridcolor: '#E7E5E4', zerolinecolor: '#D6D3D1' },
                      yaxis: { title: 'Frequency (Orders)', gridcolor: '#E7E5E4', zerolinecolor: '#D6D3D1' },
                      zaxis: { title: 'Monetary ($)', gridcolor: '#E7E5E4', zerolinecolor: '#D6D3D1' },
                      camera: { eye: { x: 1.5, y: 1.5, z: 1.2 } },
                    },
                  }}
                  useResizeHandler={true}
                  style={{ width: '100%', height: '580px' }}
                />
              ) : (
                <div className="text-center p-8 space-y-2">
                  <div className="w-12 h-12 rounded-full bg-stone-100 border border-stone-300 flex items-center justify-center mx-auto text-stone-400">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  </div>
                  <p className="text-stone-700 text-sm font-bold">No Active Visual Analytics</p>
                  <p className="text-stone-500 text-xs">Upload a CSV dataset above and execute the pipeline to construct the feature space</p>
                </div>
              )
            )}

            {activeTab === 'centroids' && (
              centroidChartData.length > 0 ? (
                <Plot
                  data={centroidChartData}
                  layout={{
                    autosize: true,
                    barmode: 'group',
                    paper_bgcolor: 'transparent',
                    plot_bgcolor: 'transparent',
                    font: { color: '#292524' },
                    margin: { l: 40, r: 40, b: 60, t: 30 },
                    xaxis: { gridcolor: '#E7E5E4' },
                    yaxis: { gridcolor: '#E7E5E4' },
                  }}
                  useResizeHandler={true}
                  style={{ width: '100%', height: '580px' }}
                />
              ) : (
                <div className="text-stone-500 text-sm font-medium">
                  Run pipeline to generate segment centroid comparative bar charts
                </div>
              )
            )}
          </div>
        </div>

        {/* Persona Strategy Table with Search Filter */}
        {personas.length > 0 && (
          <div className="bg-white/70 border border-stone-200/80 rounded-3xl p-7 backdrop-blur-xl shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-stone-900 tracking-tight">Automated Behavioral Personas & Action Plans</h2>
                <p className="text-xs text-stone-500 font-medium">Cluster averages mapped directly to actionable customer retention strategies</p>
              </div>

              <div className="relative max-w-xs w-full">
                <input
                  type="text"
                  placeholder="Filter personas or strategies..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#FAF8F5] border border-stone-300 rounded-2xl px-4 py-2.5 text-xs text-stone-900 font-medium placeholder-stone-400 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-stone-800">
                <thead className="bg-[#FAF8F5] text-stone-500 text-xs uppercase font-extrabold border-b border-stone-200">
                  <tr>
                    <th className="py-4 px-4">Cluster ID</th>
                    <th className="py-4 px-4">Persona Name</th>
                    <th className="py-4 px-4">Share (%)</th>
                    <th className="py-4 px-4">Profiles</th>
                    <th className="py-4 px-4">Avg Recency</th>
                    <th className="py-4 px-4">Avg Frequency</th>
                    <th className="py-4 px-4">Avg Spend</th>
                    <th className="py-4 px-4">Targeted Action Plan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/80 font-medium">
                  {filteredPersonas.map((persona) => (
                    <tr key={persona.clusterId} className="hover:bg-stone-100/50 transition-colors">
                      <td className="py-4 px-4 font-extrabold text-stone-900">
                        {persona.clusterId === -1 ? 'Noise (-1)' : `Cluster ${persona.clusterId}`}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${persona.badgeColor}`}>
                          {persona.name}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-mono font-bold text-stone-700">{persona.percentOfTotal}%</td>
                      <td className="py-4 px-4 font-semibold">{persona.customerCount.toLocaleString()}</td>
                      <td className="py-4 px-4 text-stone-600">{persona.avgRecency} days</td>
                      <td className="py-4 px-4 text-stone-600">{persona.avgFrequency} orders</td>
                      <td className="py-4 px-4 text-emerald-800 font-black">${persona.avgMonetary.toLocaleString()}</td>
                      <td className="py-4 px-4 text-xs text-stone-700 max-w-sm leading-relaxed">{persona.strategy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}