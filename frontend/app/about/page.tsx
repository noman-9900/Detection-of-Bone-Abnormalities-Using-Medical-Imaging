// app/about/page.tsx
"use client";
import Link from 'next/link';
import Image from "next/image";
import { useEffect } from "react";
import {
  Brain,
  Activity,
  ShieldCheck,
  Upload,
  Cpu,
  Stethoscope,
  BarChart3,
  CheckCircle,
} from "lucide-react";

const features = [
  "Fracture Detection",
  "Bone Tumor Classification",
  "Benign vs Malignant Prediction",
  "X-ray Image Upload",
  "Real-Time AI Analysis",
  "Medical Decision Support",
];

const technologies = [
  "Python",
  "TensorFlow",
  "EfficientNet-B0",
  "ResNet-18",
  "FastAPI",
  "Next.js",
  "Tailwind CSS",
  "Deep Learning",
];

const teamMembers = {
  supervisors: [
    {
      name: "Mr. Zaeem Nazir",
      role: "Project Supervisor",
      image: "/team/zaeem.jpg", 
      description:
        "Provided exceptional guidance and supervision throughout the entire project. Despite his responsibilities as Head of Department, Mr. Zaeem consistently dedicated his time and support, offering invaluable direction that shaped this Project.",
    },
    {
      name: "Ms. Ayesha",
      role: "Co-Supervisor",
      image: "/team/ayesha.jfif",
      description:
        "Provided academic co-supervision, project guidance, research direction, and valuable support throughout the development of the Bone Abnormality Detection System.",
    },
  ],
  members: [
    {
      name: "Muhammad Noman Khan",
      role: "Frontend Designer",
      image: "/team/noman.jpeg",
      description:
        "Responsible for designing the frontend interface of OrthoVision with a modern, professional, and user-friendly experience for doctors and researchers.",
    },
    {
      name: "Maham Shahzadi",
      role: "Backend Designer",
      image: "/team/maham.jfif",
      description:
        "Developed the backend architecture, AI model integration, prediction workflow, and ensured smooth communication between frontend and medical diagnosis system.",
    },
    {
      name: "Anamta",
      role: "Frontend Manager & Documentation",
      image: "/team/anamta.jfif",
      description:
        "Managed frontend structure, project documentation, reports, and ensured proper workflow alignment across the entire Final Year Project development.",
    },
  ],
};
export default function AboutPage() {
  
  useEffect(() => {
    document.body.classList.add("page-about");
    return () => {
      document.body.classList.remove("page-about");
    };
  }, []);

  return (
    <main className="min-h-screen text-white" style={{background: "transparent"}}>
      {/* HERO SECTION */}
      <div className="fixed inset-0 -z-10 opacity-20" style={{background: "url('/generated_images/tech-bg.jpg') center/cover no-repeat"}} />
      <div className="fixed inset-0 -z-10 bg-[#0a1628]/85" />
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="mx-auto max-w-7xl px-6 py-24 lg:px-8">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-yellow-400">
            About OrthoVision
          </p>

          <h1 className="max-w-4xl text-4xl font-bold leading-tight md:text-6xl">
            AI-Powered Bone Abnormality Detection System
          </h1>

          <p className="mt-8 max-w-3xl text-lg leading-8 font-bold text-gray-300">
            OrthoVision is an intelligent medical imaging platform developed to
            detect bone abnormalities such as fractures and bone tumors using
            advanced Deep Learning models. Our system helps improve diagnosis
            speed, accuracy, and clinical decision-making by providing a
            reliable AI-powered second opinion for healthcare professionals.
          </p>
        </div>
      </section>

      {/* MISSION + VISION */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-8">
            <Brain className="mb-4 h-10 w-10 text-yellow-400" />
            <h2 className="text-2xl font-bold">Our Mission</h2>
            <p className="mt-4 text-gray-300 leading-7">
              Our mission is to assist healthcare professionals by providing
              fast, accurate, and reliable AI-based bone abnormality detection
              for better diagnosis and improved patient outcomes.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-8">
            <Activity className="mb-4 h-10 w-10 text-yellow-400" />
            <h2 className="text-2xl font-bold">Our Vision</h2>
            <p className="mt-4 text-gray-300 leading-7">
              Our vision is to transform traditional bone diagnosis into an
              intelligent, automated, and accessible healthcare solution for
              hospitals, clinics, and future medical systems.
            </p>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="py-20" style={{background: "rgba(14,116,144,0.08)"}}>
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <h2 className="text-center text-4xl font-bold">
            Key Features of OrthoVision
          </h2>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <div
                key={index}
                className="rounded-2xl border border-white/10 bg-black p-6 shadow-lg transition hover:scale-105"
              >
                <CheckCircle className="mb-4 h-8 w-8 text-yellow-400" />
                <h3 className="text-lg font-semibold">{feature}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TECHNOLOGIES */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <h2 className="text-center text-4xl font-bold">
          Technologies We Used
        </h2>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {technologies.map((tech, index) => (
            <div
              key={index}
              className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center font-semibold transition hover:scale-105"
            >
              <Cpu className="mx-auto mb-4 h-8 w-8 text-yellow-400" />
              {tech}
            </div>
          ))}
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="bg-white/5 py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <h2 className="text-center text-4xl font-bold">
            Why Choose OrthoVision
          </h2>

          <div className="mt-14 grid gap-8 md:grid-cols-3">
            <div className="rounded-3xl border border-white/10 p-8">
              <ShieldCheck className="mb-4 h-10 w-10 text-yellow-400" />
              <h3 className="text-xl font-bold">High Accuracy</h3>
              <p className="mt-3 text-gray-300">
                Built using advanced transfer learning models with strong
                validation performance for reliable medical predictions.
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 p-8">
              <Upload className="mb-4 h-10 w-10 text-yellow-400" />
              <h3 className="text-xl font-bold">Real-Time Prediction</h3>
              <p className="mt-3 text-gray-300">
                Upload X-ray images and receive instant AI-based abnormality
                detection for fast clinical support.
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 p-8">
              <Stethoscope className="mb-4 h-10 w-10 text-yellow-400" />
              <h3 className="text-xl font-bold">Medical Support</h3>
              <p className="mt-3 text-gray-300">
                Designed as a second opinion system to assist radiologists and
                doctors in critical diagnosis decisions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <h2 className="text-center text-4xl font-bold">Project Statistics</h2>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            "93% Validation Accuracy",
            "4 Bone Classes Supported",
            "Real-Time Prediction",
            "AI-Powered Diagnosis",
          ].map((item, index) => (
            <div
              key={index}
              className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center"
            >
              <BarChart3 className="mx-auto mb-4 h-8 w-8 text-yellow-400" />
              <p className="font-semibold">{item}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TEAM SECTION */}
<section className="bg-white/5 py-20">
  <div className="mx-auto max-w-7xl px-6 lg:px-8">
    <h2 className="text-center text-4xl font-bold">
      Meet Our Project Team
    </h2>

    <p className="mx-auto mt-4 max-w-3xl text-center text-gray-300">
      Developed as a Final Year Project by Computer Science students with
      a strong focus on Artificial Intelligence, Medical Imaging, and
      Healthcare Innovation.
    </p>

    {/* Supervisors Row - centered 2 cards */}
    <div className="mt-16 flex justify-center gap-8 flex-wrap">
      {teamMembers.supervisors.map((member, index) => (
        <div
          key={index}
          className="rounded-3xl border border-white/10 bg-black p-6 text-center shadow-lg w-full max-w-xs"
        >
          <div className="mx-auto mb-5 h-32 w-32 overflow-hidden rounded-full border-4 border-yellow-400">
            <Image
              src={member.image}
              alt={member.name}
              width={200}
              height={200}
              className="h-full w-full object-cover"
            />
          </div>
          <h3 className="text-xl font-bold">{member.name}</h3>
          <p className="mt-2 font-medium text-yellow-400">{member.role}</p>
          <p className="mt-4 text-sm leading-7 text-gray-300">{member.description}</p>
        </div>
      ))}
    </div>

    {/* Members Row - 3 cards */}
    <div className="mt-8 grid gap-8 md:grid-cols-3">
      {teamMembers.members.map((member, index) => (
        <div
          key={index}
          className="rounded-3xl border border-white/10 bg-black p-6 text-center shadow-lg"
        >
          <div className="mx-auto mb-5 h-32 w-32 overflow-hidden rounded-full border-4 border-yellow-400">
            <Image
              src={member.image}
              alt={member.name}
              width={200}
              height={200}
              className="h-full w-full object-cover"
            />
          </div>
          <h3 className="text-xl font-bold">{member.name}</h3>
          <p className="mt-2 font-medium text-yellow-400">{member.role}</p>
          <p className="mt-4 text-sm leading-7 text-gray-300">{member.description}</p>
        </div>
      ))}
    </div>
  </div>
</section>
    
      {/* DISCLAIMER */}
      <section className="mx-auto max-w-5xl px-6 py-20 text-center">
        <h2 className="text-3xl font-bold">Medical Disclaimer</h2>

        <p className="mt-6 rounded-2xl border border-yellow-400/20 bg-yellow-400/10 p-8 text-lg leading-8 text-gray-300">
          This platform is developed for research and educational purposes only.
          Final medical decisions should always be reviewed and confirmed by
          qualified healthcare professionals and certified radiologists.
        </p>
      </section>

      {/* CTA */}
      <section className="border-t border-white/10 py-20 text-center">
        <div className="mx-auto max-w-4xl px-6">
          <h2 className="text-4xl font-bold">
            Experience the Future of Bone Diagnosis
          </h2>

          <p className="mt-6 text-lg text-gray-300">
            Upload your X-ray image and let OrthoVision help provide fast,
            intelligent, and reliable abnormality detection powered by AI.
          </p>
          <Link href="/analyze">
            <button className="mt-8 rounded-xl bg-yellow-400 px-8 py-4 font-bold text-black transition hover:scale-105">
              Upload X-ray Now
            </button>
          </Link>
        </div>
      </section>
    </main>
  );
}