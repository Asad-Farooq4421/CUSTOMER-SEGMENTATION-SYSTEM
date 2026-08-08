'use client';

import dynamic from 'next/dynamic';
import React from 'react';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export interface ElbowPoint {
  k: number;
  inertia: number;
  silhouette_score: number;
}

interface ElbowChartProps {
  data: ElbowPoint[];
}

export default function ElbowChart({ data }: ElbowChartProps) {
  if (!data || data.length === 0) return null;

  return (
    <div className="w-full rounded-xl border border-slate-800 bg-slate-900 p-4 shadow-xl">
      <h3 className="mb-2 text-lg font-semibold text-slate-100">
        Elbow Curve & Silhouette Scores ($K$ Selection)
      </h3>
      <Plot
        data={[
          {
            x: data.map((d) => d.k),
            y: data.map((d) => d.inertia),
            type: 'scatter',
            mode: 'lines+markers',
            name: 'Inertia (SSE)',
            line: { color: '#6366f1', width: 3 },
            marker: { size: 8 },
          },
          {
            x: data.map((d) => d.k),
            y: data.map((d) => d.silhouette_score),
            type: 'scatter',
            mode: 'lines+markers',
            name: 'Silhouette Score',
            yaxis: 'y2',
            line: { color: '#10b981', width: 3, dash: 'dot' },
            marker: { size: 8 },
          },
        ]}
        layout={{
          autosize: true,
          height: 350,
          margin: { l: 50, r: 50, b: 40, t: 30 },
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          font: { color: '#94a3b8' },
          xaxis: { title: 'Number of Clusters (K)', gridcolor: '#334155' },
          yaxis: { title: 'Inertia', gridcolor: '#334155' },
          yaxis2: {
            title: 'Silhouette Score',
            overlaying: 'y',
            side: 'right',
            gridcolor: 'transparent',
          },
          legend: { orientation: 'h', y: 1.15 },
        }}
        useResizeHandler={true}
        className="w-full"
      />
    </div>
  );
}