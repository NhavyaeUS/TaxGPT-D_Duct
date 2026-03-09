from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api import auth, chat, dashboard, deductions, profile


app = FastAPI(title="D_Duct Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "D_Duct backend running"}


app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(dashboard.router)
app.include_router(deductions.router)
app.include_router(chat.router)

