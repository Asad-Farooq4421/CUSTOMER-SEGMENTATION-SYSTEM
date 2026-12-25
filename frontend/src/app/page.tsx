'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Compare from '../components/Compare';
import Flow from '../components/Flow';
import GroupDetail from '../components/GroupDetail';
import Space from '../components/Space';
import { downloadGroups } from '../lib/download';
import { day, percent, plural, whole } from '../lib/format';
import { readSales } from '../lib/sales';
import { segment } from '../lib/segment';
import { hasServer, segmentOnServer } from '../lib/server';
import type { Method, Result, Settings, Shop } from '../lib/types';

const METHODS: { id: Method; name: string; help: string }[] = [
  { id: 'kmeans', name: 'K-means', help: 'Puts each customer with the nearest group centre. A good first choice.' },
  { id: 'hierarchical', name: 'Hierarchical', help: 'Starts with single customers and keeps joining the most similar ones.' },
  { id: 'dbscan', name: 'DBSCAN', help: 'Finds crowded areas and decides the number of groups itself.' },
];

async function loadSample(): Promise<Shop> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/sample.json`);
  if (!response.ok) throw new Error('The sample could not be loaded. Refresh the page, or open your own file.');
  const { name, summary, customers } = await response.json();
  return {
    name,
    summary,
    customers: customers.map(([CustomerID, Recency, Frequency, Monetary]: [string, number, number, number]) => ({ CustomerID, Recency, Frequency, Monetary })),
  };
}

function scoreWords(score: number | null) {
  if (score === null) return 'needs at least two groups';
  return score >= 0.5 ? 'clear groups' : score >= 0.25 ? 'some overlap between groups' : 'weak split, groups run into each other';
}

export default function Home() {
  const [shop, setShop] = useState<Shop | null>(null);
  const [settings, setSettings] = useState<Settings>({ method: 'kmeans', groups: 4, distance: 0.5, crowd: 5 });
  const [result, setResult] = useState<Result | null>(null);
  const [picked, setPicked] = useState('biggest');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const change = (update: Partial<Settings>) => setSettings((s) => ({ ...s, ...update }));

  async function open(load: () => Promise<Shop>) {
    setBusy(true);
    setError('');
    await new Promise((done) => setTimeout(done, 30)); // lets "Working" appear before a large file blocks the page
    try {
      const next = await load();
      if (next.customers.length < 3) throw new Error('The file needs sales from at least 3 customers to form groups.');
      setResult(null);
      setSearch('');
      setPicked('biggest');
      setShop(next);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  useEffect(() => {
    open(loadSample);
  }, []);

  // Group again whenever the file or a setting changes
  useEffect(() => {
    if (!shop) return;
    let current = true;
    setBusy(true);
    const timer = setTimeout(async () => {
      try {
        const next = hasServer && shop.file ? await segmentOnServer(shop.file, settings) : segment(shop.customers, settings);
        if (!current) return;
        setResult(next);
        setError('');
      } catch (e) {
        if (current) setError((e as Error).message);
      }
      if (current) setBusy(false);
    }, 60);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [shop, settings]);

  const groups = result?.groups ?? [];
  const wanted = search.trim();
  const holder = useMemo(() => (wanted ? groups.find((g) => g.members.some((c) => c.CustomerID === wanted)) : undefined), [wanted, groups]);
  const selected = holder ?? groups.find((g) => g.id === picked) ?? groups[0];
  const pick = (id: string) => {
    setSearch('');
    setPicked(id);
  };
  const method = METHODS.find((m) => m.id === settings.method)!;
  const people = shop?.summary.total_customers ?? 0;
  const money = shop?.summary.total_revenue ?? 0;
  const star = groups.length ? groups.reduce((a, b) => (b.revenue / b.members.length > a.revenue / a.members.length ? b : a)) : null;

  return (
    <>
      <header>
        <p className="name">Customer groups</p>
        <div className="actions">
          {shop?.file && <button className="button" onClick={() => open(loadSample)}>Back to the sample</button>}
          <button className="button main" onClick={() => fileInput.current?.click()}>Open your sales file</button>
          <input
            ref={fileInput}
            type="file"
            accept=".csv,text/csv"
            aria-label="Sales file (CSV)"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) open(() => readSales(file));
            }}
          />
        </div>
      </header>

      <main>
        {error && <p className="error" role="alert">{error}</p>}
        {!shop && !error && <p className="loading" role="status">Loading the sample...</p>}

        {shop && star && selected && result && (
          <>
            <div className="hero">
              <h1>
                {plural(star.members.length, 'customer')} out of {whole(people)} {star.members.length === 1 ? 'brings' : 'bring'} in {percent(star.revenue / money)} of the revenue
              </h1>
              <p>
                {shop.name}, {day(shop.summary.first_sale)} to {day(shop.summary.last_sale)}. Customers are grouped by how recently they
                bought, how often they order and how much they spend.
              </p>
            </div>

            <Flow groups={groups} selected={selected.id} onSelect={pick} />

            <form className="settings" onSubmit={(e) => e.preventDefault()}>
              <fieldset>
                <legend>Method</legend>
                {METHODS.map((m) => (
                  <label key={m.id} className="choice">
                    <input type="radio" name="method" checked={settings.method === m.id} onChange={() => change({ method: m.id })} />
                    <span>{m.name}</span>
                  </label>
                ))}
              </fieldset>
              {settings.method === 'dbscan' ? (
                <>
                  <label className="slide">
                    Neighbour distance: {settings.distance.toFixed(2)}
                    <input type="range" min="0.1" max="1.5" step="0.05" value={settings.distance} onChange={(e) => change({ distance: Number(e.target.value) })} />
                  </label>
                  <label className="slide">
                    Smallest crowd: {settings.crowd}
                    <input type="range" min="2" max="30" value={settings.crowd} onChange={(e) => change({ crowd: Number(e.target.value) })} />
                  </label>
                </>
              ) : (
                <label className="slide">
                  Number of groups: {settings.groups}
                  <input type="range" min="2" max="8" value={settings.groups} onChange={(e) => change({ groups: Number(e.target.value) })} />
                </label>
              )}
              <p className="help">{method.help}</p>
              <p className="score" role="status">
                {busy ? 'Working...' : <>Quality score {result.score === null ? 'not available' : result.score.toFixed(2)}, {scoreWords(result.score)}</>}
              </p>
            </form>

            <div className="columns">
              <section className="list" aria-label="Groups">
                <label className="search">
                  Find a customer
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Customer ID, such as ${shop.customers[0].CustomerID}`} />
                </label>
                {wanted && !holder && <p className="none" role="status">No customer has the ID {wanted}.</p>}
                <ul>
                  {groups.map((g) => (
                    <li key={g.id}>
                      <button aria-pressed={g.id === selected.id} onClick={() => pick(g.id)}>
                        <i style={{ background: g.colour }} />
                        <span className="who">{g.name}</span>
                        <span className="count">{whole(g.members.length)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <button className="button" onClick={() => downloadGroups(groups, 'customer groups')}>Download all groups</button>
              </section>
              <GroupDetail group={selected} shop={shop} found={holder ? wanted : ''} />
            </div>

            {groups.length > 1 && <Compare groups={groups} people={people} money={money} />}
            <Space groups={groups} selected={selected.id} />

            <section className="notes">
              <h2>How it works</h2>
              <p>
                Each customer gets three numbers: days since the last order, number of orders and total spend. Customers far outside the
                usual range are kept apart first, because a few very large buyers would pull every group towards them. The rest are
                grouped, and each group is named by comparing its averages with everyone in the groups.
              </p>
              <p>
                The quality score (silhouette) says how well the groups are separated. Near 1 is clear. Near 0 means they run into each other.
              </p>
              <p>
                Revenue is {shop.summary.revenue_method}, in the currency of the file. Returns are left out, not subtracted.{!shop.file && ' In the sample, customer 16446 sent back an order worth 168,470, so that figure is too high.'} Orders are counted
                as {shop.summary.frequency_method === 'invoices' ? 'different invoices' : 'rows, because the file has no invoice column'}. Days are
                counted back from the day after the last sale.
              </p>
              <h3>Using your own file</h3>
              <p>
                Save it as a CSV with the columns CustomerID, TransactionDate and TransactionAmount (the price of one item). Quantity and
                Invoice are used if they are there. Dates such as 03/04/2011 are read month first.{' '}
                {hasServer ? 'The file is sent to the server of this app to be grouped.' : 'The file stays on your computer. Nothing is uploaded.'}
              </p>
            </section>
          </>
        )}
      </main>
    </>
  );
}
