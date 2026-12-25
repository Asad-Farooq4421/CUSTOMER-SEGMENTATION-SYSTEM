# Customer segmentation

Upload a CSV of sales and get customers sorted into groups by how recently they bought (recency), how
often they order (frequency) and how much they spend. Each group gets a name, its averages and a
suggested action.

Backend: FastAPI, pandas, scikit-learn. Frontend: Next.js, Tailwind, Plotly.

## Run it

You need Python 3.10 to 3.12 (for the pinned versions in `requirements.txt`) and Node.js 18 or newer.

```bash
# Terminal 1
pip install -r requirements.txt
cd backend
uvicorn app.main:app --reload --port 8000

# Terminal 2
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev
```

On Windows PowerShell, run `$env:NEXT_PUBLIC_API_URL="http://localhost:8000"` before `npm run dev`.
Without this setting the frontend uses the hosted backend.

Open http://localhost:3000 and choose `backend/data/raw_transactions.csv`.

## The file

| Needed | Accepted names (spaces, underscores and capitals do not matter) |
| --- | --- |
| Customer | CustomerID |
| Date | TransactionDate, InvoiceDate |
| Money | TransactionAmount, UnitPrice, Price (one item), or TotalAmount (the whole row) |

Quantity and Invoice (or InvoiceNo, Invoice ID) are optional. If the file has TotalAmount, it is used as it is.
Any other amount is treated as the price of one item and multiplied by Quantity when that column exists.

`backend/generate_sample_data.py` writes a made-up file, `sample_transactions.csv`, for testing.

## How it works

1. **Clean.** Rows without a customer or date, returns (negative quantity) and free items are dropped.
2. **Measure.** For each customer: days since the last order, number of different invoices (rows, if there is
   no invoice column) and total spend.
3. **Set aside unusual customers.** Anyone more than 1.5 interquartile ranges outside the middle half on any
   measure is left out of the grouping. The screen says how many and what share of revenue they bring in.
4. **Group.** Values are log-transformed and scaled, then grouped with K-means, hierarchical clustering or
   DBSCAN.
5. **Score.** The silhouette score (-1 to 1) shows how well separated the groups are.
6. **Name.** Each group's averages are compared with the average grouped customer. At least 25% above counts
   as high, at least 20% below as low. The rules are in `backend/app/core/group_names.py`.

## Result on the included file

4,338 customers, 1 December 2010 to 9 December 2011. Revenue before returns is 8,911,426. K-means scores
0.41 with 2 groups and 0.32 with 4, so the groups overlap.

## Limits

- In the included file 628 customers are set aside as unusual, and they bring in 63% of revenue. The groups
  describe the other 3,710.
- Returns are ignored, not subtracted. In the included file they add up to about 611,000.
- The included file has 5,225 fully repeated rows. They are counted, since they may be real sales.
- Dates such as 03/04/2011 are read month first.
- Group names and actions are simple rules, not predictions.

## API

`POST /api/segment` takes form fields `file`, `algorithm` (`K-Means Clustering`, `Agglomerative Clustering`
or `DBSCAN Clustering`), `n_clusters`, `eps` and `min_samples`. It returns `rfm_data`, `scatter_data`,
`groups`, `summary`, `quality_score` and `left_out_data`. Interactive docs are at `/docs`.
