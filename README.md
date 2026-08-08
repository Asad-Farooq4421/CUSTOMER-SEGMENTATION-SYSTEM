# Customer Segmentation System

A full-stack customer segmentation application that ingests transaction CSV files, computes RFM metrics, runs clustering algorithms, and displays the results in an interactive dashboard.

## Overview

This project combines a Python FastAPI backend with a Next.js frontend to help analyze customer behavior from raw transaction data. The workflow includes:

- cleaning and standardizing transaction data
- calculating Recency, Frequency, and Monetary values
- clustering customers with K-Means, Hierarchical clustering, or DBSCAN
- presenting metrics and visualizations in a browser-based dashboard

## Key Features

- CSV upload and preprocessing for transaction data
- automatic handling of common column aliases such as Customer ID, InvoiceDate, and UnitPrice
- RFM feature generation and outlier handling
- clustering with multiple unsupervised algorithms
- interactive 3D visualization of clustered customer profiles
- dashboard views for metrics, personas, and elbow-curve analysis

## Tech Stack

### Backend
- Python 3.10+
- FastAPI
- pandas, numpy, scikit-learn
- uvicorn

### Frontend
- Next.js 14
- React 18
- TypeScript
- Tailwind CSS
- Axios and Plotly

## Project Structure

```text
CustomerSegmentationSystem/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── cluster_endpoints.py
│   │   ├── core/
│   │   │   └── rfm_pipeline.py
│   │   └── main.py
│   ├── data/
│   ├── generate_sample_data.py
│   └── __init__.py
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   └── segmentation/
│   │   ├── components/
│   │   ├── services/
│   │   └── types/
│   ├── package.json
│   └── tsconfig.json
├── requirements.txt
└── README.md
```

## Local Development Setup

### Prerequisites

- Python 3.10 or newer
- Node.js 18 or newer
- npm

### 1. Backend Setup

From the repository root, create and activate a virtual environment:

```powershell
python -m venv .venv
.\.venv\Scripts\activate
```

Install the Python dependencies:

```powershell
pip install -r requirements.txt
```

Start the backend server from the backend folder:

```powershell
cd backend
python generate_sample_data.py
uvicorn app.main:app --reload --port 8000
```

The API documentation will be available at http://localhost:8000/docs.

### 2. Frontend Setup

Open a second terminal and run:

```powershell
cd frontend
npm install
npm run dev
```

Then open http://localhost:3000/segmentation in your browser.

## API Endpoint

The backend exposes a segmentation endpoint for uploading a CSV file and running the pipeline.

### POST /api/segment

Multipart form data:
- file: CSV file containing transaction records
- algorithm: one of K-Means Clustering, Hierarchical Clustering, or DBSCAN
- n_clusters: number of clusters for non-DBSCAN models (default: 4)
- eps: DBSCAN epsilon value (default: 0.5)
- min_samples: DBSCAN minimum sample size (default: 5)

The response includes clustered RFM records and scatter data for visualization.

## Expected CSV Format

The pipeline accepts transaction data with common e-commerce column names such as:

| Accepted column names | Standardized field |
| --- | --- |
| CustomerID, Customer ID, Customer_ID | CustomerID |
| TransactionDate, InvoiceDate, Invoice_Date | TransactionDate |
| TransactionAmount, UnitPrice, Price, TotalAmount | TransactionAmount |

Optional values such as Quantity are also handled when present.

## Deployment Notes

- Backend can be deployed as a Python service with the backend folder as the app root.
- Frontend can be deployed on Vercel with the frontend folder as the project root.
- Set the environment variable NEXT_PUBLIC_API_URL to your deployed backend URL when running in production.
