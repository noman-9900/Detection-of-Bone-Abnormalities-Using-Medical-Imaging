# Bone Abnormality Detection

FastAPI backend + Next.js frontend for detecting bone fractures and tumors from X-ray images using deep learning models.

**Models**
- EfficientNetB0 (Fracture Detection)
- ReXNet100 (Tumor Detection)

**Stack**
- Backend: FastAPI + PyTorch + timm + OpenCV
- Frontend: Next.js 15 (App Router) + TypeScript + Tailwind CSS

---

## Quick start (Windows)

**Prerequisites:** Python 3.10+ and Node.js 18+ installed and on PATH.

Just double-click **`start.bat`** in the project root.

It will:
1. Create the Python venv (first run only)
2. Install backend dependencies (first run only)
3. Install frontend dependencies (first run only)
4. Launch the backend on `http://127.0.0.1:8001`
5. Launch the frontend on `http://localhost:3000`

Both servers open in their own console windows. Close those windows to stop them.

Open **http://localhost:3000** in your browser.

---

## Manual start (if you prefer)

**Backend**
```
cd c:\wamp64\www\Bone-abnormality-backend
venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8001
```

**Frontend**
```
cd c:\wamp64\www\Bone-abnormality-backend\frontend
npm run dev
```

---

## URLs

| Service          | URL                              |
| ---------------- | -------------------------------- |
| Frontend (UI)    | http://localhost:3000            |
| Backend API      | http://127.0.0.1:8001            |
| API docs (Swagger) | http://127.0.0.1:8001/docs     |
| Predict endpoint | `POST /api/predict` (multipart `file`) |

The frontend reads the backend URL from `frontend/.env.local`
(`NEXT_PUBLIC_API_URL=http://127.0.0.1:8001`).

---

## Project structure

```
Bone-abnormality-backend/
├── app/                 # FastAPI backend code
├── model_weights/       # .pth files (fracture + tumor models)
├── outputs/             # Generated heatmaps (auto-created)
├── uploads/             # Uploaded X-ray images (auto-created)
├── venv/                # Python virtual environment (auto-created)
├── frontend/            # Next.js frontend
│   ├── app/             # Pages & layout
│   └── package.json
├── start.bat            # One-click launcher (backend + frontend)
└── requirements.txt
```
