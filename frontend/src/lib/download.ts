import type { Group } from './types';

/** Saves the customers of these groups as a CSV that opens in Excel. */
export function downloadGroups(groups: Group[], name: string) {
  // A leading = + - or @ would run as a formula in Excel, so such IDs get a quote mark in front
  const safe = (value: string) => `"${(/^[=+\-@]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;
  const rows = groups.flatMap((g) =>
    g.members.map((c) => [safe(c.CustomerID), c.Recency, c.Frequency, c.Monetary.toFixed(2), safe(g.name)].join(',')),
  );
  const csv = `\ufeff${['CustomerID,DaysSinceLastOrder,Orders,Spend,Group', ...rows].join('\n')}\n`;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
