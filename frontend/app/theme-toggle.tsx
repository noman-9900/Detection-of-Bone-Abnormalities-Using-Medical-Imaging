"use client";
import { useEffect, useState } from "react";

const DARK_STYLES = `
  body {
    background: #0d0a1a !important;
    color: #f1eeff !important;
  }

  body::after {
    content: "" !important;
    position: fixed !important;
    inset: 0 !important;
    background: url("/generated_images/tech-bg.jpg") center center / cover no-repeat !important;
    opacity: 0.12 !important;
    z-index: -1 !important;
    pointer-events: none !important;
  }

  /* === ABOUT PAGE BACKGROUND === */
  main.min-h-screen.bg-black {
    background: transparent !important;
  }

  /* === ABOUT CARDS === */
  main.min-h-screen .rounded-3xl,
  main.min-h-screen .rounded-2xl,
  main.min-h-screen .bg-black {
    background: linear-gradient(135deg, rgba(20,10,50,0.97), rgba(30,15,65,0.99)) !important;
    border: 1px solid rgba(167,139,250,0.35) !important;
    box-shadow: 0 0 24px rgba(124,58,237,0.1), inset 0 1px 0 rgba(167,139,250,0.06) !important;
  }

  main.min-h-screen .bg-white\/5 {
    background: rgba(124,58,237,0.12) !important;
  }

  /* === HEADINGS === */
  main.min-h-screen h1 {
    color: #ffffff !important;
    text-shadow: 0 2px 4px rgba(0,0,0,0.3) !important;
  }
  main.min-h-screen h2,
  main.min-h-screen h3 {
    color: #f1eeff !important;
  }

  /* === TEXT === */
  main.min-h-screen p,
  main.min-h-screen span,
  main.min-h-screen .text-gray-300,
  main.min-h-screen .text-gray-600,
  main.min-h-screen .text-purple-900 {
    color: #ddd6fe !important;
  }

  /* === YELLOW → PURPLE CONVERSIONS === */
  main.min-h-screen .text-yellow-400 {
    color: #c084fc !important;
  }

  main.min-h-screen .bg-yellow-400 {
    background: linear-gradient(135deg, #7c3aed, #a78bfa) !important;
    color: #ffffff !important;
  }

  main.min-h-screen .border-yellow-400 {
    border-color: #a78bfa !important;
    box-shadow: 0 0 16px rgba(167,139,250,0.4) !important;
  }
  
  /* === ANALYZE PAGE === */
  main.relative.min-h-screen .rounded-lg.border {
    background: linear-gradient(135deg, rgba(15,10,35,0.85), rgba(124,58,237,0.1)) !important;
    border: 1px solid rgba(167,139,250,0.2) !important;
  }

  /* === RESULTS PAGE === */
  .rounded-2xl {
    background: linear-gradient(135deg, rgba(15,10,35,0.85), rgba(20,13,50,0.9)) !important;
    border: 1px solid rgba(167,139,250,0.1) !important;
  }
    
`;

