# Customer segmentation

Open a CSV of sales and see which customers matter most. Customers are sorted into groups by how recently
they bought (recency), how often they order (frequency) and how much they spend (monetary).

- The first picture shows each group's share of customers next to its share of revenue.
- Pick a group to see its averages, a suggested action and its top spenders.
- Compare two groups side by side, or turn all customers around in 3D.
- Search for one customer, and download any group as a CSV.
- Switch between K-means, hierarchical clustering and DBSCAN, and change the number of groups.

The website works by itself in the browser, so an opened file is never uploaded. The same steps are also
written in Python with a small API, in `backend/`.

## Run the website

You need Node.js 20.9 or newer.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. A sample is already loaded. `npm run build` writes plain files to `frontend/out`
that any static host can serve. On Vercel, set the root directory to `frontend`.

## Run the Python version

You need Python 3.10 to 3.12.

```bash
pip install -r requirements.txt
cd backend
uvicorn app.main:app --reload --port 8000
```

To make the website use it for files people open, start the website with
`NEXT_PUBLIC_API_URL=http://localhost:8000`. In Windows PowerShell, run
`$env:NEXT_PUBLIC_API_URL="http://localhost:8000"` first, then `npm run dev`.

Tests: `pip install pytest`, then `python -m pytest` in the `backend` folder.

## The file

| Needed | Accepted names (spaces, underscores and capitals do not matter) |
| --- | --- |
| Customer | CustomerID |
| Date | TransactionDate, InvoiceDate |
| Money | TransactionAmount, UnitPrice, Price (one item), or TotalAmount (the whole row) |

Quantity and Invoice (or InvoiceNo, Invoice ID) are optional. TotalAmount is used as it is. Any other amount is
the price of one item and is multiplied by Quantity when that column exists.

## How it works

1. **Clean.** Rows without a customer or date, returns (negative quantity) and free items are dropped.
2. **Measure.** Days since the last order, number of different invoices, and total spend for each customer.
3. **Keep the unusual apart.** Anyone more than 1.5 interquartile ranges outside the middle half on any measure
   does not join a group. The website shows them as "Biggest customers" or "Long gone".
4. **Group.** The measures are log-transformed and scaled, then grouped.
5. **Score.** The silhouette score (-1 to 1) shows how well separated the groups are.
6. **Name.** Each group's averages are compared with the average grouped customer. At least 25% above counts as
   high, at least 20% below as low.

| Step | Website | Python |
| --- | --- | --- |
| Clean and measure | `frontend/src/lib/sales.ts` | `backend/app/core/rfm_pipeline.py` |
| Group and score | `frontend/src/lib/methods.ts` | scikit-learn, in the same file |
| Name | `frontend/src/lib/names.ts` | `backend/app/core/group_names.py` |

On the included file both versions measure all 4,338 customers the same. Hierarchical clustering and DBSCAN gave
the same groups. K-means starts from random points, so a few customers on the border between groups can differ.

`python make_sample.py` in `backend` measures the included file again for the website's sample.

## Result on the included file

4,338 customers, 1 December 2010 to 9 December 2011, revenue 8,911,426 before returns. The 474 biggest customers
are 11% of customers and bring in 62% of revenue. K-means scores 0.41 with 2 groups and 0.32 with 4, so the
groups overlap.

## Limits

- Returns are ignored, not subtracted. In the included file they add up to about 611,000. Some of the biggest
  spenders, such as customer 16446, returned a very large order.
- The included file has 5,225 fully repeated rows. They are counted, since they may be real sales.
- Dates such as 03/04/2011 are read month first.
- In the browser, hierarchical clustering and DBSCAN work for up to 6,000 customers.
- Group names and actions are simple rules, not predictions.
