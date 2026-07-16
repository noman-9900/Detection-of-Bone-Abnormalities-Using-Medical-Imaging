"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent, type ReactNode } from "react";

// Updated IconName to include social media icons
type IconName =
  | "activity"
  | "arrow"
  | "upload"
  | "play"
  | "database"
  | "network"
  | "target"
  | "chart"
  | "microscope"
  | "book"
  | "download"
  | "send"
  | "check"
  | "close"
  | "cpu"
  | "instagram"
  | "twitter"
  | "linkedin"
  | "github"
  | "facebook";

const IMAGES = {
  tech: "/generated_images/tech-bg.jpg",
  raw: "/generated_images/xray-raw-femur.png",
  detected: "/generated_images/xray-ai-detected.png",
  osteosarcoma: "/generated_images/xray-osteosarcoma.png",
  fracture: "/generated_images/xray-fracture.png",
  normal: "/generated_images/xray-normal.png",
  gradcam: "/generated_images/xray-gradcam.png",
};

const metricBars = [
  { label: "Overall Accuracy", value: 93.3, color: "bg-cyan-500" },
  { label: "Sensitivity", value: 91.8, color: "bg-emerald-500" },
  { label: "Specificity", value: 94.2, color: "bg-amber-500" },
  { label: "F1 Score", value: 92.5, color: "bg-rose-500" },
];

const cases = [
  { type: "Bone Tumor", location: "Distal Femur", confidence: 99.2, status: "critical", image: IMAGES.osteosarcoma },
  { type: "Bone Fracture", location: "Radius", confidence: 96.8, status: "review", image: IMAGES.fracture },
  { type: "Normal", location: "Tibia", confidence: 99.9, status: "clear", image: IMAGES.normal },
];

const dataset = [
  ...cases,
  { type: "Stress Fracture", location: "Metatarsal", confidence: 94.1, status: "review", image: IMAGES.fracture },
  { type: "Bone Cyst", location: "Humerus", confidence: 91.7, status: "review", image: IMAGES.raw },
  { type: "Normal", location: "Femur", confidence: 99.6, status: "clear", image: IMAGES.normal },
  { type: "Osteoma", location: "Skull", confidence: 88.3, status: "critical", image: IMAGES.osteosarcoma },
  { type: "Normal", location: "Radius", confidence: 99.8, status: "clear", image: IMAGES.normal },
  { type: "Avulsion Fracture", location: "Pelvis", confidence: 95.2, status: "review", image: IMAGES.fracture },
];

function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    activity: <path d="M3 12h4l2-7 4 14 2-7h6" />,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    upload: <path d="M12 16V4m-5 5 5-5 5 5M5 20h14" />,
    play: <path d="m8 5 11 7-11 7V5Z" />,
    database: (
      <>
        <ellipse cx="12" cy="5" rx="7" ry="3" />
        <path d="M5 5v6c0 1.7 3.1 3 7 3s7-1.3 7-3V5" />
        <path d="M5 11v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
      </>
    ),
    network: (
      <>
        <path d="M12 5v5m0 4v5M5 12h5m4 0h5" />
        <circle cx="12" cy="12" r="2" />
        <circle cx="12" cy="3" r="2" />
        <circle cx="12" cy="21" r="2" />
        <circle cx="3" cy="12" r="2" />
        <circle cx="21" cy="12" r="2" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.5" />
      </>
    ),
    chart: <path d="M4 19V5m0 14h16M8 15l3-4 3 2 4-7" />,
    microscope: (
      <>
        <path d="M9 3h6l-1 4h-4L9 3Zm2 4-4 7" />
        <path d="M13 7l3 6M5 21h14M8 21a6 6 0 0 1 10-4" />
      </>
    ),
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 8H20" />
      </>
    ),
    download: <path d="M12 4v10m-5-5 5 5 5-5M5 20h14" />,
    send: <path d="m4 12 16-8-5 16-3-6-8-2Zm8 2 8-10" />,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    cpu: (
      <>
        <rect x="7" y="7" width="10" height="10" rx="2" />
        <path d="M4 9h3M4 15h3M17 9h3M17 15h3M9 4v3M15 4v3M9 17v3M15 17v3" />
      </>
    ),
    // Added Social Paths
    instagram: <path d="M12 2c2.717 0 3.056.01 4.122.058 1.066.048 1.79.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.637.417 1.361.465 2.427.048 1.066.058 1.405.058 4.122s-.01 3.056-.058 4.122c-.048 1.066-.218 1.79-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.637.247-1.361.417-2.427.465-1.066.048-1.405.058-4.122.058s-3.056-.01-4.122-.058c-1.066-.048-1.79-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.637-.417-1.361-.465-2.427C2.01 15.056 2 14.717 2 12s.01-3.056.058-4.122c.048-1.066.218-1.79.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.45 2.523c.637-.247 1.361-.417 2.427-.465C8.944 2.01 9.283 2 12 2zm0 5a5 5 0 100 10 5 5 0 000-10zm6.5-.25a1.25 1.25 0 10-2.5 0 1.25 1.25 0 002.5 0zM12 9a3 3 0 110 6 3 3 0 010-6z" />,
    twitter: <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z" />,
    linkedin: <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2zM4 2a2 2 0 110 4 2 2 0 010-4z" />,
    github: <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22" />,
    facebook: <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" />,
  };

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#030712] text-slate-100">
  <div className="page-backdrop" />
  <img 
    src={IMAGES.tech} 
    alt="" 
    className="fixed inset-0 z-0 h-full w-full object-cover opacity-[0.32] brightness-[0.7] contrast-[1.1] mix-blend-screen pointer-events-none" 
  />
  {/* Modern Tech Vignette: Yeh center text ke piche dark contrast banaye ga bina baki corners ke graphics ko kharab kiye */}
  <div className="fixed inset-0 z-0 bg-[radial-gradient(circle_at_center,rgba(3,7,18,0.85)_0%,rgba(3,7,18,0.5)_100%)] pointer-events-none" />
      <div className="relative z-10">
          <HeroSection />
        <UploadDemo />
        <HowItWorksSection />
        <PerformanceSection />
        <ResultsGallery />
        <GradCamSection />
        <ResearchSection />
        <ContactSection />
        <Footer />
      </div>
    </main>
  );
}

