import pandas as pd
from app.core.rfm_pipeline import RFMPipeline
from fastapi import APIRouter, HTTPException, UploadFile

router = APIRouter(prefix="/api/v1", tags=["Data & RFM Processing"])


@router.post("/process-rfm")
async def process_rfm_data(file: UploadFile):
    """Processes uploaded CSV file and returns RFM summary statistics."""
    try:
        df = pd.read_csv(file.file)
        pipeline = RFMPipeline(df)
        rfm_df = pipeline.compute_rfm()

        # Clean outliers
        clean_rfm = pipeline.remove_outliers_iqr()

        return {
            "status": "success",
            "total_customers": len(clean_rfm),
            "summary_stats": clean_rfm[["recency", "frequency", "monetary"]]
            .describe()
            .to_dict(),
            "sample_data": clean_rfm.head(10).to_dict(orient="records"),
        }
    except Exception as e:
        raise HTTPException(
            status_code=400, detail=f"Failed to process dataset: {str(e)}"
        )