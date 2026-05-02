from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import fraud

app = FastAPI(title="ClaimBridge AI", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(fraud.router, prefix="/api/v1")

@app.get("/")
def root():
    return {"message": "ClaimBridge AI running"}