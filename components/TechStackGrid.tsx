"use client";

import Reveal from "./Reveal";

interface TechCardItem {
  title: string;
  description: string;
  href: string;
  integrationTag: string;
}

const TECH_STACK: TechCardItem[] = [
  {
    title: "Google AI Studio",
    description: "Try Gemini models and get an API key.",
    href: "https://aistudio.google.com/",
    integrationTag: "Model & Key Setup",
  },
  {
    title: "Gemini API docs",
    description: "Text, vision, audio, function calling and more.",
    href: "https://ai.google.dev/gemini-api/docs",
    integrationTag: "@google/genai SDK",
  },
  {
    title: "Gemini Live API",
    description: "Real-time voice and video conversations.",
    href: "https://ai.google.dev/gemini-api/docs/live",
    integrationTag: "Live Voice Studio",
  },
  {
    title: "Agent Development Kit",
    description: "Build, test and deploy agents.",
    href: "https://google.github.io/adk-docs/",
    integrationTag: "3-Agent Coordinator",
  },
  {
    title: "Gemma",
    description: "Google's open models, to run or fine-tune.",
    href: "https://ai.google.dev/gemma",
    integrationTag: "Gemma 3 27B Ready",
  },
  {
    title: "Vertex AI",
    description: "Models, search, agents and evaluation on Google Cloud.",
    href: "https://cloud.google.com/vertex-ai",
    integrationTag: "Enterprise Mode",
  },
  {
    title: "Firebase AI Logic",
    description: "Call Gemini straight from web and mobile apps.",
    href: "https://firebase.google.com/docs/ai-logic",
    integrationTag: "Client SDK Ready",
  },
  {
    title: "Cloud Run",
    description: "Optional: host your prototype with a public URL.",
    href: "https://cloud.google.com/run",
    integrationTag: "Container Deploy",
  },
  {
    title: "Google Codelabs",
    description: "Step-by-step guides to get started fast.",
    href: "https://codelabs.developers.google.com/",
    integrationTag: "Quickstart Labs",
  },
];

export default function TechStackGrid() {
  return (
    <section id="stack" className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 mt-24 md:mt-32 mb-20">
      <Reveal className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-brand-primary mb-2">
            Google AI Technology Stack
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Start building
          </h2>
        </div>
        <p className="text-sm text-brand-muted max-w-md">
          The modern Google Gemini developer ecosystem powering Doctor Bank AI&apos;s multimodal
          forms, live voice, and cloud deployment.
        </p>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {TECH_STACK.map((item) => (
          <a
            key={item.title}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group rounded-2xl bg-surface-container hover:bg-surface-high border border-outline hover:border-brand-primary/60 p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between gap-3 shadow-sm hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base sm:text-lg font-bold text-foreground group-hover:text-brand-primary transition-colors flex items-center gap-1.5">
                  <span>{item.title}</span>
                  <span
                    aria-hidden="true"
                    className="text-sm opacity-75 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                  >
                    ↗
                  </span>
                </h3>
                <span className="shrink-0 rounded-full bg-surface-high border border-outline px-2.5 py-0.5 text-[10px] font-mono font-semibold text-brand-muted group-hover:text-brand-primary">
                  {item.integrationTag}
                </span>
              </div>
              <p className="mt-2 text-sm text-brand-muted leading-relaxed">{item.description}</p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
