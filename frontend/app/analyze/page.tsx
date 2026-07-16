"use client";
// TypeScript may complain if there are no type declarations for CSS imports in this project.
// Suppress the error for this side-effect import.
// @ts-ignore
import './analyze.css';
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001";

type BackendPrediction = {
  prediction?: string;
  confidence?: number;
  severity?: string;
  probabilities?: Record<string, number>;
  bounding_boxes?: Array<{ x: number; y: number; width: number; height: number; label: string; confidence: number }>;
  low_confidence_warning?: boolean;
  warning_message?: string | null;
  filename?: string;
};

type BackendPredictResponse = {
  success?: boolean;
  results?: BackendPrediction[];
  detail?: unknown;
  message?: string;
};

type PatientInfo = {
  name: string;
  city: string;
  age: string;
  gender: string;
};

type IconName = "upload" | "check" | "arrow" | "reset" | "image" | "activity" | "user";

const demoImage = "/generated_images/xray-ai-detected.png";
const techImage = "/generated_images/tech-bg.png";

function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    upload: <path d="M12 16V4m-5 5 5-5 5 5M5 20h14" />,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    reset: <path d="M4 4v6h6M20 20v-6h-6M5 15a7 7 0 0 0 11 3M19 9A7 7 0 0 0 8 6" />,
    image: (
      <>
        <rect x="4" y="5" width="16" height="14" rx="2" />
        <path d="m4 15 4-4 4 4 3-3 5 5" />
        <circle cx="15" cy="9" r="1" />
      </>
    ),
    activity: <path d="M3 12h4l2-7 4 14 2-7h6" />,
    user: <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />,
  };
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export default function AnalyzePage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [patient, setPatient] = useState<PatientInfo>({ name: "", city: "", age: "", gender: "" });
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);


  useEffect(() => {
  document.body.classList.add("page-analyze");
  return () => document.body.classList.remove("page-analyze");
}, []);
  useEffect(() => {
    let canceled = false;
    const ping = async () => {
      try {
        const response = await fetch(`${API_URL}/`, { cache: "no-store" });
        if (!canceled) setBackendOnline(response.ok);
      } catch {
        if (!canceled) setBackendOnline(false);
      }
    };
    ping();
    return () => { canceled = true; };
  }, []);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  const revokePreview = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const handleFile = (selected: File | null) => {
    setError(null);
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      setError("Please upload a valid image file.");
      return;
    }
    revokePreview();
    const url = URL.createObjectURL(selected);
    objectUrlRef.current = url;
    setFile(selected);
    setPreviewUrl(url);
  };

  const onSelect = (event: ChangeEvent<HTMLInputElement>) => handleFile(event.target.files?.[0] ?? null);
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    handleFile(event.dataTransfer.files?.[0] ?? null);
  };

  const submit = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    try {
      const body = new FormData();
      body.append("files", file);
      body.append("patient_name", patient.name);
      body.append("patient_city", patient.city);
      body.append("patient_age", patient.age);
      body.append("patient_gender", patient.gender);

      const response = await fetch(`${API_URL}/api/predict`, { method: "POST", body });

      if (!response.ok) {
        throw new Error("Prediction failed. Please try again with an Xray Image.");
      }

      const payload = await response.json();
      const prediction = payload.results?.[0];

      if (!prediction) {
        throw new Error("No prediction returned");
      }

      const imageBase64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });

      const resultsData = {
        prediction: {
          label: prediction.prediction || "Unknown",
          confidence: prediction.confidence || 0,
          severity: prediction.severity || "Unknown",
          probabilities: prediction.probabilities || {},
          bounding_boxes: prediction.bounding_boxes || []
        },
        patient,
        originalImage: imageBase64,
        fileName: file.name
      };

      sessionStorage.setItem("analysisResults", JSON.stringify(resultsData));
      router.push("/analyze/results");

    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    revokePreview();
    setFile(null);
    setPreviewUrl(null);
    setError(null);
    setPatient({ name: "", city: "", age: "", gender: "" });
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <>
      <main className="analyze-page relative px-4 pb-20 pt-28 md:px-6">
        <div className="med-grid" />
        <div className="med-glow-orb-1" />
        <div className="med-glow-orb-2" />
        <img src={techImage} alt="" style={{ position: 'fixed', inset: 0, zIndex: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.06, pointerEvents: 'none' }} />

        <div style={{ position: 'relative', zIndex: 10, maxWidth: 900, margin: '0 auto' }}>

          {/* ── HEADER CARD ── */}
          <div className="neon-card" style={{ padding: '32px 36px', marginBottom: 28 }}>
            <div className="corner-tl" /><div className="corner-br" />
            <div className="scan-anim" />
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 24 }}>
              <div>
                <div className="med-label" style={{ marginBottom: 14 }}>Bone Abnormality Detection System</div>
                <h1 className="page-title">X-ray Analysis</h1>
                <p style={{ marginTop: 12, color: 'rgba(160,255,240,0.45)', fontSize: 18, fontWeight: 500, maxWidth: 440 }}>
                  Upload a bone X-ray, enter patient details, and receive AI-powered diagnosis instantly.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <StatusBadge online={backendOnline} />
                <Link href="/" className="back-btn">
                  Back Home <Icon name="arrow" className="h-6 w-6" />
                </Link>
              </div>
            </div>
          </div>

          {/* ── PATIENT INFO CARD ── */}
          <div className="neon-card neon-card-hover" style={{ padding: '28px 32px', marginBottom: 24 }}>
            <div className="corner-tl" /><div className="corner-br" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(0,220,180,0.08)', border: '1px solid rgba(0,220,180,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="user" className="h-6 w-6 text-[#00ddb4]" />
              </div>
              <span className="med-label">Patient Information</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 18 }}>
              <div>
                <label className="med-label-text">Full Name</label>
                <input className="med-input" type="text" placeholder="e.g. Ali Hassan"
                  value={patient.name} onChange={(e) => setPatient({ ...patient, name: e.target.value })} />
              </div>
              <div>
                <label className="med-label-text">City</label>
                <input className="med-input" type="text" placeholder="e.g. Lahore"
                  value={patient.city} onChange={(e) => setPatient({ ...patient, city: e.target.value })} />
              </div>
              <div>
                <label className="med-label-text">Age</label>
                <input className="med-input" type="number" placeholder="e.g. 35"
                  value={patient.age} onChange={(e) => setPatient({ ...patient, age: e.target.value })} />
              </div>
              <div>
                <label className="med-label-text">Gender</label>
                <select className="med-input" value={patient.gender}
                  onChange={(e) => setPatient({ ...patient, gender: e.target.value })}>
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>

          {/* ── UPLOAD CARD ── */}
          <div className="neon-card" style={{ padding: '28px 32px', marginBottom: 24 }}>
            <div className="corner-tl" /><div className="corner-br" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
              <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(0,220,180,0.08)', border: '1px solid rgba(0,220,180,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="image" className="h-6 w-6 text-[#00ddb4]" />
              </div>
              <span className="med-label">X-Ray Image Upload</span>
            </div>

            {/* Drop Zone */}
            <div
              className={`upload-zone ${dragOver ? 'drag-active' : ''}`}
              style={{ minHeight: 280, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40, textAlign: 'center' }}
              onDrop={onDrop}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onClick={() => inputRef.current?.click()}
            >
              <div className="upload-icon-wrap pulse-ring">
                <Icon name="upload" className="h-8 w-8 text-[#00ddb4] relative z-10" />
              </div>
              <h2 style={{ color: '#e0fff8', fontSize: 22, fontWeight: 700, letterSpacing: '-0.01em', marginBottom: 10 }}>
                {dragOver ? "Release to Scan" : "Drop X-ray Here"}
              </h2>
              <p style={{ color: 'rgba(0,220,180,0.4)', fontSize: 13, fontWeight: 500, lineHeight: 1.7, maxWidth: 320 }}>
                Drag & drop your X-ray image, or click to browse.<br />
                Supports JPG, PNG, JPEG, WEBP formats.
              </p>
              <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onSelect} />
            </div>

            {/* Preview */}
            {previewUrl && (
              <div className="preview-wrap" style={{ marginTop: 20 }}>
                <div className="preview-header">
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#00ddb4', display: 'inline-block' }} />
                  Selected X-ray — Ready for Analysis
                </div>
                <img src={previewUrl} alt="X-ray preview" style={{ maxHeight: 300, width: '100%', objectFit: 'contain', padding: 16, display: 'block' }} />
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 20 }}>
              <button className="btn-primary" onClick={submit} disabled={!file || loading}>
                <Icon name={loading ? "activity" : "check"} className={`h-4 w-4 ${loading ? "animate-pulse" : ""}`} />
                {loading ? "Analyzing..." : "Analyze X-ray"}
              </button>
              <button className="btn-secondary" onClick={reset}>
                <Icon name="reset" className="h-4 w-4" />
                Reset
              </button>
            </div>

            {error && <div className="error-box" style={{ marginTop: 18 }}>{error}</div>}
          </div>

          {/* ── STAT CARDS ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="stat-card">
              <p style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: 14, letterSpacing: '0.2em', color: 'rgba(0,220,180,0.45)', textTransform: 'uppercase', marginBottom: 8 }}>Selected File</p>
              <p style={{ color: '#e0fff8', fontWeight: 700, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {file?.name || "No file selected"}
              </p>
            </div>
            <div className="stat-card">
              <p style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: 14, letterSpacing: '0.2em', color: 'rgba(0,220,180,0.45)', textTransform: 'uppercase', marginBottom: 8 }}>Status</p>
              <p style={{ color: loading ? '#ffd166' : '#00ddb4', fontWeight: 700, fontSize: 14 }}>
                {loading ? "▶ Processing..." : "● Awaiting Upload"}
              </p>
            </div>
          </div>

        </div>
      </main>
    </>
  );
}

function StatusBadge({ online }: { online: boolean | null }) {
  if (online === null) return (
    <span className="status-checking"><span className="dot-pulse" />Checking API</span>
  );
  if (online) return (
    <span className="status-online"><span className="dot-pulse" />API Online</span>
  );
  return (
    <span className="status-offline"><span className="dot-pulse" />API Offline</span>
  );
}