'use client';

import React from 'react';
import dynamic from 'next/dynamic';

// Dynamically import Plotly with SSR disabled to prevent server-side window errors
const Plot = dynamic(() => import('react-plotly.js'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[450px] w-full items-center justify-center rounded-lg bg-gray-900 text-gray-400">
      Loading 3D Visualizer...
    </div>
  ),
});

interface Cluster3DPlotProps {
  data: any[];
  layout?: Record<string, any>;
}

export default function Cluster3DPlot({ data, layout }: Cluster3DPlotProps) {
  const defaultLayout = {
    autosize: true,
    paper_bgcolor: '#111827',
    plot_bgcolor: '#111827',
    font: { color: '#f3f4f6' },
    margin: { l: 0, r: 0, b: 0, t: 40 },
    scene: {
      xaxis: { title: 'PCA 1', gridcolor: '#374151', zerolinecolor: '#374151' },
      yaxis: { title: 'PCA 2', gridcolor: '#374151', zerolinecolor: '#374151' },
      zaxis: { title: 'PCA 3', gridcolor: '#374151', zerolinecolor: '#374151' },
      bgcolor: '#111827',
    },
    ...layout,
  };

  return (
    <div className="h-[500px] w-full rounded-lg bg-gray-900 p-2 shadow-lg">
      <Plot
        data={data}
        layout={defaultLayout}
        useResizeHandler={true}
        style={{ width: '100%', height: '100%' }}
        config={{ responsive: true, displayModeBar: true }}
      />
    </div>
  );
}