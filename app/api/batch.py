from fastapi import APIRouter, UploadFile, File
from typing import List
import shutil
from app.services.inference import predict

router = APIRouter()

@router.post("/batch")
async def batch_predict(files: List[UploadFile] = File(...)):
    results = []

    for file in files:
        path = f"uploads/{file.filename}"
        with open(path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        res = predict(path)
        results.append({
            "file": file.filename,
            "result": res
        })

    return results