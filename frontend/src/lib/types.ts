/** One customer, measured: days since the last order, number of orders, total spend. */
export interface Customer {
  CustomerID: string;
  Recency: number;
  Frequency: number;
  Monetary: number;
}

export interface Summary {
  total_customers: number;
  total_revenue: number;
  first_sale: string;
  last_sale: string;
  revenue_method: string; // which columns made up the revenue
  frequency_method: 'invoices' | 'rows'; // what counts as one order
}

export interface Shop {
  name: string;
  customers: Customer[];
  summary: Summary;
  file?: File; // only for files the visitor opened
}

export type Method = 'kmeans' | 'hierarchical' | 'dbscan';

export interface Settings {
  method: Method;
  groups: number;
  distance: number; // DBSCAN: how near counts as a neighbour
  crowd: number; // DBSCAN: how many neighbours make a crowd
}

export interface Group {
  id: string;
  name: string;
  reason: string;
  action: string;
  colour: string;
  members: Customer[];
  recency: number; // averages
  frequency: number;
  spend: number;
  revenue: number; // everything its members spent
  kind: 'group' | 'biggest' | 'gone' | 'loose';
}

export interface Result {
  groups: Group[]; // the groups found, then the customers kept apart
  score: number | null;
}
