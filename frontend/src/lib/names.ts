// Names each group from its own averages. The same rules as backend/app/core/group_names.py.

type Level = 'high' | 'low' | 'average';
export type Averages = { recency: number; frequency: number; spend: number };

/** At least 25% above the average is high, at least 20% below is low. */
function level(value: number, average: number): Level {
  const ratio = value / average;
  return ratio >= 1.25 ? 'high' : ratio <= 0.8 ? 'low' : 'average';
}

export function describe(group: Averages, everyone: Averages) {
  const r = level(group.recency, everyone.recency); // low means they bought recently
  const f = level(group.frequency, everyone.frequency);
  const s = level(group.spend, everyone.spend);
  return { name: nameFor(r, f, s), reason: reasonFor(r, f, s), action: actionFor(r, f, s) };
}

function nameFor(r: Level, f: Level, s: Level) {
  if (r === 'low' && f === 'high' && s === 'high') return 'Best customers';
  if (r === 'average' && f === 'average' && s === 'average') return 'Average customers';
  const words = [
    { low: 'recent', high: 'lapsed', average: '' }[r],
    { low: 'occasional', high: 'frequent', average: '' }[f],
    { low: 'small spenders', high: 'big spenders', average: 'customers' }[s],
  ].filter(Boolean).join(' ');
  return words[0].toUpperCase() + words.slice(1);
}

function reasonFor(r: Level, f: Level, s: Level) {
  return [
    { low: 'Bought more recently', high: 'Bought longer ago', average: 'Bought about as recently' }[r],
    { low: 'ordered less often', high: 'ordered more often', average: 'ordered about as often' }[f],
    { low: 'spent less', high: 'spent more', average: 'spent about the same' }[s],
  ].join(', ').replace(/, ([^,]*)$/, ' and $1') + ' than average.';
}

function actionFor(r: Level, f: Level, s: Level) {
  if (r === 'high') {
    if (f === 'high' || s === 'high') return 'Contact them personally to win them back.';
    return s === 'low' ? 'Send a low-cost reminder. Do not spend much here.' : 'Remind them with products they bought before.';
  }
  if (f === 'high' && s === 'high') return 'Reward them with early access or a loyalty perk.';
  if (s === 'high') return 'Follow up soon to encourage the next order.';
  if (f === 'high') return 'Suggest related products to raise order size.';
  if (r === 'low') return 'Send an offer for the next order while they remember you.';
  return 'Keep in touch with regular offers.';
}

const APART = {
  recency: ['older orders', 'newest orders', 'days since last order'],
  frequency: ['most orders', 'fewest orders', 'number of orders'],
  spend: ['highest spend', 'lowest spend', 'spend'],
} as const;

/** When groups share a name, add the measure on which they differ the most. */
export function tellApart(groups: ({ name: string } & Averages)[]) {
  for (const name of new Set(groups.map((g) => g.name))) {
    const same = groups.filter((g) => g.name === name);
    if (same.length < 2) continue;
    const spread = (m: keyof Averages) => Math.max(...same.map((g) => g[m])) / Math.min(...same.map((g) => g[m]));
    const measure = (Object.keys(APART) as (keyof Averages)[]).reduce((a, b) => (spread(b) > spread(a) ? b : a));
    const [most, least, ranked] = APART[measure];
    same.sort((a, b) => b[measure] - a[measure]);
    same.forEach((g, i) => {
      const detail = same.length > 3 ? `${i + 1} of ${same.length} by ${ranked}` : i === 0 ? most : i === same.length - 1 ? least : 'in between';
      g.name += ` (${detail})`;
    });
  }
}
