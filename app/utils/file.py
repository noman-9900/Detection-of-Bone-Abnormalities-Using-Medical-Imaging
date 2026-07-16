import os
from fastapi import UploadFile
from app.config import UPLOAD_FOLDER

def save_upload(file: UploadFile):
    file_path = os.path.join(UPLOAD_FOLDER, file.filename)

    with open(file_path, "wb") as f:
        f.write(file.file.read())

    return file_path