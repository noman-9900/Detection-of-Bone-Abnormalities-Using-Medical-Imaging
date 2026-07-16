from fastapi import APIRouter, WebSocket
import base64
import cv2
import numpy as np
from app.services.inference import predict

router = APIRouter()

@router.websocket("/ws/predict")
async def websocket_predict(websocket: WebSocket):
    await websocket.accept()

    while True:
        data = await websocket.receive_text()

        # decode base64 image
        img_bytes = base64.b64decode(data)
        np_arr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        cv2.imwrite("temp.jpg", img)

        result = predict("temp.jpg")

        await websocket.send_json(result)