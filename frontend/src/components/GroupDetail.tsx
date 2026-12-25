'use client';

import { useMemo } from 'react';
import { downloadGroups } from '../lib/download';
import { one, percent, whole } from '../lib/format';
import type { Group, Shop } from '../lib/types';

/** One group up close: what sets it apart, what to do, and who is in it. */
export default function GroupDetail({ group, shop, found }: { group: Group; shop: Shop; found: string }) {
  const { total_customers: people, total_revenue: money } = shop.summary;
  const all = useMemo(() => {
    const average = (m: 'Recency' | 'Frequency') => shop.customers.reduce((sum, c) => sum + c[m], 0) / people;
    return { recency: average('Recency'), frequency: average('Frequency') };
  }, [shop, people]);

  // The biggest spenders first. A customer the visitor searched for goes on top
  const top = useMemo(() => {
    const sorted = [...group.members].sort((a, b) => b.Monetary - a.Monetary);
    const searched = sorted.find((c) => c.CustomerID === found);
    return (searched ? [searched, ...sorted.filter((c) => c !== searched)] : sorted).slice(0, 8);
  }, [group, found]);

  return (
    <section className="detail" aria-label={group.name} style={{ '--group': group.colour } as React.CSSProperties}>
      <h2>{group.name}</h2>
      <p className="reason">{group.reason}</p>
      <p className="action"><strong>What to do:</strong> {group.action}</p>

      <dl className="facts">
        <div><dt>Customers</dt><dd>{whole(group.members.length)}</dd><dd className="note">{percent(group.members.length / people)} of everyone</dd></div>
        <div><dt>Revenue</dt><dd>{whole(group.revenue)}</dd><dd className="note">{percent(group.revenue / money)} of the total</dd></div>
        <div><dt>Days since last order</dt><dd>{whole(group.recency)}</dd><dd className="note">everyone: {whole(all.recency)}</dd></div>
        <div><dt>Orders each</dt><dd>{one(group.frequency)}</dd><dd className="note">everyone: {one(all.frequency)}</dd></div>
        <div><dt>Spend each</dt><dd>{whole(group.spend)}</dd><dd className="note">everyone: {whole(money / people)}</dd></div>
      </dl>

      <table>
        <caption>Top spenders in this group</caption>
        <thead><tr><th>Customer</th><th>Last order</th><th>Orders</th><th>Spend</th></tr></thead>
        <tbody>
          {top.map((c) => (
            <tr key={c.CustomerID} className={c.CustomerID === found ? 'found' : undefined}>
              <td>{c.CustomerID}</td><td>{whole(c.Recency)} d ago</td><td>{whole(c.Frequency)}</td><td>{whole(c.Monetary)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="button" onClick={() => downloadGroups([group], group.name)}>Download this group</button>
    </section>
  );
}
