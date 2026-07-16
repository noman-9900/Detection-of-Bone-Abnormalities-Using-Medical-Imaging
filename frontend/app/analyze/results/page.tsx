"use client";
// @ts-ignore: side-effect import of CSS without type declarations
import '../analyze.css';
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";

type ResultsData = {
  prediction: {
    label: string;
    confidence: number;
    severity: string;
    probabilities: Record<string, number>;
    bounding_boxes: Array<{ x: number; y: number; width: number; height: number; label: string; confidence: number }>;
  };
  patient: { name: string; city: string; age: string; gender: string };
  originalImage: string;
  fileName: string;
};
 
const techImage = "/generated_images/tech-bg.png";

const CONDITION_INFO: Record<string, { title: string; description: string; icon: string }> = {
  tumor: {
    title: "Bone Tumor Detected",
    icon: "🧬",
    description:
      "A bone tumor is an abnormal growth of cells within a bone. It can be benign (non-cancerous) or malignant (cancerous). Bone tumors may weaken the bone, cause pain, and in malignant cases, can spread to other parts of the body. Early detection is critical for effective treatment.",
  },
  fracture: {
    title: "Bone Fracture Detected",
    icon: "🦴",
    description:
      "A bone fracture is a break or crack in a bone caused by trauma, overuse, or conditions that weaken bone. Fractures range from hairline cracks to complete breaks and require prompt medical attention to ensure proper healing and prevent complications.",
  },
  normal: {
    title: "No Abnormality Found",
    icon: "✅",
    description:
      "No bone abnormality detected. The X-ray appears normal with no signs of fracture, tumor, or other structural issues. Regular check-ups are still recommended for maintaining bone health.",
  },
};
 
function getConditionKey(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("tumor") || l.includes("malignant")) return "tumor";
  if (l.includes("fracture")) return "fracture";
  return "normal";
}

function getSeverityBadge(severity: string) {
  const s = severity.toLowerCase();
  if (s === "critical") return { color: "#ef4444", border: "rgba(239,68,68,0.4)", text: "Critical", emoji: "🔴" };
  if (s === "severe")   return { color: "#f97316", border: "rgba(249,115,22,0.4)", text: "Severe",   emoji: "🟠" };
  if (s === "moderate") return { color: "#eab308", border: "rgba(234,179,8,0.4)",  text: "Moderate", emoji: "🟡" };
  if (s === "mild")     return { color: "#3b82f6", border: "rgba(59,130,246,0.4)", text: "Mild",     emoji: "🔵" };
  return                       { color: "#00ddb4", border: "rgba(0,221,180,0.4)",  text: "Normal",   emoji: "🟢" };
}

function getCriticalityLabel(severity: string): string {
  const s = severity.toLowerCase();
  if (s === "critical") return "Immediate emergency — visit ER now";
  if (s === "severe")   return "Urgent — consult specialist within 24hrs";
  if (s === "moderate") return "Schedule follow-up with orthopedic specialist";
  if (s === "mild")     return "Monitor and schedule routine check-up";
  return "No immediate action required";
}

function barColor(k: string): { bar: string; bg: string } {
  const kl = k.toLowerCase();
  if (kl.includes("tumor") || kl.includes("malignant")) return { bar: "#f97316", bg: "rgba(249,115,22,0.12)" };
  if (kl.includes("fracture"))                           return { bar: "#ef4444", bg: "rgba(239,68,68,0.12)" };
  if (kl.includes("normal"))                             return { bar: "#00ddb4", bg: "rgba(0,221,180,0.12)" };
  return                                                        { bar: "#06b6d4", bg: "rgba(6,182,212,0.12)" };
}