const LIGHT_STYLES = `
  body {
    position: relative !important;
    color: #1e1b4b !important;
    background: #ede9fe !important;
    z-index: 0 !important;
  }
   .fixed.inset-0.-z-10 {
  display: none !important;
}
  .hero-card-3d {
    border: 2px solid rgba(109,40,217,0.35) !important;
    box-shadow: 0 8px 40px rgba(109,40,217,0.12) !important;
  }

  .hero-card-3d > div {
    border: 1.5px solid rgba(109,40,217,0.55) !important;
  }

  .hero-card-3d .border-white\/10 {
    border: 1.5px solid rgba(109,40,217,0.65) !important;
  }

  #performance .glass-panel svg line {
    stroke: rgba(0,0,0,0.15) !important;
    stroke-width: 1.5px !important;
  }

  #performance .bg-white\/10 {
    background: rgba(0,0,0,0.1) !important;
  }

  .hero-card-3d .scan-line {
    background: #7c3aed !important;
    opacity: 0.5 !important;
    box-shadow: 0 0 10px rgba(124,58,237,0.45) !important;
  }

 body::before {
  content: "" !important;
  position: fixed !important;
  inset: 0 !important;
  background: url("/background.jpg") center center / cover no-repeat fixed !important;
  opacity: 0 !important;
  z-index: -1 !important;
  pointer-events: none !important;
}

body.page-about::before,
body.page-analyze::before,
body.page-results::before {
  opacity: 0.4 !important;
}

  main { background: transparent !important; }

  .page-backdrop {
    background: transparent !important;
    opacity: 1 !important;
  }

  .glass-panel,
  div[class*="border-white"] {
    border-color: rgba(124,58,237,0.3) !important;
  }

  .page-backdrop::before { display: none !important; }
   img.fixed { display: none !important; }
   img[style*="position: fixed"] { display: none !important; }
  .fixed.inset-0.z-0 { display: none !important; }

  .glass-panel {
    background: rgba(237,233,254,0.88) !important;
    border: 1px solid rgba(167, 139, 250, 0.25) !important;
    box-shadow: 0 4px 24px rgba(124,58,237,0.08),
                0 1px 4px rgba(0,0,0,0.04) !important;
    backdrop-filter: blur(10px) !important;
  }

  .bg-black\\/40,
  .bg-black\\/30,
  .bg-black\\/50 {
    background: rgba(255,255,255,0.78) !important;
    border-color: rgba(167,139,250,0.18) !important;
  }

  .border-white\\/10 {
    border-color: rgba(167,139,250,0.18) !important;
  }

  .text-white { color: #0f172a !important; }
  .text-slate-100 { color: #1e293b !important; }
  .text-slate-300 { color: #334155 !important; }
  .text-slate-400 { color: #475569 !important; }
  .text-slate-500 { color: #64748b !important; }
  h1, h2, h3, h4 { color: #2e1065 !important; }
  p { color: #334155 !important; }

  .font-mono { color: #7c3aed !important; }

  .nav-link { color: #334155 !important; }
  .nav-link:hover { color: #7c3aed !important; }

  .analyze-btn {
    background: linear-gradient(135deg, rgba(167,139,250,0.2), rgba(124,58,237,0.14)) !important;
    border: 1px solid rgba(124,58,237,0.4) !important;
    color: #4c1d95 !important;
  }

  .logo-icon {
    background: rgba(124,58,237,0.08) !important;
    border-color: rgba(124,58,237,0.2) !important;
    color: #7c3aed !important;
  }

  .logo-text {
    background: linear-gradient(135deg, #1e293b, #7c3aed) !important;
    -webkit-background-clip: text !important;
    -webkit-text-fill-color: transparent !important;
  }

  ::-webkit-scrollbar-track { background: #f5f3ff !important; }
  ::-webkit-scrollbar-thumb { background: linear-gradient(180deg, #7c3aed, #6d28d9) !important; }

  input, textarea, select {
    background: rgba(255,255,255,0.82) !important;
    border-color: rgba(167,139,250,0.25) !important;
    color: #0f172a !important;
  }

  input::placeholder { color: #94a3b8 !important; }
  
section.border-y.py-24 {
    background: linear-gradient(135deg, #a69bda, #8172c3, #7059ca) !important;
  }

  section.border-y.py-24 h2,
  section.border-y.py-24 p {
    color: #150224 !important;
  }

  .flex.h-12.w-12.shrink-0,
  .flex.h-14.w-14 {
    background: rgba(109,40,217,0.12) !important;
    border-color: rgba(109,40,217,0.35) !important;
    color: #6d28d9 !important;
  }

  header {
    background: rgba(245,243,255,0.92) !important;
    border-bottom: 1px solid rgba(124,58,237,0.2) !important;
    backdrop-filter: blur(12px) !important;
  }

  .light-faq-btn {
    border-color: rgba(124,58,237,0.38) !important;
    background: rgba(124,58,237,0.07) !important;
    color: #1e293b !important;
    transition: all 0.3s ease !important;
  }

  .light-faq-btn:hover {
    border-color: #7c3aed !important;
    background: rgba(124,58,237,0.12) !important;
    color: #7c3aed !important;
    box-shadow: 0 0 16px rgba(124,58,237,0.4),
                0 0 32px rgba(124,58,237,0.2),
                0 0 48px rgba(124,58,237,0.08) !important;
  }

  #performance h2 { color: #0f172a !important; }
  #performance p { color: #334155 !important; }
  #performance .font-mono { color: #1e293b !important; }
  #performance .bg-white\/10 { background: rgba(0,0,0,0.1) !important; }

  #performance .inline-flex {
    background: rgba(255,255,255,0.88) !important;
    border-color: rgba(124,58,237,0.22) !important;
    color: #1e293b !important;
  }

  #performance .glass-panel {
    background: rgba(255,255,255,0.92) !important;
    border: 1px solid rgba(124,58,237,0.18) !important;
  }

  #performance svg text { fill: #475569 !important; }

  main.min-h-screen h1,
  main.min-h-screen h2,
  main.min-h-screen h3 {
    color: #2e1065 !important;
  }

  main.min-h-screen p,
  main.min-h-screen .text-gray-300 {
    color: #1e2836 !important;
  }
  
  main.min-h-screen .text-white { color: #6d28d9 !important; }

  main.min-h-screen .rounded-3xl,
  main.min-h-screen .rounded-2xl {
    background: rgba(237,233,254,0.9) !important;
    border: 1px solid rgba(124,58,237,0.6) !important;
  }
  .disclaimer {
  background: rgba(245,158,11,0.12) !important;
  border: 1px solid rgba(245,158,11,0.4) !important;
}

.disclaimer p,
.disclaimer * {
  color: #1e1b4b !important;
  text-shadow: none !important;
}
  main.min-h-screen .border-yellow-400 { border-color: #7c3aed !important; }
  main.min-h-screen .text-yellow-400 { color: #4c1d95 !important; }


  /* NEON CARDS — light theme override */
.neon-card {
  background: rgba(245, 243, 255, 0.92) !important;
  border: 1px solid rgba(124, 58, 237, 0.25) !important;
  box-shadow:
    0 4px 24px rgba(124, 58, 237, 0.08),
    0 1px 4px rgba(0,0,0,0.04) !important;
}

.neon-card::before {
  background: linear-gradient(90deg, transparent, rgba(124,58,237,0.4), transparent) !important;
}

/* STAT CARDS */
.stat-card {
  background: rgba(255, 255, 255, 0.88) !important;
  border: 1px solid rgba(95, 40, 189, 0.27) !important;
}

/* Upload zone */
.upload-zone {
  background: rgba(210, 204, 235, 0.8) !important;
  border-color: rgba(124, 58, 237, 0.3) !important;
}

/* Preview wrap */
.preview-wrap {
  background: rgba(245, 243, 255, 0.8) !important;
  border-color: rgba(124, 58, 237, 0.2) !important;
}

/* Text inside cards */
.neon-card h1,
.neon-card h2,
.neon-card p,
.neon-card span,
.stat-card p {
  color: #1e1b4b !important;
  -webkit-text-fill-color: #1e1b4b !important;
}

/* Page title gradient fix */
.page-title {
  background: linear-gradient(135deg, #2e1065, #6d28d9, #7c3aed) !important;
  -webkit-background-clip: text !important;
  -webkit-text-fill-color: transparent !important;
  background-clip: text !important;
}
  .stat-card {
  background: rgba(255, 255, 255, 0.88) !important;
  border: 1px solid rgba(124, 58, 237, 0.18) !important;
}

.stat-card * {
  color: #1e1b4b !important;
  -webkit-text-fill-color: #1e1b4b !important;
}

/* Preview header text */
.preview-header {
  color: #1e1b4b !important;
  border-bottom-color: rgba(124, 58, 237, 0.2) !important;
  background: rgba(237, 233, 254, 0.6) !important;
}

/* Analyze X-ray button */
.btn-primary {
  color: #4c1d95 !important;
  border-color: rgba(124, 58, 237, 0.6) !important;
  background: linear-gradient(135deg, rgba(124,58,237,0.15), rgba(167,139,250,0.1)) !important;
}
.btn-primary:hover:not(:disabled) {
  color: #2e1065 !important;
}

/* Reset button */
.btn-secondary {
  color: #4c1d95 !important;
  border-color: rgba(124, 58, 237, 0.4) !important;
}
.btn-secondary:hover {
  color: #2e1065 !important;
}

/* Upload zone text */
.upload-zone h2 {
  color: #1e1b4b !important;
}
.upload-zone p {
  color: #6d28d9 !important;
}

/* Drop X-ray Here heading */
.analyze-page h2 {
  color: #1e1b4b !important;
  -webkit-text-fill-color: #1e1b4b !important;
}
`;

