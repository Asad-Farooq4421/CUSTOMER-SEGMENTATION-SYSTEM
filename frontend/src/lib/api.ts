export interface CustomerRecord {
  CustomerID: string;
  Recency: number;
  Frequency: number;
  Monetary: number;
  Cluster: number;
}

export interface Group {
  cluster: number; // -1 means customers DBSCAN left ungrouped
  name: string;
  reason: string;
  action: string;
  customers: number;
  share: number;
  avg_recency: number;
  avg_frequency: number;
  avg_spend: number;
  total_spend: number;
}

export interface Summary {
  total_customers: number;
  total_revenue: number;
  total_orders: number;
  left_out_customers: number;
  left_out_revenue: number;
  first_sale: string;
  last_sale: string;
  revenue_method: string;
  frequency_method: 'invoices' | 'rows';
}

export interface Result {
  rfm_data: CustomerRecord[];
  left_out_data: Omit<CustomerRecord, 'Cluster'>[];
  groups: Group[];
  quality_score: number | null;
  summary: Summary;
}

export interface Settings {
  algorithm: string;
  clusters: number;
  eps: number;
  minSamples: number;
}

const DEFAULT_API = 'https://customer-segmentation-8wad.onrender.com';

/** Tidies common typing mistakes in NEXT_PUBLIC_API_URL and drops a trailing /api. */
function apiAddress(): string {
  let address = (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API)
    .replace(/[\[\]()"'`]/g, '')
    .trim()
    .replace(/^(https?)\/\//, '$1://');
  if (!/^https?:\/\//.test(address)) address = `https://${address}`;
  return address.replace(/\/+$/, '').replace(/\/api$/, '');
}

export async function groupCustomers(file: File, settings: Settings): Promise<Result> {
  const form = new FormData();
  form.append('file', file);
  form.append('algorithm', settings.algorithm);
  form.append('n_clusters', String(settings.clusters));
  form.append('eps', String(settings.eps));
  form.append('min_samples', String(settings.minSamples));

  let response: Response;
  try {
    response = await fetch(`${apiAddress()}/api/segment`, { method: 'POST', body: form });
  } catch {
    throw new Error('Could not reach the server. Check your connection, wait a minute and try again.');
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      typeof body?.detail === 'string'
        ? body.detail
        : `The server could not process this file (error ${response.status}). Try again in a minute.`
    );
  }
  if (!body?.groups) {
    throw new Error('The server is running an older version of this tool. Update the backend and try again.');
  }
  return body;
}