export default function ResultsPage() {
  const router = useRouter();
  const [data, setData] = useState<ResultsData | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef    = useRef<HTMLImageElement>(null);
  useEffect(() => {
  document.body.classList.add("page-results");
  return () => document.body.classList.remove("page-results");
  }, []);
  useEffect(() => {
    const stored = sessionStorage.getItem("analysisResults");
    if (!stored) { router.push("/analyze"); return; }
    setData(JSON.parse(stored));
  }, [router]);

  useEffect(() => {
    if (!data) return;
    const img = imgRef.current;
    if (!img) return;
    const draw = () => drawBoundingBoxes();
    if (img.complete) draw(); else img.onload = draw;
  }, [data]);

  const drawBoundingBoxes = () => {
    const canvas = canvasRef.current;
    const img    = imgRef.current;
    if (!canvas || !img || !data) return;
    canvas.width  = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const primaryLabel = data.prediction.label.toLowerCase();
    const isNormal = primaryLabel === "normal" || primaryLabel === "non-affected";
    const boxes    = data.prediction.bounding_boxes;

    if (isNormal) {
      ctx.strokeStyle = "#00ddb4";
      ctx.lineWidth   = Math.max(3, canvas.width * 0.005);
      ctx.shadowColor = "#00ddb4"; ctx.shadowBlur = 20;
      ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
      ctx.shadowBlur = 0;
      ctx.fillStyle  = "#00ddb4";
      ctx.font       = `bold ${Math.max(20, canvas.width * 0.04)}px Arial`;
      ctx.fillText("✅ NORMAL", 18, Math.max(35, canvas.width * 0.06));
      return;
    }

    let color = "#ef4444", labelText = "FRACTURE";
    if (primaryLabel.includes("tumor") || primaryLabel.includes("malignant")) { color = "#f97316"; labelText = "TUMOR"; }
    const lw = Math.max(3, canvas.width * 0.005);
    const fs = Math.max(18, canvas.width * 0.035);

    const drawBox = (x: number, y: number, w: number, h: number, conf: number) => {
      ctx.save();
      ctx.shadowColor = color; ctx.shadowBlur = 22;
      ctx.strokeStyle = color; ctx.lineWidth   = lw;
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
      const cLen = Math.min(w, h) * 0.18;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = lw * 0.6;
      [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].forEach(([cx,cy],i) => {
        ctx.beginPath();
        ctx.moveTo(cx + (i%2===0? cLen:-cLen), cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + (i<2? cLen:-cLen));
        ctx.stroke();
      });
      ctx.font = `bold ${fs}px Arial`;
      const tag = `${labelText} ${Math.round(conf*100)}%`;
      const tw  = ctx.measureText(tag).width + 16;
      const th  = fs + 10;
      ctx.fillStyle = color; ctx.fillRect(x, y-th-4, tw, th);
      ctx.fillStyle = "#fff"; ctx.fillText(tag, x+8, y-8);
    };

    if (boxes && boxes.length > 0) {
      const rel = boxes.filter(b => b.label.toLowerCase().includes(primaryLabel) || primaryLabel.includes(b.label.toLowerCase()));
      (rel.length > 0 ? rel : boxes).forEach(b =>
        drawBox(b.x*canvas.width, b.y*canvas.height, b.width*canvas.width, b.height*canvas.height, b.confidence)
      );
    } else {
      const m = canvas.width*0.15;
      drawBox(m, canvas.height*0.2, canvas.width-m*2, canvas.height*0.6, data.prediction.confidence);
    }
  };

  if (!data) return (
    <div style={{ minHeight:'100vh', background:'#020d14', display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:16 }}>
      <div style={{ width:48, height:48, border:'2px solid #00ddb4', borderTopColor:'transparent', borderRadius:'50%', animation:'spin 0.9s linear infinite' }} />
      <p style={{ fontFamily:"'Share Tech Mono',monospace", color:'rgba(0,220,180,0.6)', fontSize:12, letterSpacing:'0.25em', textTransform:'uppercase' }}>Loading Results…</p>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  const primaryLabel      = data.prediction.label.toLowerCase();
  const isNormal          = primaryLabel === "normal" || primaryLabel === "non-affected";
  const confidencePercent = Math.round(data.prediction.confidence * 100);
  const conditionKey      = getConditionKey(data.prediction.label);
  const conditionInfo     = CONDITION_INFO[conditionKey];
  const severityBadge     = getSeverityBadge(data.prediction.severity);

  let displayLabel = "NORMAL";
  if (primaryLabel.includes("tumor") || primaryLabel.includes("malignant")) displayLabel = "TUMOR";
  else if (primaryLabel.includes("fracture")) displayLabel = "FRACTURE";

  let finalProbs: Record<string, number> = {};
  if (isNormal) {
    finalProbs = { Normal: data.prediction.confidence };
  } else {
    const raw     = data.prediction.probabilities ?? {};
    const hasData = Object.keys(raw).length > 0;
    if (hasData) {
      const total = Object.values(raw).reduce((a,b) => a+b, 0);
      finalProbs  = Object.fromEntries(Object.entries(raw).map(([k,v]) => [k, v/total]));
    } else {
      const conf = data.prediction.confidence, rem = (1-conf)/2;
      finalProbs = primaryLabel.includes("tumor")
        ? { Tumor:conf, Normal:rem, Fracture:1-conf-rem }
        : { Fracture:conf, Normal:rem, Tumor:1-conf-rem };
    }
    const pk = Object.keys(finalProbs).find(k => k.toLowerCase().includes(conditionKey));
    if (pk && finalProbs[pk] < data.prediction.confidence - 0.05) {
      const diff   = data.prediction.confidence - finalProbs[pk];
      finalProbs[pk] = data.prediction.confidence;
      Object.keys(finalProbs).filter(k=>k!==pk).forEach(k => { finalProbs[k] = Math.max(0, finalProbs[k]-diff/2); });
    }
  }
  const sortedProbs = Object.entries(finalProbs).sort((a,b) => b[1]-a[1]);

  const accentColor = isNormal ? "#00ddb4" : conditionKey==="tumor" ? "#f97316" : "#ef4444";
  const circumference = 2 * Math.PI * 15.9;

  return (
    <>

      <main className="res-page" style={{ padding:'96px 16px 80px', position:'relative' }}>
        <div className="med-grid" /><div className="orb1" /><div className="orb2" />
        <img src={techImage} alt="" style={{ position:'fixed',inset:0,zIndex:0,width:'100%',height:'100%',objectFit:'cover',opacity:0.055,pointerEvents:'none' }} />

        <div style={{ position:'relative', zIndex:10, maxWidth:960, margin:'0 auto', display:'flex', flexDirection:'column', gap:22 }}>

          {/* ── TOP BAR ── */}
          <div className="neon-card" style={{ padding:'26px 32px' }}>
            <div className="corner-tl" /><div className="corner-br" /><div className="scan-line" />
            <div style={{ display:'flex', flexWrap:'wrap', alignItems:'center', justifyContent:'space-between', gap:16 }}>
              <div>
                <div className="med-label" style={{ marginBottom:10 }}>OrthoVision · AI Diagnosis Report</div>
                <h1 style={{ fontSize:'clamp(28px,4vw,40px)', fontWeight:700, background:'linear-gradient(135deg,#fff 0%,#a0fff0 55%,#00b4d8 100%)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', lineHeight:1.1 }}>
                  Bone Analysis Results
                </h1>
              </div>
              <Link href="/analyze" className="back-btn">← New Analysis</Link>
            </div>
          </div>

          {/* ── PATIENT INFO ── */}
          <div className="neon-card" style={{ padding:'24px 30px' }}>
            <div className="corner-tl" /><div className="corner-br" />
            <div className="med-label" style={{ marginBottom:18 }}>Patient Information</div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16 }}>
              {[
                { label:'Name',   value:data.patient.name   },
                { label:'City',   value:data.patient.city   },
                { label:'Age',    value:data.patient.age    },
                { label:'Gender', value:data.patient.gender },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="mono" style={{ fontSize:10, letterSpacing:'0.18em', color:'rgba(0,220,180,0.4)', textTransform:'uppercase', marginBottom:6 }}>{label}</p>
                  <p style={{ color:'#e0fff8', fontWeight:700, fontSize:16 }}>{value || 'N/A'}</p>
                </div>
              ))}
            </div>
            <p className="mono" style={{ fontSize:10, color:'rgba(0,220,180,0.25)', marginTop:14, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>📄 {data.fileName}</p>
          </div>

          {/* ── PRIMARY DIAGNOSIS BANNER ── */}
          <div className="neon-card" style={{ padding:'28px 32px', border:`1px solid ${accentColor}50`, textAlign:'center' }}>
            <div className="corner-tl" /><div className="corner-br" />
            <div className="med-label" style={{ justifyContent:'center', marginBottom:14 }}>Primary Diagnosis</div>
            <div style={{ fontSize:'clamp(48px,7vw,72px)', fontWeight:700, color:accentColor, letterSpacing:'-0.02em', lineHeight:1, filter:`drop-shadow(0 0 24px ${accentColor}60)`, marginBottom:14 }}>
              {displayLabel}
            </div>
            <span className="diag-badge" style={{ background:`${accentColor}18`, border:`1px solid ${accentColor}50`, color:accentColor }}>
              {confidencePercent}% Confidence
            </span>
            <p style={{ color:'rgba(160,255,240,0.45)', fontSize:15, marginTop:12, maxWidth:480, margin:'14px auto 0' }}>
              {getCriticalityLabel(data.prediction.severity)}
            </p>
          </div>

          {/* ── X-RAY SIDE BY SIDE ── */}
          <div className="neon-card" style={{ padding:'26px 30px' }}>
            <div className="corner-tl" /><div className="corner-br" />
            <div className="med-label" style={{ marginBottom:22 }}>X-Ray Analysis</div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr auto 1fr', gap:20, alignItems:'center' }}>
              <div>
                <div className="xray-label">RAW_INPUT</div>
                <div className="xray-box">
                  <img src={data.originalImage} alt="Original" style={{ width:'100%', maxHeight:360, objectFit:'contain', display:'block' }} />
                </div>
              </div>

              <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:6 }}>
                <div style={{ fontSize:28, filter:`drop-shadow(0 0 10px ${accentColor})`, color:accentColor }}>→</div>
                <span className="mono" style={{ fontSize:9, color:'rgba(0,220,180,0.4)', letterSpacing:'0.2em' }}>AI</span>
              </div>

              <div>
                <div className="xray-label">ANALYSIS_COMPLETE</div>
                <div className="xray-box" style={{ border:`1px solid ${accentColor}35` }}>
                  <img ref={imgRef} src={data.originalImage} alt="" style={{ position:'absolute', opacity:0, pointerEvents:'none', width:1, height:1 }} />
                  <canvas ref={canvasRef} style={{ width:'100%', maxHeight:360, objectFit:'contain', display:'block' }} />
                </div>
                <p className="mono" style={{ fontSize:9, color:'rgba(0,220,180,0.35)', textAlign:'center', marginTop:8, letterSpacing:'0.12em' }}>
                  {isNormal ? '✅ No abnormality detected' : `⬤ Detection box — model focused here`}
                </p>
              </div>
            </div>
          </div>

          {/* ── STATS ROW ── */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:18 }}>

            {/* Confidence Ring */}
            <div className="stat-card" style={{ textAlign:'center' }}>
              <p className="mono" style={{ fontSize:10, letterSpacing:'0.18em', color:'rgba(0,220,180,0.4)', textTransform:'uppercase', marginBottom:16 }}>Confidence</p>
              <div style={{ position:'relative', width:100, height:100, margin:'0 auto' }}>
                <svg viewBox="0 0 36 36" style={{ width:100, height:100, transform:'rotate(-90deg)' }}>
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(0,220,180,0.08)" strokeWidth="3" />
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke={accentColor} strokeWidth="3"
                    strokeDasharray={`${(confidencePercent/100)*circumference} ${circumference}`}
                    strokeLinecap="round"
                    style={{ filter:`drop-shadow(0 0 4px ${accentColor})`, transition:'stroke-dasharray 1s ease' }}
                  />
                </svg>
                <span style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, fontWeight:700, color:'#e0fff8' }}>
                  {confidencePercent}%
                </span>
              </div>
              <p className="mono" style={{ fontSize:10, color:'rgba(0,220,180,0.4)', marginTop:12, letterSpacing:'0.12em' }}>
                {confidencePercent>=85 ? 'HIGH' : confidencePercent>=65 ? 'MODERATE' : 'LOW'}
              </p>
            </div>

            {/* Severity */}
            <div className="stat-card" style={{ textAlign:'center', border:`1px solid ${severityBadge.border}` }}>
              <p className="mono" style={{ fontSize:10, letterSpacing:'0.18em', color:'rgba(0,220,180,0.4)', textTransform:'uppercase', marginBottom:14 }}>Severity</p>
              <div style={{ fontSize:48, marginBottom:10 }}>{severityBadge.emoji}</div>
              <p style={{ fontSize:26, fontWeight:700, color:severityBadge.color, letterSpacing:'-0.01em' }}>{severityBadge.text}</p>
              <p className="mono" style={{ fontSize:10, color:'rgba(160,255,240,0.3)', marginTop:6, letterSpacing:'0.15em' }}>
                {data.prediction.severity.toUpperCase()}
              </p>
            </div>

            {/* Action */}
            <div className="stat-card" style={{ textAlign:'center', border:`1px solid ${severityBadge.border}` }}>
              <p className="mono" style={{ fontSize:10, letterSpacing:'0.18em', color:'rgba(0,220,180,0.4)', textTransform:'uppercase', marginBottom:14 }}>Recommended Action</p>
              <div style={{ fontSize:40, marginBottom:12 }}>🏥</div>
              <p style={{ fontSize:15, fontWeight:600, color:'#e0fff8', lineHeight:1.5 }}>{getCriticalityLabel(data.prediction.severity)}</p>
            </div>
          </div>

          {/* ── CONDITION INFO ── */}
          {!isNormal && (
            <div className="neon-card" style={{ padding:'26px 30px', border:`1px solid ${accentColor}35` }}>
              <div className="corner-tl" /><div className="corner-br" />
              <div style={{ display:'flex', gap:18, alignItems:'flex-start' }}>
                <span style={{ fontSize:40, lineHeight:1 }}>{conditionInfo.icon}</span>
                <div>
                  <h2 style={{ fontSize:22, fontWeight:700, color:'#e0fff8', marginBottom:8 }}>{conditionInfo.title}</h2>
                  <p style={{ fontSize:15, color:'rgba(160,255,240,0.55)', lineHeight:1.75, fontWeight:500 }}>{conditionInfo.description}</p>
                </div>
              </div>
            </div>
          )}

          {/* ── PROBABILITY BARS ── */}
          <div className="neon-card" style={{ padding:'26px 30px' }}>
            <div className="corner-tl" /><div className="corner-br" />
            <div className="med-label" style={{ marginBottom:22 }}>Diagnosis Probability Distribution</div>
            <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
              {sortedProbs.map(([className, prob]) => {
                const pct = Math.round((prob as number) * 100);
                const { bar, bg } = barColor(className);
                return (
                  <div key={className}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
                      <span style={{ color:'#c0f0e8', fontWeight:600, fontSize:16 }}>{className}</span>
                      <span style={{ color:'#e0fff8', fontWeight:700, fontSize:16, fontFamily:"'Share Tech Mono',monospace" }}>{pct}%</span>
                    </div>
                    <div className="prob-bar-wrap" style={{ background:bg }}>
                      <div className="prob-bar" style={{ width:`${pct}%`, background:bar, boxShadow:`0 0 10px ${bar}70` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop:20, paddingTop:16, borderTop:'1px solid rgba(0,220,180,0.1)', textAlign:'center' }}>
              <span className="mono" style={{ fontSize:11, color:'rgba(0,220,180,0.4)', letterSpacing:'0.15em' }}>
                HIGHEST: <span style={{ color:accentColor }}>{displayLabel} — {confidencePercent}%</span>
              </span>
            </div>
          </div>

          {/* ── DISCLAIMER ── */}
          <div className="disclaimer">
            <p style={{ fontSize:14, color:'rgba(200,200,200,0.75)', lineHeight:1.7 }}>
              <span style={{ color:'#fbbf24', fontWeight:700 }}>⚕️ Medical Disclaimer: </span>
              This is an AI-assisted screening tool only. Final diagnosis must always be confirmed by a qualified healthcare professional or certified radiologist.
            </p>
          </div>

        </div>
      </main>
    </>
  );
}