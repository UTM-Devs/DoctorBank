"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import Reveal from "./Reveal";
import { AGENTS_INFO, type ConcreteAgentId } from "@/lib/agents/types";

const SAMPLE_PROMPTS: Record<ConcreteAgentId, string> = {
  "form-filler":
    '"I uploaded my SME Business Loan PDF. Start a step-by-step interview and skip my NIC/account fields."',
  "rate-analyst":
    '"Compare the lowest housing loan rates and highest 12-month fixed deposit rates across Sri Lankan banks."',
  "loan-advisor":
    '"My monthly income is LKR 280,000 with LKR 35,000 existing debt. How much housing loan can I safely afford?"',
};

export default function AgentsShowcase() {
  const [selected, setSelected] = useState<ConcreteAgentId>("form-filler");
  const active = AGENTS_INFO.find((a) => a.id === selected) ?? AGENTS_INFO[0];

  return (
    <section id="agents" className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 mt-24 md:mt-32">
      <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-brand-primary mb-2">
            Agent Development Kit (ADK) Pattern
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground">
            Multi-Agent Banking Orchestration
          </h2>
        </div>
        <p className="text-sm sm:text-base text-brand-muted max-w-md">
          Every prompt is routed by our ADK Coordinator to a specialized Gemini sub-agent equipped
          with deterministic banking tools and strict PII guardrails.
        </p>
      </Reveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Agent Selector Cards */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {AGENTS_INFO.map((agent) => {
            const isSelected = agent.id === selected;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelected(agent.id)}
                className={`text-left rounded-3xl p-5 border transition-all ${
                  isSelected
                    ? "bg-surface-high border-brand-primary shadow-md"
                    : "bg-surface-container border-outline hover:bg-surface-high/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base sm:text-lg font-bold text-foreground">
                    {agent.name}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isSelected
                        ? "bg-brand-primary/15 text-brand-primary"
                        : "bg-surface-variant text-brand-muted"
                    }`}
                  >
                    {agent.shortName}
                  </span>
                </div>
                <p className="mt-1 text-xs sm:text-sm text-brand-muted">{agent.tagline}</p>
              </button>
            );
          })}
        </div>

        {/* Agent Inspector Panel */}
        <motion.div
          key={active.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="lg:col-span-7 m3-card p-6 sm:p-8 flex flex-col justify-between shadow-lg shadow-black/5"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-surface-high border border-outline px-3 py-1 text-xs font-bold text-brand-primary">
                Active Sub-Agent · {active.name}
              </span>
              <span className="text-xs font-mono text-brand-muted">{active.tagline}</span>
            </div>

            <p className="text-base sm:text-lg text-foreground leading-relaxed mb-6">
              {active.description}
            </p>

            <div className="mb-6">
              <p className="text-xs font-mono uppercase tracking-wider text-brand-muted mb-2.5">
                Bound Gemini Tools &amp; Capabilities
              </p>
              <div className="flex flex-wrap gap-2">
                {active.tools.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-xl bg-surface-high border border-outline px-3 py-1.5 text-xs font-mono font-semibold text-foreground"
                  >
                    {tool}()
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-surface-high/70 border border-outline p-4">
              <p className="text-[11px] font-mono uppercase tracking-wider text-brand-muted mb-1.5">
                Example Prompt
              </p>
              <p className="text-sm font-medium text-foreground italic">{SAMPLE_PROMPTS[active.id]}</p>
            </div>
          </div>

          <div className="mt-7 pt-5 border-t border-outline flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-brand-muted">
              Zero PII retention for NIC, passport &amp; account numbers
            </span>
            <Link
              href={`/chat?agent=${active.id}`}
              className="inline-flex items-center gap-2 rounded-full gemini-gradient-bg text-white px-5 py-2.5 text-sm font-semibold shadow-sm hover:opacity-95 touch-target"
            >
              <span>Run {active.shortName}</span>
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
