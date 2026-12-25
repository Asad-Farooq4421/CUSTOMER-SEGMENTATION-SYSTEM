// The three ways of grouping points. Each takes points and returns a group number per point.

export type Points = Float64Array[]; // one array of 3 numbers per customer

const gap = (a: Float64Array, b: Float64Array) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/** The same "random" numbers every time, so the same file always gives the same groups. */
function repeatable(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** K-means: put each point with the nearest centre, move the centres, repeat. The best of 10 starts wins. */
export function kMeans(points: Points, k: number): number[] {
  const random = repeatable(42);
  let best: number[] = [];
  let bestSpread = Infinity;
  for (let start = 0; start < 10; start++) {
    // Spread the first centres out: far away points are more likely to be picked (k-means++)
    const centres = [points[Math.floor(random() * points.length)]];
    const nearest = points.map((p) => gap(p, centres[0]));
    while (centres.length < k) {
      let pick = random() * nearest.reduce((a, b) => a + b, 0);
      let i = 0;
      while (i < points.length - 1 && (pick -= nearest[i]) > 0) i++;
      centres.push(points[i]);
      points.forEach((p, n) => (nearest[n] = Math.min(nearest[n], gap(p, points[i]))));
    }

    const labels = new Array<number>(points.length).fill(-1);
    for (let round = 0; round < 300; round++) {
      let moved = false;
      const sums = centres.map(() => [0, 0, 0, 0]);
      points.forEach((p, n) => {
        let to = 0;
        for (let c = 1; c < k; c++) if (gap(p, centres[c]) < gap(p, centres[to])) to = c;
        if (labels[n] !== to) moved = true;
        labels[n] = to;
        const s = sums[to];
        s[0] += p[0];
        s[1] += p[1];
        s[2] += p[2];
        s[3]++;
      });
      if (!moved) break;
      sums.forEach((s, c) => {
        if (s[3]) centres[c] = Float64Array.of(s[0] / s[3], s[1] / s[3], s[2] / s[3]);
      });
    }
    const spread = points.reduce((sum, p, n) => sum + gap(p, centres[labels[n]]), 0);
    if (spread < bestSpread) [best, bestSpread] = [labels, spread];
  }
  return best;
}

type Merge = [a: number, b: number, height: number];
const known = new WeakMap<Points, Merge[]>();

/** Hierarchical (Ward): start with single points and keep joining the pair that adds the least spread. */
export function hierarchical(points: Points, k: number): number[] {
  const n = points.length;
  let merges = known.get(points);
  if (!merges) {
    merges = [];
    const at = (i: number, j: number) => (i > j ? (i * (i - 1)) / 2 + j : (j * (j - 1)) / 2 + i);
    const d = new Float32Array((n * (n - 1)) / 2);
    for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) d[at(i, j)] = gap(points[i], points[j]);
    const size = new Array<number>(n).fill(1); // 0 once a point has been joined to another
    const chain: number[] = [];
    while (merges.length < n - 1) {
      if (!chain.length) chain.push(size.findIndex((s) => s > 0));
      const a = chain[chain.length - 1];
      const before = chain[chain.length - 2] ?? -1;
      let b = before;
      let low = before >= 0 ? d[at(a, before)] : Infinity;
      for (let i = 0; i < n; i++) if (size[i] && i !== a && d[at(a, i)] < low) [b, low] = [i, d[at(a, i)]];
      if (b !== before) {
        chain.push(b);
        continue;
      }
      // a and b are each other's nearest, so join them. b stands for both from now on
      chain.length -= 2;
      merges.push([a, b, low]);
      for (let i = 0; i < n; i++) {
        if (!size[i] || i === a || i === b) continue;
        d[at(b, i)] = ((size[a] + size[i]) * d[at(a, i)] + (size[b] + size[i]) * d[at(b, i)] - size[i] * low) / (size[a] + size[b] + size[i]);
      }
      size[b] += size[a];
      size[a] = 0;
    }
    merges.sort((x, y) => x[2] - y[2]);
    known.set(points, merges);
  }

  const parent = points.map((_, i) => i);
  const top = (i: number): number => (parent[i] === i ? i : (parent[i] = top(parent[i])));
  for (const [a, b] of merges.slice(0, n - k)) parent[top(a)] = top(b);
  const numbers = new Map<number, number>();
  return points.map((_, i) => {
    const t = top(i);
    if (!numbers.has(t)) numbers.set(t, numbers.size);
    return numbers.get(t)!;
  });
}

/** DBSCAN: grow groups out of crowded areas. Points far from any crowd get -1. */
export function dbscan(points: Points, distance: number, crowd: number): number[] {
  const limit = distance * distance;
  const neighbours = points.map((p) => {
    const near: number[] = [];
    for (let i = 0; i < points.length; i++) if (gap(p, points[i]) <= limit) near.push(i);
    return near;
  });
  const labels = new Array<number>(points.length).fill(-1);
  let group = 0;
  for (let start = 0; start < points.length; start++) {
    if (labels[start] !== -1 || neighbours[start].length < crowd) continue;
    const queue = [start];
    while (queue.length) {
      const i = queue.pop()!;
      if (labels[i] !== -1) continue;
      labels[i] = group;
      if (neighbours[i].length >= crowd) for (const j of neighbours[i]) if (labels[j] === -1) queue.push(j);
    }
    group++;
  }
  return labels;
}

/** Silhouette: are points closer to their own group than to the next one? Near 1 is clear, near 0 overlaps. */
export function quality(points: Points, labels: number[]): number | null {
  const inside = points.map((_, i) => i).filter((i) => labels[i] >= 0);
  const sizes = new Map<number, number>();
  inside.forEach((i) => sizes.set(labels[i], (sizes.get(labels[i]) ?? 0) + 1));
  const groups = Math.max(-1, ...sizes.keys()) + 1;
  if (sizes.size < 2 || sizes.size >= inside.length) return null;
  // Beyond 6,000 customers, check an even sample of them against everyone
  const step = Math.max(1, Math.ceil(inside.length / 6000));
  let total = 0;
  let checked = 0;
  for (let n = 0; n < inside.length; n += step) {
    const i = inside[n];
    const sums = new Float64Array(groups);
    for (const j of inside) sums[labels[j]] += Math.sqrt(gap(points[i], points[j]));
    const own = sizes.get(labels[i])!;
    checked++;
    if (own < 2) continue;
    const near = sums[labels[i]] / (own - 1);
    let next = Infinity;
    for (const [g, size] of sizes) if (g !== labels[i]) next = Math.min(next, sums[g] / size);
    total += (next - near) / Math.max(near, next);
  }
  return total / checked;
}
