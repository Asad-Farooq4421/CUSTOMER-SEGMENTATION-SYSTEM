'use client';

import { useEffect, useRef, useState } from 'react';
import type { Group } from '../lib/types';

const axis = (title: string, ticks: number[]) => ({
  title: { text: title, font: { size: 13, color: '#f4ebf6' } },
  type: 'log',
  tickvals: ticks,
  ticktext: ticks.map((t) => (t >= 1000 ? `${t / 1000}k` : String(t))),
  tickfont: { size: 11, color: '#cbb8d2' },
  gridcolor: '#543c60',
  zeroline: false,
  showbackground: false,
  showspikes: false,
});

/** Every customer as a dot in 3D. Plotly is large, so it loads only when this part comes into view. */
export default function Space({ groups, selected }: { groups: Group[]; selected: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [message, setMessage] = useState('Loading the 3D view...');

  useEffect(() => {
    const watcher = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '300px' });
    watcher.observe(box.current!);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let current = true;
    const el = box.current!;
    import('plotly.js-gl3d-dist-min')
      .then(({ default: Plotly }) => {
        if (!current) return;
        const far = el.clientWidth < 600 ? 2.3 : 1.45;
        const dots = groups.map((g) => ({
          type: 'scatter3d',
          mode: 'markers',
          name: g.name,
          x: g.members.map((c) => c.Recency),
          y: g.members.map((c) => c.Frequency),
          z: g.members.map((c) => c.Monetary),
          text: g.members.map((c) => c.CustomerID),
          hovertemplate: `<b>${g.name}</b><br>Customer %{text}<br>Last order %{x} days ago<br>Orders: %{y}<br>Spent %{z:,.0f}<extra></extra>`,
          marker: { size: g.id === selected ? 3.6 : 2.4, color: g.colour, opacity: g.id === selected ? 0.95 : 0.3 },
        }));
        const layout = {
          autosize: true,
          uirevision: 'keep', // keeps the angle the visitor turned to
          showlegend: false,
          paper_bgcolor: 'rgba(0,0,0,0)',
          margin: { l: 0, r: 0, b: 0, t: 0 },
          font: { family: 'Bricolage Grotesque Variable, sans-serif' },
          hoverlabel: { bgcolor: '#1b0f21', bordercolor: '#543c60', font: { color: '#f4ebf6' } },
          scene: {
            xaxis: axis('Days since last order', [1, 10, 100, 300]),
            yaxis: axis('Orders', [1, 10, 100]),
            zaxis: axis('Spend', [10, 100, 1000, 10000, 100000]),
            aspectmode: 'manual',
            aspectratio: { x: 1.3, y: 1.1, z: 0.9 },
            camera: { eye: { x: -far, y: -far, z: far * 0.55 }, center: { x: 0, y: 0, z: -0.12 } },
          },
        };
        return Plotly.react(el, dots, layout, { displayModeBar: false, scrollZoom: false, responsive: true }).then(() => setMessage(''));
      })
      .catch(() => current && setMessage('The 3D view could not start in this browser. Everything else still works.'));
    return () => {
      current = false;
    };
  }, [near, groups, selected]);

  return (
    <section className="space">
      <h2>Every customer as a dot</h2>
      <p>Drag to turn it. The group you picked above is bright, the others are faint. Each step on a scale is ten times the last one.</p>
      <div className="stage">
        {message && <p role="status">{message}</p>}
        <div ref={box} />
      </div>
    </section>
  );
}
