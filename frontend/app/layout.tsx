// @ts-ignore
import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import ThemeToggle from "./theme-toggle";

export const metadata: Metadata = {
  title: "Orthovision| Bone Abnormality Detection",
  description: "AI powered bone abnormality detection frontend with upload, explainability, and research workflow pages.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <style>{`
          .nav-link { position:relative; font-weight:500; color:#cbd5e1; transition:all 0.3s ease; text-decoration:none; }
          .nav-link:hover { color:#67e8f9; text-shadow:0 0 12px rgba(103,232,249,0.8); transform:translateY(-1px); display:inline-block; }
          .analyze-btn { display:inline-flex; align-items:center; justify-content:center; border-radius:8px; padding:8px 16px; font-size:14px; font-weight:600; color:#cffafe; transition:all 0.3s ease; background:linear-gradient(135deg,rgba(103,232,249,0.15),rgba(103,232,249,0.05)); border:1px solid rgba(103,232,249,0.3); box-shadow:0 0 20px rgba(103,232,249,0.15),inset 0 1px 0 rgba(255,255,255,0.1); text-decoration:none; }
          .analyze-btn:hover { box-shadow:0 0 35px rgba(130, 240, 255, 0.5),inset 0 1px 0 rgba(255,255,255,0.2); transform:translateY(-2px); color:#fff; }
          .logo-text { background:linear-gradient(135deg,#e2e8f0,#67e8f9); -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text; font-family:monospace; font-weight:bold; }
          .logo-icon { box-shadow:0 0 15px rgba(103,232,249,0.25); }
        `}</style>
      </head>
      <body className="min-h-screen bg-[#030712] text-slate-100 antialiased">
        <header style={{position:"fixed",left:0,right:0,top:0,zIndex:50,background:"linear-gradient(135deg,rgba(3,7,18,0.95) 0%,rgba(8,30,40,0.92) 50%,rgba(3,7,18,0.95) 100%)",borderBottom:"1px solid rgba(103,232,249,0.25)",boxShadow:"0 4px 30px rgba(103,232,249,0.08),inset 0 1px 0 rgba(255,255,255,0.04)",backdropFilter:"blur(20px)"}}>
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-6">
            <Link href="/" className="flex items-center gap-3 text-sm font-bold text-white">
              <span className="logo-icon inline-flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-300/25 bg-cyan-300/10 text-cyan-200">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
               </span>
              <span className="logo-text text-lg hidden lg:inline">Orthovision</span>
            </Link>
            <nav className="hidden items-center gap-8 text-lg md:flex">
              <Link href="/#platform" className="nav-link">Platform</Link>
              <Link href="/#performance" className="nav-link">Performance</Link>
              <Link href="/#research" className="nav-link">Research</Link>
              <Link href="/analyze" className="nav-link">Analyze</Link>
              <Link href="/about" className="nav-link">About</Link>
              
            </nav>

              <ThemeToggle />
          </div>
        </header>        
        {children}
      </body>
    </html>
  );
}