'use client';

import { Result } from '../lib/api';
import { date, percent, short, whole } from '../lib/format';
import GroupChart from './GroupChart';
import GroupTable, { GroupBadge } from './GroupTable';

function qualityWord(score: number): string {
  if (score >= 0.5) return 'Clear groups';
  if (score >= 0.25) return 'Some overlap';
  return 'Weak split';
}

function downloadCsv(result: Result) {
  const names = new Map(result.groups.map((g) => [g.cluster, g.name]));
  const rows = [
    ['CustomerID', 'DaysSinceLastOrder', 'Orders', 'Spend', 'GroupNumber', 'GroupName'],
    ...result.rfm_data.map((r) => [
      r.CustomerID, r.Recency, r.Frequency, r.Monetary.toFixed(2),
      r.Cluster === -1 ? '' : r.Cluster + 1, names.get(r.Cluster),
    ]),
    ...result.left_out_data.map((r) => [
      r.CustomerID, r.Recency, r.Frequency, r.Monetary.toFixed(2), '', 'Left out as unusual',
    ]),
  ];
  const csv = rows
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = 'customer_groups.csv';
  link.click();
  URL.revokeObjectURL(link.href);
}

function Figure({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="panel p-4">
      <p className="text-sm text-soft">{label}</p>
      <p className="mt-1 text-2xl font-bold sm:text-3xl">{value}</p>
      <p className="mt-1 text-sm text-small">{note}</p>
    </div>
  );
}

export default function Results({ result, title }: { result: Result; title: string }) {
  const { summary, groups, quality_score: score } = result;
  const found = groups.filter((g) => g.cluster !== -1).length;
  const grouped = result.rfm_data.length;
  const average = (key: 'avg_recency' | 'avg_frequency' | 'avg_spend') =>
    groups.reduce((sum, g) => sum + g[key] * g.customers, 0) / grouped;
  const orders = summary.frequency_method === 'invoices' ? 'different invoices' : 'rows, as the file has no invoice column';

  return (
    <section className="mt-10 space-y-6" aria-label="Results">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">
            {found === 0 ? 'No groups found' : `${found} ${found === 1 ? 'group' : 'groups'} found`}
          </h2>
          <p className="mt-1 text-soft">{title}</p>
        </div>
        <button className="button" onClick={() => downloadCsv(result)}>Download groups as CSV</button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Figure
          label="Customers in the file"
          value={whole(summary.total_customers)}
          note={`${date(summary.first_sale)} to ${date(summary.last_sale)}`}
        />
        <Figure label="Total revenue" value={short(summary.total_revenue)} note={whole(summary.total_revenue)} />
        <Figure
          label="Average spend"
          value={whole(summary.total_revenue / summary.total_customers)}
          note="per customer, whole file"
        />
        <Figure
          label="Quality score"
          value={score === null ? 'None' : score.toFixed(2)}
          note={score === null ? 'needs at least 2 groups' : qualityWord(score)}
        />
      </div>

      <p className="max-w-3xl text-soft">
        The quality score (silhouette) shows how well the groups are separated. Near 1, customers sit
        clearly inside their own group. Near 0, groups run into each other. Below 0, many customers may
        be in the wrong group.
        {groups.some((g) => g.cluster === -1) && score !== null && ' Customers not in any group are not scored.'}
      </p>

      {summary.left_out_customers > 0 && (
        <p className="max-w-3xl border-l-2 border-coral pl-4">
          <strong className="text-coral">
            {whole(summary.left_out_customers)} customers were left out of the groups
          </strong>{' '}
          because their figures are far outside the usual range. They bring in{' '}
          {percent(summary.left_out_revenue / summary.total_revenue)} of the revenue, so look at them
          separately. The CSV lists them.
        </p>
      )}
      {found > 8 && (
        <p className="max-w-3xl text-soft">
          {found} groups are hard to act on. Try a larger neighbour distance to get fewer.
        </p>
      )}

      <div className="panel">
        <h3 className="text-lg font-bold">Where each customer sits</h3>
        <p className="mt-1 text-sm text-small">
          Each dot is one customer. Drag to turn the chart. Numbers mark the average of each group.
        </p>
        <ul className="mt-4 flex max-h-40 flex-wrap gap-x-5 gap-y-2 overflow-y-auto text-sm text-soft">
          {groups.map((group) => (
            <li key={group.cluster} className="flex items-center gap-2">
              <GroupBadge cluster={group.cluster} />
              {group.name}
            </li>
          ))}
        </ul>
        <GroupChart groups={groups} records={result.rfm_data} />
      </div>

      <div className="panel">
        <h3 className="text-lg font-bold">What each group looks like</h3>
        <p className="mb-2 mt-1 text-sm text-small">
          Days, orders and spend are averages per customer. Names compare each group with the average
          grouped customer: {whole(average('avg_recency'))} days, {average('avg_frequency').toFixed(1)} orders,
          spend {whole(average('avg_spend'))}.
        </p>
        <GroupTable groups={groups} />
      </div>

      <p className="max-w-3xl text-sm text-small">
        Revenue is {summary.revenue_method.replace(' x ', ' × ')}, in the currency of the file, before
        returns. Orders are counted as {orders}. Days are counted back from the day after the last sale in
        the file.
      </p>
    </section>
  );
}
