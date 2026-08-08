from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.cluster_endpoints import router as cluster_router

app = FastAPI(
    title="Customer Segmentation System API",
    version="1.0.0"
)

# Enable CORS for Next.js frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register endpoints under /api prefix -> creates /api/segment
app.include_router(cluster_router, prefix="/api")

@app.get("/")
def read_root():
    return {"message": "Customer Segmentation API is active"}