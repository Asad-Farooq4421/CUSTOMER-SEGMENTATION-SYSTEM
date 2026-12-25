// Reads a CSV of sales and measures each customer. The same rules as backend/app/core/rfm_pipeline.py.

import type { Customer, Shop } from './types';

const DAY = 86_400_000;

/** Calls onRow for each row of a CSV. Copes with quotes, commas inside quotes and Windows line ends. */
function eachRow(text: string, onRow: (cells: string[]) => void) {
  let cells: string[] = [];
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  while (i < text.length) {
    let cell: string;
    if (text[i] === '"') {
      let end = i + 1;
      while (end < text.length && (text[end] !== '"' || text[end + 1] === '"')) end += text[end] === '"' ? 2 : 1;
      cell = text.slice(i + 1, end).replace(/""/g, '"');
      i = end + 1;
    } else {
      let end = i;
      while (end < text.length && text[end] !== ',' && text[end] !== '\n' && text[end] !== '\r') end++;
      cell = text.slice(i, end);
      i = end;
    }
    cells.push(cell);
    if (text[i] === ',') {
      i++;
      if (i === text.length) cells.push('');
      continue;
    }
    if (text[i] === '\r') i++;
    if (text[i] === '\n') i++;
    if (cells.length > 1 || cells[0]) onRow(cells);
    cells = [];
  }
}

/** 2011-12-09 08:26 or 12/9/2011 8:26. Dates with slashes are read month first, as pandas does. */
function readDate(text: string): number {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(text);
  const slash = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(text);
  const p = iso ?? slash;
  if (!p) return NaN;
  let [year, month, day] = iso ? [+p[1], +p[2], +p[3]] : [+p[3], +p[1], +p[2]];
  if (!iso && month > 12) [month, day] = [day, month];
  if (month < 1 || month > 12 || day < 1 || day > 31) return NaN;
  return Date.UTC(year, month - 1, day, +(p[4] ?? 0), +(p[5] ?? 0), +(p[6] ?? 0));
}

const numberIn = (text: string | undefined) => (text?.trim() ? Number(text) : NaN);

export async function readSales(file: File): Promise<Shop> {
  const text = await file.text();
  let columns: Record<'customer' | 'date' | 'total' | 'price' | 'quantity' | 'invoice', number> | null = null;
  let revenueMethod = '';
  let first = Infinity;
  let last = -Infinity;
  const found = new Map<string, { last: number; spend: number; rows: number; invoices: Set<string> }>();

  eachRow(text, (cells) => {
    if (!columns) {
      const plain = cells.map((c) => c.toLowerCase().replace(/[^a-z]/g, ''));
      const find = (...names: string[]) => names.map((n) => plain.lastIndexOf(n)).find((n) => n >= 0) ?? -1;
      columns = {
        customer: find('customerid'),
        date: find('transactiondate', 'invoicedate'),
        total: find('totalamount'),
        price: find('transactionamount', 'unitprice', 'price'),
        quantity: find('quantity'),
        invoice: find('invoice', 'invoiceno', 'invoiceid'),
      };
      const missing = [
        columns.customer < 0 && 'CustomerID',
        columns.date < 0 && 'TransactionDate',
        columns.total < 0 && columns.price < 0 && 'TransactionAmount',
      ].filter(Boolean);
      if (missing.length) throw new Error(`The file has no column for: ${missing.join(', ')}. Add or rename the column and try again.`);
      const amount = columns.total >= 0 ? columns.total : columns.price;
      revenueMethod = cells[amount] + (columns.total < 0 && columns.quantity >= 0 ? ` × ${cells[columns.quantity]}` : '');
      return;
    }
    const id = (cells[columns.customer] ?? '').trim().replace(/\.0$/, '');
    const when = readDate((cells[columns.date] ?? '').trim());
    const asked = columns.quantity >= 0 ? numberIn(cells[columns.quantity]) : 1;
    const quantity = Number.isNaN(asked) ? 1 : asked;
    const worth = columns.total >= 0 ? numberIn(cells[columns.total]) : numberIn(cells[columns.price]) * quantity;
    if (!id || Number.isNaN(when) || !(quantity > 0) || !(worth > 0) || worth === Infinity) return;

    first = Math.min(first, when);
    last = Math.max(last, when);
    let c = found.get(id);
    if (!c) found.set(id, (c = { last: when, spend: 0, rows: 0, invoices: new Set() }));
    c.last = Math.max(c.last, when);
    c.spend += worth;
    c.rows++;
    if (columns.invoice >= 0) c.invoices.add(cells[columns.invoice] ?? '');
  });

  if (!columns) throw new Error('This file is empty.');
  if (!found.size) throw new Error('No usable sales were found. Each row needs a customer, a date and an amount above zero.');
  const byInvoice = (columns as { invoice: number }).invoice >= 0;
  const customers: Customer[] = [...found].map(([CustomerID, c]) => ({
    CustomerID,
    Recency: Math.floor((last + DAY - c.last) / DAY),
    Frequency: byInvoice ? c.invoices.size : c.rows,
    Monetary: c.spend,
  }));
  return {
    name: file.name,
    file,
    customers,
    summary: {
      total_customers: customers.length,
      total_revenue: customers.reduce((sum, c) => sum + c.Monetary, 0),
      first_sale: new Date(first).toISOString().slice(0, 10),
      last_sale: new Date(last).toISOString().slice(0, 10),
      revenue_method: revenueMethod,
      frequency_method: byInvoice ? 'invoices' : 'rows',
    },
  };
}