const SunIcon = ({ opacity }: { opacity: number }) => (
  <svg
    width="18" height="18" viewBox="0 0 24 24" fill="none"
    style={{ transition: "opacity 0.3s", opacity }}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="4.2" fill="currentColor" />
    <path d="M12 2.5 L12.6 5.5 L11.4 5.5 Z" fill="currentColor" />
    <path d="M12 21.5 L12.6 18.5 L11.4 18.5 Z" fill="currentColor" />
    <path d="M2.5 12 L5.5 12.6 L5.5 11.4 Z" fill="currentColor" />
    <path d="M21.5 12 L18.5 12.6 L18.5 11.4 Z" fill="currentColor" />
    <path d="M4.93 4.93 L7.05 6.34 L6.34 7.05 Z" fill="currentColor" />
    <path d="M19.07 19.07 L16.95 17.66 L17.66 16.95 Z" fill="currentColor" />
    <path d="M19.07 4.93 L17.66 7.05 L16.95 6.34 Z" fill="currentColor" />
    <path d="M4.93 19.07 L6.34 16.95 L7.05 17.66 Z" fill="currentColor" />
  </svg>
);

const MoonIcon = ({ opacity }: { opacity: number }) => (
  <svg
    width="18" height="18" viewBox="0 0 24 24" fill="none"
    style={{ transition: "opacity 0.3s", opacity }}
    aria-hidden="true"
  >
    <path
      d="M17.5 14.5 A7 7 0 1 1 9.5 6.5 A5 5 0 0 0 17.5 14.5 Z"
      fill="currentColor"
    />
    <circle cx="18.5" cy="6" r="0.9" fill="currentColor" />
    <circle cx="20.5" cy="10" r="0.6" fill="currentColor" />
    <circle cx="16.5" cy="4" r="0.5" fill="currentColor" />
  </svg>
);

