"use client";

import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import RotatingText from "./RotatingText";
import { DoctorBankLogo, GeminiSparkle } from "./GeminiBankLogo";

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.08 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
};

export default function Hero() {
  return (
    <motion.section
      variants={container}
      initial="hidden"
      animate="show"
      className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 flex flex-col items-center text-center relative z-10"
    >
      {/* Doctor Bank AI Emblem + Gemini Badge */}
      <motion.div
        variants={item}
        className="inline-flex items-center gap-2.5 rounded-full bg-surface-container border border-outline pl-2 pr-4 py-1.5 shadow-sm mb-6"
      >
        <DoctorBankLogo size={28} />
        <GeminiSparkle className="w-4 h-4" />
        <span className="text-xs sm:text-sm font-semibold text-foreground">
          Doctor Bank AI · Powered by Google Gemini 2.5 &amp; ADK
        </span>
      </motion.div>

      {/* Main Title */}
      <motion.h1
        variants={item}
        className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-foreground leading-[1.06] max-w-4xl"
      >
        Intelligent Banking,{" "}
        <span className="gemini-gradient-text block sm:inline">Reimagined with Gemini</span>
      </motion.h1>

      {/* Subtitle */}
      <motion.p
        variants={item}
        className="mt-5 text-base sm:text-lg md:text-xl text-brand-muted max-w-2xl leading-relaxed"
      >
        Doctor Bank AI combines Gemini multimodal PDF form filling, ADK specialist agents for Sri
        Lankan bank rates and loan math, and real-time Gemini Live voice conversations.
      </motion.p>

      {/* Rotating Banking Capabilities */}
      <motion.div
        variants={item}
        className="mt-7 flex flex-wrap items-center justify-center gap-2.5 text-base sm:text-xl font-bold text-foreground"
      >
        <span className="text-brand-muted font-semibold">Built for</span>
        <RotatingText
          texts={[
            "PDF Loan Applications",
            "Live Voice Banking",
            "Sri Lankan Bank Rates",
            "EMI & Affordability Math",
            "SME Financing Prep",
          ]}
          mainClassName="px-4 py-1.5 rounded-2xl bg-surface-high border border-outline text-brand-primary shadow-sm"
          staggerFrom="last"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "-120%" }}
          staggerDuration={0.02}
          splitLevelClassName="overflow-hidden pb-0.5"
          transition={{ type: "spring", damping: 30, stiffness: 400 }}
          rotationInterval={2800}
          splitBy="characters"
          auto
          loop
        />
      </motion.div>

      {/* Primary Material 3 CTAs */}
      <motion.div
        variants={item}
        className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
      >
        <Link
          href="/chat"
          className="inline-flex items-center gap-2.5 rounded-full gemini-gradient-bg gemini-pill-glow text-white px-7 py-3.5 text-sm sm:text-base font-bold hover:opacity-95 transition-opacity touch-target"
        >
          <GeminiSparkle className="w-4 h-4 brightness-200" />
          <span>Launch Banking Studio</span>
          <span aria-hidden="true">→</span>
        </Link>

        <Link
          href="/chat?mode=live"
          className="inline-flex items-center gap-2.5 rounded-full bg-surface-container hover:bg-surface-high border border-outline text-foreground px-6 py-3.5 text-sm sm:text-base font-semibold shadow-sm transition-colors touch-target"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
          <span>Gemini Live Voice</span>
        </Link>
      </motion.div>

      {/* Interactive Studio Architecture Preview Card */}
      <motion.div
        variants={item}
        className="mt-12 w-full m3-card p-5 sm:p-7 text-left shadow-xl shadow-black/5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-brand-muted">
              ADK Coordinator · @google/genai v3
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {["Gemini 2.5 Flash", "Gemini 2.5 Pro", "Gemma 3 27B", "Gemini Live API"].map((pill) => (
              <span
                key={pill}
                className="rounded-full bg-surface-high border border-outline px-2.5 py-1 text-[11px] font-semibold text-foreground"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5">
          <div className="rounded-2xl bg-surface-high/70 border border-outline p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                01 · Form Filler Agent
              </span>
              <span className="text-[11px] font-mono text-brand-muted">PDF Vision</span>
            </div>
            <p className="text-sm text-foreground font-medium">
              Reads blank loan PDFs, interviews in plain language, and fills AcroForm fields safely.
            </p>
          </div>

          <div className="rounded-2xl bg-surface-high/70 border border-outline p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-accent">
                02 · Rate Analyst Agent
              </span>
              <span className="text-[11px] font-mono text-brand-muted">Function Calling</span>
            </div>
            <p className="text-sm text-foreground font-medium">
              Calls <code className="font-mono text-xs text-brand-primary">compare_bank_rates()</code> to
              rank Sri Lankan loan &amp; FD schedules accurately.
            </p>
          </div>

          <div className="rounded-2xl bg-surface-high/70 border border-outline p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">
                03 · Loan Advisor Agent
              </span>
              <span className="text-[11px] font-mono text-brand-muted">DTI &amp; EMI</span>
            </div>
            <p className="text-sm text-foreground font-medium">
              Models monthly EMI, debt-to-income ceilings, and bank document checklists in real time.
            </p>
          </div>
        </div>
      </motion.div>
    </motion.section>
  );
}
