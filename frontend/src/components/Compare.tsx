'use client';

import { useState } from 'react';
import { one, percent, whole } from '../lib/format';
import type { Group } from '../lib/types';

/** Two groups side by side. Bars grow outwards from the middle; the longer one is the larger number. */
export default function Compare({ groups, people, money }: { groups: Group[]; people: number; money: number }) {
  const usual = groups.filter((g) => g.kind === 'group');
  const [leftId, setLeft] = useState((usual[0] ?? groups[0]).id);
  const [rightId, setRight] = useState((usual[usual.length - 1] ?? groups[groups.length - 1]).id);
  // The groups change with the settings, so a choice may no longer exist
  const left = groups.find((g) => g.id === leftId) ?? groups[0];
  const right = groups.find((g) => g.id === rightId) ?? groups[groups.length - 1];

  const rows: { name: string; of: (g: Group) => number; show: (n: number) => string }[] = [
    { name: 'Share of customers', of: (g) => g.members.length / people, show: percent },
    { name: 'Share of revenue', of: (g) => g.revenue / money, show: percent },
    { name: 'Days since last order', of: (g) => g.recency, show: whole },
    { name: 'Orders each', of: (g) => g.frequency, show: one },
    { name: 'Spend each', of: (g) => g.spend, show: whole },
  ];
  const picker = (group: Group, choose: (id: string) => void, label: string) => (
    <select aria-label={label} value={group.id} onChange={(e) => choose(e.target.value)} style={{ borderColor: group.colour }}>
      {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
    </select>
  );

  return (
    <section className="compare">
      <h2>Compare two groups</h2>
      <div className="pickers">
        {picker(left, setLeft, 'First group')}
        {picker(right, setRight, 'Second group')}
      </div>
      {rows.map((row) => {
        const [a, b] = [row.of(left), row.of(right)];
        const most = Math.max(a, b) || 1;
        return (
          <div className="versus" key={row.name}>
            <p>{row.name}</p>
            <div className="side first"><b>{row.show(a)}</b><i style={{ width: `${(a / most) * 72}%`, background: left.colour }} /></div>
            <div className="side"><i style={{ width: `${(b / most) * 72}%`, background: right.colour }} /><b>{row.show(b)}</b></div>
          </div>
        );
      })}
      <div className="advice">
        <p><strong>{left.name}.</strong> {left.action}</p>
        <p><strong>{right.name}.</strong> {right.action}</p>
      </div>
    </section>
  );
}