function HeroSection() {
  const runDemo = () => {
    scrollToSection("platform");
    window.setTimeout(() => window.dispatchEvent(new CustomEvent("Orthovision:demo")), 550);
  };

  return (
    <section className="relative flex min-h-screen w-full items-stretch hero-bg-gradient overflow-hidden">
      <div className="w-full flex flex-col lg:flex-row items-stretch">
        
        {/* LEFT SIDE - Text Container with exact padding */}
        <div className="flex flex-1 flex-col justify-center items-start text-left pl-8 pr-4 pt-32 pb-16 md:pl-16 z-10">
          <div className="fade-up mb-4 inline-flex items-center gap-2 rounded-lg border border-black/50 bg-purple-500/10 px-3 py-2 text-xs font-bold text-purple-500">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-500 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-black" />
            </span>
            Deep Learning Analysis Online
          </div>

          <h1 className="fade-up text-5xl font-extrabold leading-none md:text-7xl lg:text-8xl gradient-text">
            Orthovision
          </h1>

          <p className="mt-4 max-w-xl text-lg leading-7 text-slate-500 font-bold text-align-left">
            An intelligent, deep learning-based framework for the automated detection and classification of Bone Tumors and Fractures using ResNet-18 and EfficientNet-B0. By integrating the BTRXD and augmented Kaggle datasets, Orthovision serves as a reliable clinical second opinion to minimize diagnostic delays and eliminate "satisfaction of search" errors in orthopedic radiology.
          </p>

          <div className="fade-up mt-10 flex flex-col items-start gap-3 sm:flex-row">
            <Link
              href="/analyze"
              className="glow-btn inline-flex h-14 items-center justify-center gap-2 rounded-lg bg-purple-500 px-7 py-4 text-sm font-bold text-slate-950 transition"
            >
              Initialize Scan
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={runDemo}
              className="inline-flex h-14 items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-7 py-4 text-sm font-semibold text-white transition-all duration-300 hover:border-purple-500 hover:bg-purple-500/10 hover:text-purple-300"
            >
              <Icon name="play" className="h-4 w-4" />
              View Live Demo
            </button>
          </div>
        </div>

        {/* RIGHT SIDE - Seamless Image Adjusted to Show "AI" text clearly */}
        <div className="absolute top-0 right-0 w-full lg:w-1/2 h-full pointer-events-none z-0 hidden lg:block">
          <div
            className="w-full h-full"
            style={{
              maskImage:
                "linear-gradient(to left, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 100%), linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 8%, rgba(0,0,0,1) 92%, rgba(0,0,0,0) 100%)",
              WebkitMaskImage:
                "linear-gradient(to left, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 100%), linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 8%, rgba(0,0,0,1) 92%, rgba(0,0,0,0) 100%)",
              maskComposite: "intersect",
              WebkitMaskComposite: "source-in"
            }}
          >
            <img
              src="/generated_images/AI.jpg"
              alt="Bone Abnormality Detection"
              className="w-full h-full object-cover opacity-90"
              style={{ objectPosition: "35% center" }} 
            />
          </div>
        </div>

      </div>
    </section>
  );
}
function XrayFrame({ src, label, accent = false }: { src: string; label: string; accent?: boolean }) {
  return (
    <div
      className={`relative h-52 w-36 overflow-hidden rounded-lg border bg-black sm:h-64 sm:w-48 ${
        accent ? "border-cyan-300/30 shadow-[0_0_32px_rgba(34,211,238,0.16)]" : "border-white/10"
      }`}
    >
      <img src={src} alt={label} className="h-full w-full object-cover opacity-90" />
      {accent && <div className="absolute inset-0 bg-cyan-300/10" />}
      <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-1 font-mono text-[10px] text-white/75">
        {label}
      </span>
    </div>
  );
}

