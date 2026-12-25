'use client';

import { FormEvent, useState } from 'react';
import Results from '../components/Results';
import { groupCustomers, Result, Settings } from '../lib/api';

// The value is what the API expects.
const METHODS = [
  { value: 'K-Means Clustering', name: 'K-means', help: 'Puts each customer with the nearest group centre. A good first choice.' },
  { value: 'Agglomerative Clustering', name: 'Hierarchical', help: 'Starts with single customers and keeps joining the most similar ones.' },
  { value: 'DBSCAN Clustering', name: 'DBSCAN', help: 'Finds crowded areas and decides the number of groups itself.' },
];

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [settings, setSettings] = useState<Settings>({
    algorithm: METHODS[0].value, clusters: 4, eps: 0.5, minSamples: 5,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ data: Result; title: string } | null>(null);

  const method = METHODS.find((m) => m.value === settings.algorithm)!;
  const isDbscan = method.name === 'DBSCAN';
  const change = (update: Partial<Settings>) => setSettings({ ...settings, ...update });

  async function run(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setError('Choose a sales file first.');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await groupCustomers(file, settings);
      setResult({ data, title: `${file.name}, grouped with ${method.name}` });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Customer segmentation</h1>
      <p className="mt-3 max-w-2xl text-lg text-soft">
        Group customers by how recently they bought, how often they order and how much they spend.
      </p>

      <form onSubmit={run} className="panel mt-8">
        <div className="grid gap-8 lg:grid-cols-3">
          <div>
            <label htmlFor="file" className="font-bold">1. Choose a sales file</label>
            <input
              id="file"
              type="file"
              accept=".csv"
              onChange={(e) => { setFile(e.target.files?.[0] ?? null); setError(''); }}
              className="field text-sm file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-raised file:px-4 file:py-1 file:text-ink"
            />
            <p className="mt-2 text-sm text-small">
              A CSV with CustomerID, TransactionDate and TransactionAmount (price of one item). Quantity
              and Invoice are used if present.
            </p>
          </div>

          <div>
            <label htmlFor="method" className="font-bold">2. Choose a method</label>
            <select
              id="method"
              value={settings.algorithm}
              onChange={(e) => change({ algorithm: e.target.value })}
              className="field"
            >
              {METHODS.map((m) => <option key={m.value} value={m.value}>{m.name}</option>)}
            </select>
            <p className="mt-2 text-sm text-small">{method.help}</p>
          </div>

          {isDbscan ? (
            <fieldset>
              <legend className="font-bold">3. Set how close is close</legend>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm text-soft">
                  Neighbour distance
                  <input
                    type="number" min="0.1" max="5" step="0.1" required value={settings.eps || ''}
                    onChange={(e) => change({ eps: Number(e.target.value) })}
                    className="field"
                  />
                </label>
                <label className="text-sm text-soft">
                  Smallest crowd
                  <input
                    type="number" min="2" max="50" required value={settings.minSamples || ''}
                    onChange={(e) => change({ minSamples: Number(e.target.value) })}
                    className="field"
                  />
                </label>
              </div>
              <p className="mt-2 text-sm text-small">
                A larger distance gives fewer, bigger groups. Customers far from any crowd stay ungrouped.
              </p>
            </fieldset>
          ) : (
            <div>
              <label htmlFor="clusters" className="font-bold">3. Number of groups: {settings.clusters}</label>
              <input
                id="clusters" type="range" min="2" max="8" value={settings.clusters}
                onChange={(e) => change({ clusters: Number(e.target.value) })}
                className="mt-5 w-full accent-blue"
              />
              <div className="mt-1 flex justify-between text-sm text-small"><span>2</span><span>8</span></div>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-blue px-6 py-3 font-bold text-deep hover:bg-ink disabled:cursor-wait disabled:bg-raised disabled:text-soft"
          >
            {loading ? 'Grouping customers...' : 'Group customers'}
          </button>
          <p role="status" className="text-sm text-soft">
            {loading && 'Large files take longer. If the server was asleep, the first run can take a minute or more.'}
          </p>
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-coral bg-deep px-4 py-3">{error}</p>
        )}
      </form>

      {result && <Results result={result.data} title={result.title} />}
    </main>
  );
}
