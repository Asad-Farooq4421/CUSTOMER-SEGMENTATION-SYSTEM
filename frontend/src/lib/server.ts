// Optional: let the Python version in backend/ do the grouping. Set NEXT_PUBLIC_API_URL to switch it on.

import { arrange } from './segment';
import type { Customer, Result, Settings } from './types';

const ADDRESS = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '').replace(/\/api$/, '');
const NAMES = { kmeans: 'K-Means Clustering', hierarchical: 'Agglomerative Clustering', dbscan: 'DBSCAN Clustering' };

export const hasServer = Boolean(ADDRESS);

export async function segmentOnServer(file: File, settings: Settings): Promise<Result> {
  const form = new FormData();
  form.append('file', file);
  form.append('algorithm', NAMES[settings.method]);
  form.append('n_clusters', String(settings.groups));
  form.append('eps', String(settings.distance));
  form.append('min_samples', String(settings.crowd));
  const response = await fetch(`${ADDRESS}/api/segment`, { method: 'POST', body: form }).catch(() => {
    throw new Error('Could not reach the server. Check that it is running, then try again.');
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.rfm_data) {
    throw new Error(typeof body?.detail === 'string' ? body.detail : `The server could not process this file (error ${response.status}).`);
  }
  const rows = body.rfm_data as (Customer & { Cluster: number })[];
  return arrange(rows, rows.map((r) => r.Cluster), body.left_out_data, body.quality_score);
}
