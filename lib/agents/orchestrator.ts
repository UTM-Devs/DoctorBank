import { Type, type Content, type Part } from "@google/genai";
import { createGenAIClient, getGenAIConfigStatus } from "@/lib/geminiClient";
import { getModelConfig, type ModelId } from "@/lib/aiModels";
import { buildFieldMap } from "@/lib/pdfFields";
import { buildRatesContext, RATES_LAST_UPDATED } from "@/lib/bankRates";
import {
  buildFormFillerPrompt,
  buildLoanAdvisorPrompt,
  buildRateAnalystPrompt,
} from "@/lib/systemPrompt";
import { BANKING_TOOL_DECLARATIONS, executeBankingTool } from "./tools";
import {
  AGENTS_INFO,
  type AgentId,
  type AgentTrace,
  type ConcreteAgentId,
  type ToolTraceItem,
} from "./types";

export interface ChatHistoryTurn {
  role: string;
  text: string;
}

export interface RunAgentInput {
  agent?: AgentId;
  modelId?: ModelId;
  message: string;
  history: ChatHistoryTurn[];
  pdfBase64?: string;
}

export interface RunAgentResult {
  text: string;
  trace: AgentTrace;
}

function getAgentLabel(id: ConcreteAgentId): string {
  return AGENTS_INFO.find((a) => a.id === id)?.name ?? "Form Filler Agent";
}

/**
 * ADK-style Coordinator: routes user intent to the best specialized banking sub-agent
 * using deterministic signals + Gemini Structured Outputs when ambiguous.
 */
async function routeIntent(
  message: string,
  hasPdf: boolean,
  model: string
): Promise<{ agent: ConcreteAgentId; reason: string }> {
  const lower = message.toLowerCase();

  // Strong deterministic signals save latency while keeping routing predictable
  const asksRates =
    /\b(rate|interest|fd|fixed deposit|savings|lowest|highest|compare|boc|sampath|hnb|seylan|combank|people'?s)\b/i.test(
      lower
    );
  const asksLoanPlanning =
    /\b(emi|installment|afford|eligibility|dti|debt.to.income|checklist|documents needed|calculate|tenure|repayment)\b/i.test(
      lower
    );
  const asksFormAction =
    /\b(fill|form|interview|download|question|field|pdf|finished|partial)\b/i.test(lower);

  if (hasPdf && !asksRates && !asksLoanPlanning) {
    return { agent: "form-filler", reason: "PDF form attached for guided extraction or Q&A." };
  }
  if (asksFormAction && hasPdf) {
    return { agent: "form-filler", reason: "User requested PDF form interview or download." };
  }
  if (asksRates && !asksLoanPlanning) {
    return { agent: "rate-analyst", reason: "Detected bank rate or deposit comparison query." };
  }
  if (asksLoanPlanning && !asksRates) {
    return { agent: "loan-advisor", reason: "Detected EMI, affordability, or document checklist query." };
  }

  // Use Gemini Structured Output to classify ambiguous intent
  try {
    const ai = createGenAIClient();
    const res = await ai.models.generateContent({
      model,
      contents: `Classify this banking user message into one specialist agent:
- "form-filler": filling a PDF form, explaining form fields, starting/continuing a form interview.
- "rate-analyst": comparing Sri Lankan bank loan, fixed deposit, or savings rates.
- "loan-advisor": loan eligibility, monthly EMI math, budgeting, debt-to-income, or document checklists.

PDF attached: ${hasPdf ? "yes" : "no"}
User message: ${message}`,
      config: {
        temperature: 0,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            agent: {
              type: Type.STRING,
              enum: ["form-filler", "rate-analyst", "loan-advisor"],
            },
            reason: { type: Type.STRING },
          },
          required: ["agent", "reason"],
        },
      },
    });

    const parsed = JSON.parse(res.text || "{}") as { agent?: ConcreteAgentId; reason?: string };
    if (
      parsed.agent === "form-filler" ||
      parsed.agent === "rate-analyst" ||
      parsed.agent === "loan-advisor"
    ) {
      return {
        agent: parsed.agent,
        reason: parsed.reason || "Routed by ADK Coordinator via structured intent classification.",
      };
    }
  } catch {
    // Fall back safely if classifier fails or model doesn't support JSON schema
  }

  return hasPdf
    ? { agent: "form-filler", reason: "Defaulted to Form Filler because a PDF is attached." }
    : { agent: "loan-advisor", reason: "General banking & financial readiness guidance." };
}

function buildContents(history: ChatHistoryTurn[], latestParts: Part[]): Content[] {
  const contents: Content[] = [];
  for (const turn of history) {
    const role = turn.role === "user" ? "user" : "model";
    if (!turn.text.trim()) continue;
    contents.push({ role, parts: [{ text: turn.text }] });
  }
  // Gemini expects user turns before model turns when history starts with a greeting
  if (contents.length > 0 && contents[0].role === "model") {
    contents.unshift({ role: "user", parts: [{ text: "Hello Doctor Bank AI." }] });
  }
  contents.push({ role: "user", parts: latestParts });
  return contents;
}

