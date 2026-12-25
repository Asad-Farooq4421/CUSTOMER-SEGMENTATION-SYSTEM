import io

import pandas as pd
from fastapi import APIRouter, UploadFile, File, Form, HTTPException

from app.core.group_names import describe_groups
from app.core.rfm_pipeline import RFMPipeline

router = APIRouter()


@router.post("/segment")
def run_segmentation(
    file: UploadFile = File(...),
    algorithm: str = Form("K-Means Clustering"),
    n_clusters: int = Form(4),
    eps: float = Form(0.5),
    min_samples: int = Form(5)
):
    try:
        df = pd.read_csv(io.BytesIO(file.file.read()))
    except (pd.errors.ParserError, pd.errors.EmptyDataError, UnicodeDecodeError):
        raise HTTPException(
            status_code=400,
            detail="This file could not be read as a CSV. Save it as a UTF-8 CSV and try again.",
        )

    try:
        pipeline = RFMPipeline(df)
        rfm_df, _ = pipeline.fit_predict(
            n_clusters=n_clusters,
            algorithm=algorithm,
            eps=eps,
            min_samples=min_samples
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    groups = describe_groups(rfm_df)
    everyone = pipeline.all_customers
    left_out = everyone[~everyone['CustomerID'].isin(rfm_df['CustomerID'])]
    sales = pipeline.df

    # One 3D trace per group, in the same order as the groups list
    scatter_data = []
    for group in groups:
        members = rfm_df[rfm_df['Cluster'] == group['cluster']]
        scatter_data.append({
            "x": members['Recency'].tolist(),
            "y": members['Frequency'].tolist(),
            "z": members['Monetary'].tolist(),
            "mode": "markers",
            "type": "scatter3d",
            "name": group['name'],
            "marker": {"size": 4}
        })

    return {
        "status": "success",
        "rfm_data": rfm_df.to_dict(orient="records"),
        "scatter_data": scatter_data,
        "groups": groups,
        "quality_score": pipeline.quality_score,
        "left_out_data": left_out.to_dict(orient="records"),
        "summary": {
            "total_customers": len(everyone),
            "total_revenue": float(everyone['Monetary'].sum()),
            "total_orders": int(everyone['Frequency'].sum()),
            "left_out_customers": len(left_out),
            "left_out_revenue": float(left_out['Monetary'].sum()),
            "first_sale": sales['TransactionDate'].min().date().isoformat(),
            "last_sale": sales['TransactionDate'].max().date().isoformat(),
            "revenue_method": pipeline.revenue_method,
            "frequency_method": pipeline.frequency_method,
        },
    }
