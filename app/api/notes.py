from fastapi import APIRouter

router = APIRouter()

notes_db = {}

@router.post("/add-note")
def add_note(patient_id: str, note: str):
    notes_db[patient_id] = note
    return {"message": "Note saved"}

@router.get("/get-note/{patient_id}")
def get_note(patient_id: str):
    return {"note": notes_db.get(patient_id, "No note")}