export async function runBankingAgent(input: RunAgentInput): Promise<RunAgentResult> {
  const configStatus = getGenAIConfigStatus();
  const modelConfig = getModelConfig(input.modelId);
  const ai = createGenAIClient();
  const hasPdf = !!input.pdfBase64;
  const todayDate = new Date().toLocaleDateString("en-GB");

  // 1. ADK Coordinator routing
  let activeAgent: ConcreteAgentId;
  let routingMode: "auto" | "manual";
  let reasoning: string;

  if (input.agent && input.agent !== "auto") {
    activeAgent = input.agent;
    routingMode = "manual";
    reasoning = `Directly invoked ${getAgentLabel(activeAgent)}.`;
  } else {
    routingMode = "auto";
    // Always use fast Gemini Flash for lightweight routing when available
    const routerModel = modelConfig.family === "Gemini" ? modelConfig.model : "gemini-2.5-flash";
    const decision = await routeIntent(input.message, hasPdf, routerModel);
    activeAgent = decision.agent;
    reasoning = decision.reason;
  }

  // 2. Prepare agent-specific system instruction + user parts
  let fieldMapText: string | undefined;
  if (hasPdf) {
    try {
      const pdfBuffer = Buffer.from(input.pdfBase64!, "base64");
      fieldMapText = await buildFieldMap(pdfBuffer);
    } catch (err) {
      console.warn("Could not extract PDF field map:", err);
    }
  }

  let systemInstruction: string;
  const useTools = modelConfig.supportsFunctionCalling && activeAgent !== "form-filler";

  if (activeAgent === "form-filler") {
    systemInstruction = buildFormFillerPrompt(todayDate, fieldMapText);
  } else if (activeAgent === "rate-analyst") {
    systemInstruction = buildRateAnalystPrompt(todayDate, RATES_LAST_UPDATED, buildRatesContext());
  } else {
    systemInstruction = buildLoanAdvisorPrompt(todayDate);
  }

  const latestParts: Part[] = [];
  if (hasPdf && activeAgent === "form-filler" && modelConfig.supportsMultimodalPdf) {
    latestParts.push({
      inlineData: {
        data: input.pdfBase64!,
        mimeType: "application/pdf",
      },
    });
  }

  // Gemma open models work best when system guidance is included cleanly in the conversation if needed
  const userMessageText =
    modelConfig.family === "Gemma"
      ? `[System Instructions]\n${systemInstruction}\n\n[User Request]\n${input.message}`
      : input.message;

  latestParts.push({ text: userMessageText });

  const contents = buildContents(input.history, latestParts);
  const toolsCalled: ToolTraceItem[] = [];

  // 3. Execute Gemini generation (+ Function Calling loop for ADK specialist agents)
  let response = await ai.models.generateContent({
    model: modelConfig.model,
    contents,
    config: {
      ...(modelConfig.family === "Gemini" ? { systemInstruction } : {}),
      temperature: activeAgent === "form-filler" ? 0.2 : 0.35,
      ...(useTools ? { tools: [{ functionDeclarations: BANKING_TOOL_DECLARATIONS }] } : {}),
    },
  });

  if (useTools) {
    const workingContents: Content[] = [...contents];
    for (let step = 0; step < 4; step++) {
      const calls = response.functionCalls;
      if (!calls || calls.length === 0) break;

      const modelParts = response.candidates?.[0]?.content?.parts;
      if (modelParts && modelParts.length > 0) {
        workingContents.push({ role: "model", parts: modelParts });
      }

      const functionResponseParts: Part[] = calls.map((call) => {
        const toolName = call.name || "unknown_tool";
        const { result, summary } = executeBankingTool(
          toolName,
          (call.args as Record<string, unknown>) || {}
        );
        toolsCalled.push({ name: toolName, summary });
        return {
          functionResponse: {
            id: call.id,
            name: toolName,
            response: { output: result },
          },
        };
      });

      workingContents.push({ role: "user", parts: functionResponseParts });

      response = await ai.models.generateContent({
        model: modelConfig.model,
        contents: workingContents,
        config: {
          systemInstruction,
          temperature: 0.35,
          tools: [{ functionDeclarations: BANKING_TOOL_DECLARATIONS }],
        },
      });
    }
  }

  const text = (response.text || "").trim() || "I'm ready to help—could you clarify what you'd like to check?";

  return {
    text,
    trace: {
      activeAgent,
      agentLabel: getAgentLabel(activeAgent),
      routingMode,
      reasoning,
      toolsCalled,
      modelUsed: modelConfig.id,
      provider: configStatus.mode,
    },
  };
}
