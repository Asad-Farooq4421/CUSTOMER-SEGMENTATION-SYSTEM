'use client';

import { percent } from '../lib/format';
import type { Group } from '../lib/types';

const W = 1000;
const H = 250;
const BAR = 46;

/** Two bars, customers above and revenue below. A band joins each group's share of one to the other. */
export default function Flow({ groups, selected, onSelect }: { groups: Group[]; selected: string; onSelect: (id: string) => void }) {
  const people = groups.reduce((sum, g) => sum + g.members.length, 0);
  const money = groups.reduce((sum, g) => sum + g.revenue, 0);
  let a = 0;
  let b = 0;
  const bands = groups.map((g) => {
    const band = { g, top: a, topShare: g.members.length / people, low: b, lowShare: g.revenue / money };
    a += band.topShare;
    b += band.lowShare;
    return band;
  });
  const label = (at: number, share: number, row: 'top' | 'low') => (
    <span className={`flow-share ${row} ${share < 0.09 ? 'narrow' : ''}`} style={{ left: `${(at + share / 2) * 100}%` }}>
      {percent(share)}
    </span>
  );

  return (
    <figure className="flow">
      <p className="flow-title">Customers <span>Click a colour to see that group</span></p>
      <div className="flow-picture">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          {bands.map(({ g, top, topShare, low, lowShare }) => {
            const [x1, x2, y1, y2] = [top * W, (top + topShare) * W, low * W, (low + lowShare) * W];
            const mid = H / 2;
            return (
              <g key={g.id} className={g.id === selected ? 'band on' : 'band'} fill={g.colour} onClick={() => onSelect(g.id)}>
                <path
                  className="ribbon"
                  d={`M${x1},${BAR} C${x1},${mid} ${y1},${mid} ${y1},${H - BAR} L${y2},${H - BAR} C${y2},${mid} ${x2},${mid} ${x2},${BAR} Z`}
                />
                <rect x={x1} y={0} width={Math.max(1, x2 - x1 - 3)} height={BAR} />
                <rect x={y1} y={H - BAR} width={Math.max(1, y2 - y1 - 3)} height={BAR} />
              </g>
            );
          })}
        </svg>
        {bands.map((x) => (
          <span key={x.g.id}>
            {label(x.top, x.topShare, 'top')}
            {label(x.low, x.lowShare, 'low')}
          </span>
        ))}
      </div>
      <p className="flow-title">Revenue</p>
      <figcaption className="hidden-text">
        {bands.map((x) => `${x.g.name}: ${percent(x.topShare)} of customers, ${percent(x.lowShare)} of revenue.`).join(' ')}
      </figcaption>
    </figure>
  );
}
