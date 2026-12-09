import type { ProviderMode } from "@/lib/geminiClient";
import type { ModelId } from "@/lib/aiModels";

export type AgentId = "auto" | "form-filler" | "rate-analyst" | "loan-advisor";
export type ConcreteAgentId = Exclude<AgentId, "auto">;

export interface ToolTraceItem {
  name: string;
  summary: string;
}

export interface AgentTrace {
  activeAgent: ConcreteAgentId;
  agentLabel: string;
  routingMode: "auto" | "manual";
  reasoning: string;
  toolsCalled: ToolTraceItem[];
  modelUsed: ModelId;
  provider: ProviderMode;
}

export interface AgentInfo {
  id: ConcreteAgentId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  tools: string[];
  accent: "blue" | "violet" | "emerald";
}

export const AGENTS_INFO: AgentInfo[] = [
  {
    id: "form-filler",
    name: "Form Filler Agent",
    shortName: "Form Filler",
    tagline: "Multimodal PDF Vision & Field Mapping",
    description:
      "Reads bank, loan, and leasing PDFs directly, translates jargon into plain questions one turn at a time, and populates fillable PDF fields automatically.",
    tools: ["pdf_vision_parser", "field_map_extractor", "pii_guardrail_filter"],
    accent: "blue",
  },
  {
    id: "rate-analyst",
    name: "Rate Analyst Agent",
    shortName: "Rate Analyst",
    tagline: "Live Sri Lankan Bank Rate Intelligence",
    description:
      "Invokes structured function-calling tools over curated Sri Lankan bank schedules to rank personal loans, housing loans, leasing, FDs, and savings yields.",
    tools: ["compare_bank_rates", "get_bank_details", "calculate_emi"],
    accent: "violet",
  },
  {
    id: "loan-advisor",
    name: "Loan Advisor Agent",
    shortName: "Loan Advisor",
    tagline: "Affordability, EMI & Document Readiness",
    description:
      "Evaluates debt-to-income ratios, models monthly installment scenarios, and prepares tailored Sri Lankan bank document checklists for individuals and SMEs.",
    tools: ["assess_loan_affordability", "calculate_emi", "get_document_checklist"],
    accent: "emerald",
  },
];
