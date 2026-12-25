// Turns measured customers into named groups.

import { dbscan, hierarchical, kMeans, quality, type Points } from './methods';
import { type Averages, describe, tellApart } from './names';
import type { Customer, Group, Result, Settings } from './types';

const COLOURS = ['#e58ba6', '#b79bea', '#7fcbc0', '#8db8ee', '#dca07a', '#a6cf85', '#e4a3e0', '#c9c28a'];
const GOLD = '#e8be62';
const GREY = '#a593ae';
const MEASURES = ['Recency', 'Frequency', 'Monetary'] as const;
export const SLOW_LIMIT = 6000;

const mean = (list: Customer[], m: (typeof MEASURES)[number]) => list.reduce((sum, c) => sum + c[m], 0) / list.length;
const averages = (list: Customer[]): Averages => ({
  recency: mean(list, 'Recency'),
  frequency: mean(list, 'Frequency'),
  spend: mean(list, 'Monetary'),
});

function quantile(sorted: number[], q: number) {
  const at = (sorted.length - 1) * q;
  const low = Math.floor(at);
  return sorted[low] + (at - low) * ((sorted[low + 1] ?? sorted[low]) - sorted[low]);
}

/**
 * Customers far outside the usual range would pull the groups out of shape, so they are kept
 * apart. "Far" is more than 1.5 times the middle half's width beyond the middle half.
 */
export function keepApart(customers: Customer[]) {
  const ranges = MEASURES.map((m) => {
    const sorted = customers.map((c) => c[m]).sort((a, b) => a - b);
    const [q1, q3] = [quantile(sorted, 0.25), quantile(sorted, 0.75)];
    return [q1 - 1.5 * (q3 - q1), q3 + 1.5 * (q3 - q1)];
  });
  const usual = customers.filter((c) => MEASURES.every((m, i) => c[m] >= ranges[i][0] && c[m] <= ranges[i][1]));
  if (usual.length < 4) return { usual: customers, apart: [] };
  const inside = new Set(usual);
  return { usual, apart: customers.filter((c) => !inside.has(c)) };
}

const scaled = new WeakMap<Customer[], { usual: Customer[]; apart: Customer[]; points: Points }>();

/** Log and scale the three measures so that none of them drowns out the others. */
function preparePoints(customers: Customer[]) {
  const known = scaled.get(customers);
  if (known) return known;
  const { usual, apart } = keepApart(customers);
  const logs = MEASURES.map((m) => usual.map((c) => Math.log1p(c[m])));
  const scale = logs.map((l) => {
    const middle = l.reduce((a, b) => a + b, 0) / l.length;
    return [middle, Math.sqrt(l.reduce((a, b) => a + (b - middle) ** 2, 0) / l.length) || 1];
  });
  const points = usual.map((_, i) => Float64Array.from(logs, (l, m) => (l[i] - scale[m][0]) / scale[m][1]));
  const ready = { usual, apart, points };
  scaled.set(customers, ready);
  return ready;
}

export function segment(customers: Customer[], settings: Settings): Result {
  if (customers.length < 3) throw new Error('The file needs sales from at least 3 customers to form groups.');
  const { usual, apart, points } = preparePoints(customers);
  if (settings.method !== 'kmeans' && points.length > SLOW_LIMIT) {
    throw new Error(`This method is too slow in a browser for more than ${SLOW_LIMIT.toLocaleString('en')} customers. Choose K-means for this file.`);
  }
  const k = Math.max(2, Math.min(settings.groups, points.length));
  const labels =
    settings.method === 'dbscan' ? dbscan(points, settings.distance, settings.crowd)
    : settings.method === 'hierarchical' ? hierarchical(points, k)
    : kMeans(points, k);
  return arrange(usual, labels, apart, quality(points, labels));
}

/** Give every group its averages, name and colour. Also used for answers from the Python server. */
export function arrange(usual: Customer[], labels: number[], apart: Customer[], score: number | null): Result {
  const everyone = averages(usual);
  const make = (id: string, members: Customer[], kind: Group['kind'], rest: Pick<Group, 'name' | 'reason' | 'action' | 'colour'>): Group => ({
    id, kind, members, ...averages(members), revenue: members.reduce((sum, c) => sum + c.Monetary, 0), ...rest,
  });

  const byLabel = new Map<number, Customer[]>();
  usual.forEach((c, i) => byLabel.set(labels[i], [...(byLabel.get(labels[i]) ?? []), c]));
  const loose = byLabel.get(-1);
  byLabel.delete(-1);

  // Highest average spend first
  const found = [...byLabel.values()].sort((a, b) => mean(b, 'Monetary') - mean(a, 'Monetary'));
  const groups = found.map((members, i) =>
    make(`g${i}`, members, 'group', {
      colour: COLOURS[i % COLOURS.length],
      ...(found.length > 1
        ? describe(averages(members), everyone)
        : { name: 'One main group', reason: 'The method found only one group, so there is nothing to compare.', action: 'Change the settings to split customers into more groups.' }),
    }),
  );
  tellApart(groups);

  // Those kept apart are either far bigger buyers than the rest, or have not bought for a very long time
  const most = { orders: Math.max(...usual.map((c) => c.Frequency)), spend: Math.max(...usual.map((c) => c.Monetary)) };
  const biggest = apart.filter((c) => c.Frequency > most.orders || c.Monetary > most.spend);
  const gone = apart.filter((c) => !biggest.includes(c));
  const extra: Group[] = [];
  if (biggest.length) {
    extra.push(make('biggest', biggest, 'biggest', {
      name: 'Biggest customers',
      reason: 'Far more orders or spend than everyone else, so they are kept apart from the groups.',
      action: 'Look after them one by one. Losing a few would be felt.',
      colour: GOLD,
    }));
  }
  if (gone.length) {
    extra.push(make('gone', gone, 'gone', {
      name: 'Long gone',
      reason: 'Their last order was unusually long ago, so they are kept apart from the groups.',
      action: 'Try one last offer, then stop spending on them.',
      colour: GREY,
    }));
  }
  if (loose) {
    extra.push(make('loose', loose, 'loose', {
      name: 'Not in any group',
      reason: 'Too far from other customers to join a group.',
      action: 'Look at these one by one. They do not share a pattern.',
      colour: GREY,
    }));
  }
  return { groups: [...extra.filter((g) => g.kind === 'biggest'), ...groups, ...extra.filter((g) => g.kind !== 'biggest')], score };
}