function UploadDemo() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "analyzing" | "complete">("idle");
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const revokeObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const startAnalysis = (selected?: File) => {
    revokeObjectUrl();
    if (selected) {
      const url = URL.createObjectURL(selected);
      objectUrlRef.current = url;
      setPreviewUrl(url);
      setFileName(selected.name);
    } else {
      setPreviewUrl(IMAGES.raw);
      setFileName("demo-femur-xray.png");
    }
    setProgress(0);
    setStatus("analyzing");
  };

  useEffect(() => {
    const demo = () => startAnalysis();
    window.addEventListener("Orthovision:demo", demo);
    return () => window.removeEventListener("Orthovision:demo", demo);
  }, []);

  useEffect(() => {
    if (status !== "analyzing") return;

    const timer = window.setInterval(() => {
      setProgress((current) => {
        const next = Math.min(100, current + 10 + Math.random() * 16);
        if (next >= 100) {
          window.clearInterval(timer);
          setStatus("complete");
          return 100;
        }
        return next;
      });
    }, 260);

    return () => window.clearInterval(timer);
  }, [status]);

  useEffect(() => () => revokeObjectUrl(), []);

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    if (selected) startAnalysis(selected);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const selected = event.dataTransfer.files?.[0];
    if (selected) startAnalysis(selected);
  };

  const reset = () => {
    revokeObjectUrl();
    setFileName(null);
    setPreviewUrl(null);
    setStatus("idle");
    setProgress(0);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <section id="platform" className="relative border-y border-white/10 bg-black/20 py-24">
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <SectionHeading
          eyebrow="Diagnostic Processing Engine"
          title="Upload, infer, and review in one clinical flow."
          text="This demonstration replicates the model's live inference pipeline, allowing for immediate analysis of radiographic imagery."
        />

        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-stretch">
          <div className="glass-panel rounded-lg p-5 md:p-8">
            {status === "idle" && (
              <div
                onClick={() => inputRef.current?.click()}
                onDrop={onDrop}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                className={`flex min-h-[360px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition ${
                  dragging ? "border-cyan-200 bg-cyan-300/10" : "border-cyan-300/30 bg-black/25 hover:border-cyan-200/60"
                }`}
              >
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-lg border border-cyan-300/25 bg-cyan-300/10 text-cyan-100">
                  <Icon name="upload" className="h-8 w-8" />
                </div>
                <h2 className="text-2xl font-bold text-white">{dragging ? "Drop to Analyze" : "Initialize Inference"}</h2>
                <p className="mt-3 max-w-sm text-sm leading-6 text-slate-400">
                  Drag an X-ray image here, select from your device, or use the live demo button above.
                </p>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    inputRef.current?.click();
                  }}
                  className="mt-6 inline-flex items-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-300/10 px-5 py-3 text-md font-bold text-cyan-100 transition hover:bg-cyan-300/20"
                >
                  <Icon name="upload" className="h-4 w-4" />
                  Select File
                </button>
              </div>
            )}

            {status === "analyzing" && (
              <div className="flex min-h-[360px] flex-col items-center justify-center gap-6 text-center">
                {previewUrl && (
                  <div className="h-24 w-24 overflow-hidden rounded-lg border border-cyan-300/30 bg-black">
                    <img src={previewUrl} alt="Uploaded scan preview" className="h-full w-full object-cover" />
                  </div>
                )}
                <div className="relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-slate-800 border-t-cyan-300 animate-spin" />
                <div className="w-full max-w-sm">
                  <div className="mb-2 flex justify-between font-mono text-xs">
                    <span className="text-cyan-200">Extracting Features</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full bg-cyan-300 transition-all" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="mt-3 truncate text-xs text-slate-400">{fileName}</p>
                </div>
              </div>
            )}

            {status === "complete" && (
              <div className="flex min-h-[360px] flex-col items-center justify-center gap-6 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-emerald-300/25 bg-emerald-300/10 text-emerald-200">
                  <Icon name="check" className="h-10 w-10" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Inference Complete</h2>
                  <p className="mt-2 font-mono text-xs text-slate-400">{fileName}</p>
                  <p className="mt-1 font-mono text-sm text-slate-300">Elapsed time: 142ms</p>
                </div>
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-lg border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Run New Scan
                </button>
              </div>
            )}
          </div>

          <div className="panel-soft rounded-lg p-5 md:p-8">
            <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4 font-mono text-xs">
              <span className="text-slate-400">OUTPUT_BUFFER</span>
              <span className={status === "complete" ? "text-emerald-300" : status === "analyzing" ? "text-cyan-200" : "text-slate-500"}>
                {status === "idle" ? "AWAITING_INPUT" : status === "analyzing" ? "PROCESSING" : "COMPLETE"}
              </span>
            </div>

            <div className="grid gap-5 md:grid-cols-[0.8fr_1fr]">
              <div className="overflow-hidden rounded-lg border border-white/10 bg-black/50">
                <img src={previewUrl ?? IMAGES.detected} alt="Model output preview" className="h-full min-h-[330px] w-full object-cover opacity-90" />
              </div>
              <div className="space-y-4">
                <ResultRow label="Diagnosis" value={status === "complete" ? "Hairline Fracture" : "Pending"} tone={status === "complete" ? "text-amber-200" : "text-slate-300"} />
                <ResultRow label="Confidence" value={status === "complete" ? "96.8%" : "--"} />
                <ResultRow label="Severity" value={status === "complete" ? "Review Required" : "Unknown"} />
                <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
                  <p className="font-mono text-xs text-slate-400">MODEL_TRACE</p>
                  <div className="mt-4 space-y-3">
                    {["Normalize input", "Extract features", "Localize anomaly", "Generate heatmap"].map((item, index) => (
                      <div key={item} className="flex items-center gap-3 text-sm text-slate-300">
                        <span className={`h-2 w-2 rounded-full ${status === "idle" || index > Math.round(progress / 28) ? "bg-slate-600" : "bg-cyan-300"}`} />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
                <Link
                  href="/analyze"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-100"
                >
                  Open System Analyzer
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ResultRow({ label, value, tone = "text-white" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
      <p className="font-mono text-xs text-slate-500">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${tone}`}>{value}</p>
    </div>
  );
}

function HowItWorksSection() {
  const steps: Array<{ icon: IconName; title: string; desc: string; color: string }> = [
    { icon: "database", title: "Data Ingestion", desc: "Standardized radiograph preprocessing, normalization, and contrast adjustment for optimal model input.", color: "text-cyan-200" },
    { icon: "network", title: "Feature Extraction", desc: "Multi-scale convolutional networks capture cortical disruption, lesions, and subtle bone texture changes.", color: "text-emerald-200" },
    { icon: "target", title: "Localization", desc: "Class confidence levels and spatial attention regions are surfaced for clinical review and decision support.", color: "text-amber-200" },
  ];

  return (
    <section className="py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <SectionHeading
          eyebrow="System Architecture"
          title="Transforming raw radiographs into clinical intelligence."
          text="The pipeline ensures transparency through systematic input preparation, deep learning analysis, and explainable outputs."
          align="left"
        />

        <div className="relative grid gap-5 md:grid-cols-3">
          <div className="absolute left-[15%] right-[15%] top-12 hidden h-px bg-gradient-to-r from-cyan-300/20 via-emerald-300/40 to-amber-300/20 md:block" />
          {steps.map((step, index) => (
            <div key={step.title} className="glass-panel relative rounded-lg p-6 transition hover:-translate-y-1 hover:border-cyan-300/25">
              <div className={`mb-6 flex h-14 w-14 items-center justify-center rounded-lg border border-white/10 bg-white/5 ${step.color}`}>
                <Icon name={step.icon} className="h-7 w-7" />
              </div>
              <p className="font-mono text-xs text-slate-500">PHASE_0{index + 1}</p>
              <h3 className="mt-2 text-xl font-bold">{step.title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-400">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PerformanceSection() {
  return (
    <section id="performance" className="relative border-y border-white/10 bg-black/20 py-24">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 md:px-6 lg:grid-cols-2 lg:items-center">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-lg border border-white-300/20 bg-white-300/10 px-3 py-2 text-xs font-bold text-black-100">
            <Icon name="chart" className="h-7 w-7" />
            Metrics and Evaluation
          </div>
          <h2 className="text-4xl font-bold text-white md:text-5xl">Clinical-grade diagnostic performance.</h2>
          <p className="mt-5 text-lg leading-8 text-slate-300">
            The model demonstrates high reliability across diverse validation sets, measured through standard clinical metrics.
          </p>

          <div className="mt-10 space-y-6">
            {metricBars.map((metric, index) => (
              <div key={metric.label}>
                <div className="mb-2 flex justify-between font-mono text-sm">
                  <span>{metric.label}</span>
                  <span>{metric.value}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div className={`bar-fill h-full ${metric.color}`} style={{ width: `${metric.value}%`, animationDelay: `${index * 120}ms` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-lg p-5">
          <div className="mb-6 flex items-center justify-between">
            <p className="font-mono text-xs text-slate-400">TRAINING_CONVERGENCE_CURVE</p>
            <span className="rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 font-mono text-xs text-cyan-100">25 epochs</span>
          </div>
          <svg viewBox="0 0 560 300" className="h-[320px] w-full" role="img" aria-label="Training convergence chart">
            <defs>
              <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[60, 120, 180, 240].map((y) => (
              <line key={y} x1="40" y1={y} x2="535" y2={y} stroke="rgba(0, 0, 0, 0.86)" />
            ))}
            {[120, 220, 320, 420, 520].map((x) => (
              <line key={x} x1={x} y1="35" x2={x} y2="260" stroke="rgba(1, 4, 8, 0.77)" />
            ))}
            <path d="M45 240 L130 205 L215 150 L300 98 L390 62 L520 45 L520 260 L45 260 Z" fill="url(#chart-fill)" />
            <polyline points="45,240 130,205 215,150 300,98 390,62 520,45" fill="none" stroke="#22d3ee" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            {[
              [45, 240],
              [130, 205],
              [215, 150],
              [300, 98],
              [390, 62],
              [520, 45],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="#030712" stroke="#67e8f9" strokeWidth="3" />
            ))}
            <text x="44" y="286" fill="#94a3b8" fontSize="12">
              Epoch 0
            </text>
            <text x="472" y="286" fill="#94a3b8" fontSize="12">
              Epoch 25
            </text>
            <text x="42" y="32" fill="#94a3b8" fontSize="12">
              Accuracy
            </text>
          </svg>
        </div>
      </div>
    </section>
  );
}

function ResultsGallery() {
  const [open, setOpen] = useState(false);

  return (
    <section className="py-24">
      <Modal open={open} title="Full Inference Dataset - 9 Reference Cases" onClose={() => setOpen(false)}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {dataset.map((item, index) => (
            <CaseMiniCard key={`${item.type}-${index}`} item={item} />
          ))}
        </div>
      </Modal>

      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            eyebrow="Detection Showcase"
            title="Validated inference across abnormality classes."
            text="Visual results demonstrate the model's capability to localize anomalies across various anatomical regions."
            align="left"
            compact
          />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            View Full Dataset
            <Icon name="arrow" className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {cases.map((item, index) => (
            <div key={item.type} className="group overflow-hidden rounded-lg border border-white/10 bg-black/30 transition hover:-translate-y-1 hover:border-cyan-300/25">
              <div className="relative aspect-[4/5] overflow-hidden bg-black">
                <img src={item.image} alt={`${item.type} X-ray`} className="absolute inset-0 h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105" />
                {item.status !== "clear" && (
                  <>
                    <div className="absolute left-[34%] top-[36%] h-20 w-20 rounded-lg border-2 border-dashed border-rose-300 bg-rose-400/10 shadow-[0_0_18px_rgba(251,113,133,0.35)]" />
                    <div className="absolute left-[34%] top-[calc(36%-26px)] rounded bg-rose-500 px-2 py-1 font-mono text-[10px] text-white">DETECTED</div>
                  </>
                )}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-lg border border-white/10 bg-black/70 p-3 font-mono text-xs opacity-0 backdrop-blur transition group-hover:opacity-100">
                  <span className="text-slate-300">SCAN_ID: BX-{1000 + index}</span>
                  <span className="text-cyan-200">120ms</span>
                </div>
              </div>
              <div className="border-t border-white/10 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">{item.type}</h3>
                    <p className="mt-1 text-sm text-slate-400">{item.location}</p>
                  </div>
                  <StatusPill status={item.status} label={`${item.confidence}%`} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CaseMiniCard({ item }: { item: (typeof dataset)[number] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-white/10 bg-white/[0.03]">
      <img src={item.image} alt={`${item.type} X-ray`} className="aspect-square w-full object-cover" />
      <div className="p-3">
        <p className="font-mono text-xs text-cyan-100">{item.type.toUpperCase()}</p>
        <p className="mt-1 text-xs text-slate-400">{item.location}</p>
        <p className="mt-2 text-xs text-slate-300">Confidence: {item.confidence}%</p>
      </div>
    </div>
  );
}

function StatusPill({ status, label }: { status: string; label: string }) {
  const tone =
    status === "critical"
      ? "border-rose-300/25 bg-rose-300/10 text-rose-200"
      : status === "review"
        ? "border-amber-300/25 bg-amber-300/10 text-amber-200"
        : "border-emerald-300/25 bg-emerald-300/10 text-emerald-200";

  return <span className={`rounded-lg border px-2.5 py-1 font-mono text-xs ${tone}`}>{label}</span>;
}

function GradCamSection() {
  return (
    <section className="border-y border-white/10 bg-black/20 py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <SectionHeading
          eyebrow="Model Interpretability"
          title="Grad-CAM heatmaps highlight anatomical attention."
          text="To ensure clinical trust, model outputs are paired with visual activation maps, identifying the specific image regions that influenced classification."
        />

        <div className="flex flex-col items-center justify-center gap-8 md:flex-row md:gap-14">
          <GradCamFrame src={IMAGES.raw} label="INPUT_XRAY" title="Original Scan" />
          <div className="hidden md:flex">
            <Icon name="arrow" className="h-9 w-9 text-cyan-200/70" />
          </div>
          <GradCamFrame src={IMAGES.gradcam} label="ACTIVATION_MAP" title="Class Activation" accent />
        </div>
      </div>
    </section>
  );
}

function GradCamFrame({ src, label, title, accent = false }: { src: string; label: string; title: string; accent?: boolean }) {
  return (
    <div className="text-center">
      <div className={`relative mb-4 h-80 w-64 overflow-hidden rounded-lg border bg-black shadow-2xl ${accent ? "border-emerald-300/30" : "border-white/10"}`}>
        <img src={src} alt={title} className="absolute inset-0 h-full w-full object-cover opacity-90" />
        <span className={`absolute bottom-3 left-3 rounded bg-black/70 px-2 py-1 font-mono text-[10px] ${accent ? "text-emerald-200" : "text-white/70"}`}>
          {label}
        </span>
      </div>
      <p className={accent ? "font-semibold text-emerald-200" : "font-semibold text-white"}>{title}</p>
    </div>
  );
}

function ResearchSection() {
  const [isFAQOpen, setIsFAQOpen] = useState(false);

  return (
    <section id="research" className="py-24">
      <Modal 
        open={isFAQOpen} 
        title="Frequently Asked Questions (FAQ)" 
        onClose={() => setIsFAQOpen(false)}
      >
        <div className="space-y-6">
          <FAQItem 
             q="What defines a Bone Fracture in clinical terms?" 
             a="A fracture refers to a partial or complete break in the continuity of the bone tissue. It typically occurs when the physical force exerted on the bone is stronger than the bone itself, resulting in structural disruption that the Orthovision system is trained to localize." 
          />

          <FAQItem 
             q="What is a Bone Tumor and what are its primary types?" 
             a="A bone tumor is an abnormal mass of cells that develops when bone cells divide uncontrollably. These are categorized into two primary types: Benign (non-cancerous, does not spread) and Malignant (cancerous, aggressive growth). Our model is designed to differentiate between these morphological patterns to assist in early diagnosis." 
          />
          <FAQItem 
            q="What is the scope of bone abnormality detection?" 
            a="This system utilizes automated deep learning to identify orthopedic anomalies such as fractures and tumors within radiographic images, reducing the need for manual preliminary screening." 
          />
          <FAQItem 
            q="How are bone fractures identified?" 
            a="Bone fractures involve structural breaks or cracks due to trauma or disease. Orthovision employs an ensemble architecture to detect these with 93.3% accuracy." 
          />
          <FAQItem 
            q="Can the system differentiate tumor types?" 
            a="Yes, the model is trained to classify bone lesions as either benign (non-cancerous) or malignant (cancerous) based on morphological features." 
          />
          <FAQItem 
            q="What is the primary objective of Orthovision?" 
            a="The goal is to support radiologists by providing high-speed, explainable triage for radiographic cases using an EfficientNet-B0 and ResNet-18 ensemble." 
          />
          <FAQItem 
            q="What defines the innovation in Orthovision?" 
            a="Innovation lies in the dual-branch deep learning architecture combined with Grad-CAM++ visualization for clinical explainability and transparency." 
          />
        </div>
      </Modal>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 md:px-6 lg:grid-cols-2">
        <div>
          <SectionHeading
            eyebrow="Research Methodology"
            title="A comprehensive radiology triage research framework."
            text="The project integrates dataset management, advanced architecture, and high-performance computing for clinical research."
            align="left"
            compact
          />

          <div className="mt-8 space-y-6">
            <MethodItem icon="database" title="Dataset Composition" text="The system uses the BTRXD dataset, encompassing fracture, non-affected, benign tumor, and malignant tumor classes." />
            <MethodItem icon="cpu" title="Compute Infrastructure" text="An ensemble of EfficientNet-B0 and ResNet-18 was trained with specialized attention layers for Grad-CAM++ output." />
            
            <div className="pt-4">
              <button
                type="button"
                onClick={() => setIsFAQOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:border-cyan-200/30 hover:bg-white/10 light-faq-btn"
              >
                <Icon name="book" className="h-4 w-4 text-cyan-300" />
                Technical FAQ
              </button>
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-lg p-6">
          <div className="mb-8 border-b border-white/10 pb-4 font-mono text-sm text-cyan-100">ARCH_DIAGRAM_SIMPLIFIED</div>
          <div className="space-y-5">
            {["Input Radiograph (224x224x3)", "EfficientNet-B0 Branch", "ResNet-18 Branch", "Ensemble Weight Fusion", "4-Class Softmax Output"].map((layer, index) => (
              <div key={layer} className="flex items-center gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyan-300/25 bg-cyan-300/10 font-mono text-xs text-cyan-100">
                  L{index + 1}
                </span>
                <span className="flex min-h-11 flex-1 items-center rounded-lg border border-white/10 bg-white/[0.03] px-4 font-mono text-sm text-slate-300">
                  {layer}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function FAQItem({ q, a }: { q: string; a: string }) {
  return (
    <div className="border-b border-white/5 pb-5 last:border-0">
      <h4 className="font-mono text-xs font-bold text-cyan-200 uppercase mb-2">{q}</h4>
      <p className="text-sm leading-7 text-slate-300">{a}</p>
    </div>
  );
}

function MethodItem({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <div className="flex gap-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-cyan-300/20 bg-cyan-300/10 text-cyan-100">
        <Icon name={icon} className="h-5 w-5" />
      </div>
      <div>
        <h3 className="text-lg font-bold">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-slate-400">{text}</p>
      </div>
    </div>
  );
}

function ContactSection() {
  const [form, setForm] = useState({ name: "", institution: "", email: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) nextErrors.name = "Name is required";
    if (!form.institution.trim()) nextErrors.institution = "Institution is required";
    if (!form.email.trim()) nextErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = "Enter a valid email";
    if (!form.message.trim()) nextErrors.message = "Please describe your inquiry";
    return nextErrors;
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) setSubmitted(true);
  };

  const inputClass = (field: keyof typeof form) =>
    `w-full rounded-lg border bg-black/40 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/60 ${
      errors[field] ? "border-rose-300/50" : "border-white/10"
    }`;

  return (
    <section className="py-24">
      <div className="mx-auto max-w-5xl px-4 md:px-6">
        <div className="glass-panel rounded-lg p-6 md:p-10">
          <SectionHeading
            eyebrow="Access the Research"
            title="Request model data or technical collaboration."
            text="Please provide your institutional details for access to the specialized orthopedic model or architectural documentation."
            compact
          />

          {submitted ? (
            <div className="mx-auto mt-10 flex max-w-xl flex-col items-center gap-5 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-emerald-300/25 bg-emerald-300/10 text-emerald-200">
                <Icon name="check" className="h-8 w-8" />
              </div>
              <h3 className="text-2xl font-bold">Request Transmitted</h3>
              <p className="text-sm leading-6 text-slate-400">
                Thank you, <span className="text-cyan-100">{form.name}</span>. A confirmation has been sent to {form.email}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setForm({ name: "", institution: "", email: "", message: "" });
                }}
                className="rounded-lg border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Send Another Request
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-10 space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Researcher Name" error={errors.name}>
                  <input className={inputClass("name")} value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Dr. John Smith" />
                </Field>
                <Field label="Institution" error={errors.institution}>
                  <input
                    className={inputClass("institution")}
                    value={form.institution}
                    onChange={(event) => setForm((current) => ({ ...current, institution: event.target.value }))}
                    placeholder="Medical University"
                  />
                </Field>
              </div>
              <Field label="Institutional Email" error={errors.email}>
                <input className={inputClass("email")} type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} placeholder="jsmith@medical.edu" />
              </Field>
              <Field label="Nature of Inquiry" error={errors.message}>
                <textarea
                  className={`${inputClass("message")} min-h-32 resize-none`}
                  value={form.message}
                  onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))}
                  placeholder="Details regarding your research or clinical interest..."
                />
              </Field>
              <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-300 px-5 py-4 text-sm font-bold text-slate-950 transition hover:bg-cyan-200">
                <Icon name="send" className="h-4 w-4" />
                Transmit Request
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block font-mono text-xs text-slate-400">{label}</span>
      {children}
      {error && <span className="mt-2 block font-mono text-xs text-rose-200">{error}</span>}
    </label>
  );
}

function Footer() {
  const socialIcons: IconName[] = ["facebook", "instagram", "twitter", "linkedin", "github"];

  return (
    <footer className="border-t border-white/10 bg-black/40 py-12">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 text-sm text-slate-400 md:grid-cols-[1.5fr_1fr_1fr] md:px-6">
        <div>
          <div className="mb-4 flex items-center gap-2 text-white">
            <Icon name="activity" className="h-6 w-6 text-cyan-200" />
            <span className="font-mono text-lg font-bold">Orthovision</span>
          </div>
          <p className="max-w-md leading-6">
            A research-driven deep learning initiative focused on automated orthopedic diagnostic triage and radiographic analysis.
          </p>

          {/* Social Icons Section with Hover Effect */}
          <div className="mt-6 flex gap-4">
            {socialIcons.map((social) => (
              <div 
                key={social}
                className="cursor-pointer text-slate-500 transition-colors duration-300 hover:text-cyan-300"
                title={social}
              >
                <Icon name={social} className="h-5 w-5" />
              </div>
            ))}
          </div>
        </div>
        <FooterLinks title="Documentation" links={["Architecture", "Methodology", "Dataset Analysis", "Clinical Evaluation"]} />
        <FooterLinks title="Navigation" links={["Inference Engine", "Performance Data", "Research Library", "Portal"]} />
      </div>
      <div className="mx-auto mt-10 flex max-w-7xl flex-col justify-between gap-3 border-t border-white/10 px-4 pt-6 font-mono text-xs text-slate-500 md:flex-row md:px-6">
        <p>{new Date().getFullYear()} Orthovision Research Project</p>
        <p className="text-cyan-200">SYSTEM STATUS: OPERATIONAL</p>
      </div>
    </footer>
  );
}

function FooterLinks({ title, links }: { title: string; links: string[] }) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-bold text-white">{title}</h3>
      <ul className="space-y-2">
        {links.map((link) => (
          <li key={link}>
            <a href={link === "Inference Engine" ? "#platform" : "#research"} className="transition hover:text-cyan-200">
              {link}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  text,
  align = "center",
  compact = false,
}: {
  eyebrow: string;
  title: string;
  text: string;
  align?: "center" | "left";
  compact?: boolean;
}) {
  return (
    <div className={`${compact ? "" : "mb-14"} ${align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}`}>
      <p className="mb-3 font-mono text-xs font-bold uppercase text-cyan-100">{eyebrow}</p>
      <h2 className="text-3xl font-bold text-white md:text-5xl">{title}</h2>
      <p className="mt-4 text-base leading-7 text-slate-400 md:text-lg">{text}</p>
    </div>
  );
}

function Modal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="glass-panel max-h-[84vh] w-full max-w-4xl overflow-y-auto rounded-lg p-5 md:p-6">
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <h2 className="font-mono text-lg font-bold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10"
            aria-label="Close dialog"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}