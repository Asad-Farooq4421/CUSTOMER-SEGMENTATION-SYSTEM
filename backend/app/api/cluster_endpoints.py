from fastapi import APIRouter, UploadFile, File, Form, HTTPException
import pandas as pd
import io
from app.core.rfm_pipeline import RFMPipeline

router = APIRouter()

@router.post("/segment")
async def run_segmentation(
    file: UploadFile = File(...),
    algorithm: str = Form("K-Means Clustering"),
    n_clusters: int = Form(4),
    eps: float = Form(0.5),
    min_samples: int = Form(5)
):
    try:
        contents = await file.read()
        df = pd.read_csv(io.BytesIO(contents))
        
        pipeline = RFMPipeline(df)
        rfm_df, _ = pipeline.fit_predict(
            n_clusters=n_clusters, 
            algorithm=algorithm, 
            eps=eps, 
            min_samples=min_samples
        )
        
        records = rfm_df.to_dict(orient="records")
        
        # Build pre-formatted 3D Plotly scatter traces
        unique_clusters = sorted(rfm_df['Cluster'].unique().tolist())
        scatter_data = []
        
        for cid in unique_clusters:
            cluster_subset = rfm_df[rfm_df['Cluster'] == cid]
            cluster_label = "Noise / Outliers" if cid == -1 else f"Cluster {cid}"
            
            scatter_data.append({
                "x": cluster_subset['Recency'].tolist(),
                "y": cluster_subset['Frequency'].tolist(),
                "z": cluster_subset['Monetary'].tolist(),
                "mode": "markers",
                "type": "scatter3d",
                "name": cluster_label,
                "marker": {"size": 4}
            })

        return {
            "status": "success",
            "rfm_data": records,
            "scatter_data": scatter_data
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))