export default function ThemeToggle() {
  const [dark, setDark] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
  const saved = localStorage.getItem("theme");
  if (saved === "light") {
    setDark(false);
    applyStyles("light-theme-styles", LIGHT_STYLES);
  } else {
    applyStyles("dark-theme-styles", DARK_STYLES);
  }
}, []);

  const applyStyles = (id: string, css: string) => {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement("style");
      el.id = id;
      document.head.appendChild(el);
    }
    el.textContent = css;
  };

  const removeStyles = (id: string) => {
    document.getElementById(id)?.remove();
  };

const toggle = () => {
  setDark((prev) => {
    const next = !prev;
    if (next) {
      removeStyles("light-theme-styles");
      applyStyles("dark-theme-styles", DARK_STYLES); 
      localStorage.setItem("theme", "dark");
    } else {
      removeStyles("dark-theme-styles"); 
      applyStyles("light-theme-styles", LIGHT_STYLES);
      localStorage.setItem("theme", "light");
    }
    return next;
  });
};

  const sunOpacity = dark ? 0.25 : 1;
  const moonOpacity = dark ? 1 : 0.25;
  const whiteGlow = "0 0 12px rgba(167,139,250,0.3)";

  return (
    <button
      onClick={toggle}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0px",
        
        padding: "5px 8px 5px 8px",
        cursor: "pointer",
        transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
        background: "transparent",
        color: "#ffffff",
        transform: isHovered ? "translateY(-1px)" : "translateY(0)",
      }}
    >
      <span style={{ display: "flex", alignItems: "center", padding: "0 6px", color: dark ? "#c4b5fd" : "#000000" }}>
        <SunIcon opacity={sunOpacity} />
      </span>

      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          width: "46px",
          height: "24px",
          borderRadius: "50px",
          background: "transparent",
          border: "1px solid rgba(167,139,250,0.28)",
          position: "relative",
          transition: "all 0.3s ease",
          flexShrink: 0,
        }}
      >
        <span
          style={{
            width: "18px",
            height: "18px",
            borderRadius: "50%",
            background: dark ? "#a78bfa" : "#7c3aed",
            position: "absolute",
            top: "2px",
            left: dark ? "24px" : "2px",
            transition: "left 0.35s cubic-bezier(0.4,0,0.2,1)",
            boxShadow: dark ? "0 0 8px rgba(167,139,250,0.5)" : "0 1px 4px rgba(0,0,0,0.2)",
          }}
        />
      </span>

      <span style={{ display: "flex", alignItems: "center", padding: "0 6px", color: dark ? "#c4b5fd" : "#000000" }}>
        <MoonIcon opacity={moonOpacity} />
      </span>
    </button>
  );
}