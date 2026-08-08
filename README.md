Here is the complete, fully detailed `README.md` file ready to save at the root directory (`A:\Projects\Project 4\CustomerSegmentationSystem\README.md`) of your repository.

```markdown
# 🛍️ Customer Behavioral Intelligence Studio

An enterprise full-stack unsupervised machine learning web application designed to analyze transaction logs, execute RFM (Recency, Frequency, Monetary) vector calculations, perform high-dimensional clustering, and generate actionable marketing personas with interactive 3D spatial visualizations.

---

## 🚀 Key Features

* **Data Preprocessing & Cleaning:** Automatic mapping of raw e-commerce transaction logs (`CustomerID`, `TransactionDate`/`InvoiceDate`, `TransactionAmount`/`UnitPrice`), null handling, strict date parsing, and IQR outlier removal.
* **Feature Scaling:** Log-transforms ($\log(1+x)$) skewed financial metrics and standardizes features via `StandardScaler`.
* **Multiple Unsupervised ML Models:**
  * **K-Means Clustering:** Centroid-based partitioning with dynamic cluster counts ($k \in [2, 8]$).
  * **Agglomerative Hierarchical Clustering:** Bottom-up hierarchical tree grouping.
  * **DBSCAN:** Density-based spatial noise discovery for anomaly detection ($eps$ and $min\_samples$ tuning).
* **3D Interactive Analytics Canvas:** Rendered using Plotly.js, mapping Recency ($X$), Frequency ($Y$), and Monetary ($Z$) feature vectors with rotation, zoom, and multi-view centroid comparison bar charts.
* **Automated Persona Generation:** Automatically computes cluster averages and assigns strategic marketing action plans (e.g., *Champions*, *At-Risk High Values*, *Dormant Segment*).
* **CSV Export:** One-click download of processed customer profiles populated with cluster labels.
* **Warm Cream & Beige Design System:** Soft ivory glassmorphism UI built with Tailwind CSS, custom animated backdrop blurs, and real-time popups for pipeline execution states.

---

## 🛠️ Tech Stack

### Backend
* **Framework:** Python 3.10+ & FastAPI
* **Data Science / ML:** `pandas`, `numpy`, `scikit-learn`
* **Server:** `uvicorn`

### Frontend
* **Framework:** Next.js 14+ (React 18, App Router)
* **Styling:** Tailwind CSS (Custom Cream/Beige Theme, Glassmorphic UI)
* **Visualizations:** Plotly.js (`react-plotly.js` via dynamic SSR-disabled imports)
* **Language:** TypeScript

---

## 📁 Project Structure

```text
CustomerSegmentationSystem/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── cluster_endpoints.py   # FastAPI POST /api/segment endpoint
│   │   ├── core/
│   │   │   └── rfm_pipeline.py        # Data cleaning, RFM logic & ML models
│   │   └── main.py                    # App entry point & CORS configuration
│   ├── requirements.txt               # Backend dependencies
│   └── .gitignore
│
└── frontend/
    ├── src/
    │   └── app/
    │       ├── segmentation/
    │       │   └── page.tsx           # Full-width Cream Theme Studio UI
    │       ├── layout.tsx
    │       └── page.tsx
    ├── tsconfig.json                  # Next.js & Bundler TypeScript configuration
    ├── package.json
    └── .gitignore

```

---

## ⚙️ Local Development Setup

### 1. Prerequisites

* **Python** 3.10 or higher
* **Node.js** v18 or higher & `npm`

---

### 2. Backend Setup (FastAPI)

1. Open PowerShell and navigate to the root directory:
```powershell
cd "A:\Projects\Project 4\CustomerSegmentationSystem"

```


2. Activate the virtual environment (or create one using `python -m venv venv`):
```powershell
.\venv\Scripts\activate

```


3. Install required Python packages:
```powershell
cd backend
pip install -r requirements.txt

```


4. Launch the Uvicorn server:
```powershell
uvicorn app.main:app --reload --port 8000

```


* *Swagger API Documentation will be live at `http://localhost:8000/docs*`



---

### 3. Frontend Setup (Next.js)

1. Open a new PowerShell terminal tab and navigate to the frontend folder:
```powershell
cd "A:\Projects\Project 4\CustomerSegmentationSystem\frontend"

```


2. Install Node dependencies:
```powershell
npm install

```


3. Start the Next.js development server:
```powershell
npm run dev

```


4. Open `http://localhost:3000/segmentation` in your browser.

---

## 📊 CSV Input Dataset Format

The pipeline automatically identifies and standardizes common e-commerce transaction column headers:

| Raw Column Aliases Accepted | Target Standardized Name | Type | Description |
| --- | --- | --- | --- |
| `CustomerID`, `Customer ID`, `Customer_ID` | `CustomerID` | String | Unique identifier per customer profile |
| `TransactionDate`, `InvoiceDate`, `Invoice_Date` | `TransactionDate` | Datetime | Date of order placement |
| `TransactionAmount`, `UnitPrice`, `Price`, `TotalAmount` | `TransactionAmount` | Float | Financial value of order |

---

## 🌐 Production Deployment Guide

### Deploy Backend to Render

1. Create a **New Web Service** on Render and select your GitHub repository.
2. Set the **Root Directory** to `backend`.
3. Set the **Environment** to `Python 3`.
4. Set the **Build Command**: `pip install -r requirements.txt`
5. Set the **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

### Deploy Frontend to Vercel

1. Create a **New Project** on Vercel and import your repository.
2. Select `frontend` as the **Root Directory**.
3. Add the Environment Variable:
* **Key:** `NEXT_PUBLIC_API_URL`
* **Value:** `https://your-backend-service.onrender.com`


4. Click **Deploy**.

```

```