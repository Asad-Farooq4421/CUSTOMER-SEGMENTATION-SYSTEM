'use client';

import dynamic from 'next/dynamic';
import { CustomerRecord, Group } from '../lib/api';
import { groupColour, groupNumber } from '../lib/format';

// Plotly needs the browser, so it cannot be rendered on the server.
const Plot = dynamic(() => import('react-plotly.js'), {
  ssr: false,
  loading: () => <p className="p-6 text-soft">Drawing the chart...</p>,
});

function axis(title: string) {
  return {
    title: { text: title, font: { size: 14, color: '#E6EAF2' } },
    tickfont: { size: 12, color: '#B3BDCF' },
    gridcolor: '#3B475F',
    zerolinecolor: '#3B475F',
    showbackground: false,
    showspikes: false,
    nticks: 6,
  };
}

export default function GroupChart({ groups, records }: { groups: Group[]; records: CustomerRecord[] }) {
  const points = groups.map((group) => {
    const members = records.filter((r) => r.Cluster === group.cluster);
    return {
      type: 'scatter3d',
      mode: 'markers',
      name: group.name,
      x: members.map((r) => r.Recency),
      y: members.map((r) => r.Frequency),
      z: members.map((r) => r.Monetary),
      text: members.map((r) => r.CustomerID),
      hovertemplate:
        `<b>${group.name}</b><br>Customer %{text}<br>Last order %{x} days ago` +
        '<br>%{y} orders<br>Spent %{z:,.0f}<extra></extra>',
      marker: { size: 3, color: groupColour(group.cluster), opacity: 0.8 },
    };
  });

  // The group's number, written at its average position and always drawn on top of the dots
  const labels = groups.filter((g) => g.cluster !== -1).map((g) => ({
    x: g.avg_recency,
    y: g.avg_frequency,
    z: g.avg_spend,
    text: `<b>${groupNumber(g.cluster)}</b>`,
    showarrow: false,
    font: { size: 14, color: '#111724' },
    bgcolor: groupColour(g.cluster),
    bordercolor: '#111724',
    borderpad: 4,
  }));

  // A narrow screen needs the camera further back to fit the axis names.
  const distance = typeof window !== 'undefined' && window.innerWidth < 640 ? 2.7 : 1.4;

  return (
    <div className="h-[320px] sm:h-[600px]">
      <Plot
        data={points as any}
        layout={{
          autosize: true,
          showlegend: false,
          paper_bgcolor: 'rgba(0,0,0,0)',
          margin: { l: 0, r: 0, b: 0, t: 0 },
          font: { family: 'Schibsted Grotesk, sans-serif' },
          hoverlabel: { bgcolor: '#111724', bordercolor: '#3B475F', font: { color: '#E6EAF2' } },
          scene: {
            xaxis: axis('Recency (days)'),
            yaxis: axis('Frequency (orders)'),
            zaxis: axis('Spend'),
            aspectmode: 'manual',
            aspectratio: { x: 1.2, y: 1.2, z: 0.9 },
            annotations: labels,
            camera: { eye: { x: distance, y: distance, z: distance / 2 }, center: { x: 0, y: 0, z: -0.2 } },
          },
        } as any}
        config={{ displayModeBar: false, scrollZoom: false, responsive: true }}
        useResizeHandler
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
}
