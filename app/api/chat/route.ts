import prisma from "@/lib/db";
import { PDFCheckBox, PDFDocument, PDFDropdown, PDFRadioGroup, PDFTextField } from "pdf-lib";
import { getServerSession } from "next-auth/next";
import { NextResponse } from "next/server";
import { authOptions } from "../auth/[...nextauth]/route";
import { DEFAULT_MODEL_ID, getModelConfig, isModelId } from "@/lib/aiModels";
import { getGenAIConfigStatus } from "@/lib/geminiClient";
import { runBankingAgent, type ChatHistoryTurn } from "@/lib/agents/orchestrator";
import type { AgentId } from "@/lib/agents/types";

type StoredMessage = {
  role: string;
  text: string;
  agent?: string;
  agentLabel?: string;
  tools?: { name: string; summary: string }[];
};
type ExtractedData = Record<string, string | number | boolean | null>;

const normalizeValue = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

const toHistory = (value: unknown): StoredMessage[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is StoredMessage => {
    const msg = item as Partial<StoredMessage> | null;
    return !!msg && typeof msg.role === "string" && typeof msg.text === "string";
  });
};

const VALID_AGENTS = new Set<AgentId>(["auto", "form-filler", "rate-analyst", "loan-advisor"]);

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userEmail = session?.user?.email;
    if (!userEmail) {
      return NextResponse.json({ text: "Please sign in to use Doctor Bank AI." }, { status: 401 });
    }

    const configStatus = getGenAIConfigStatus();
    if (!configStatus.configured) {
      return NextResponse.json(
        {
          text: "Google Gemini API is not configured on this server yet. Add GEMINI_API_KEY (from Google AI Studio) or enable Vertex AI in your environment variables.",
        },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      applicationId?: string | null;
      history?: StoredMessage[];
      message?: string;
      pdfData?: string;
      model?: string;
      agent?: string;
    };

    const modelId = isModelId(body.model) ? body.model : DEFAULT_MODEL_ID;
    const modelConfig = getModelConfig(modelId);
    const agentId: AgentId =
      typeof body.agent === "string" && VALID_AGENTS.has(body.agent as AgentId)
        ? (body.agent as AgentId)
        : "auto";

    const applicationId = body.applicationId || null;
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const pdfData = typeof body.pdfData === "string" ? body.pdfData : "";

    if (!message) {
      return NextResponse.json({ text: "Please enter a message to continue." }, { status: 400 });
    }

    const user =
      (await prisma.user.findUnique({ where: { email: userEmail } })) ??
      (await prisma.user.create({ data: { email: userEmail } }));

    if (user.suspended) {
      return NextResponse.json(
        { text: "Your account has been suspended. Please contact support." },
        { status: 403 }
      );
    }

    let application: { id: string; chatHistory: unknown; pdfData: string | null } | null = null;
    if (applicationId) {
      application = await prisma.application.findFirst({
        where: { id: applicationId, userId: user.id },
        select: { id: true, chatHistory: true, pdfData: true },
      });
      if (!application) {
        return NextResponse.json({ text: "Chat session not found." }, { status: 404 });
      }
    }

    const storedHistory = application ? toHistory(application.chatHistory) : [];
    const effectivePdfData = pdfData || application?.pdfData || "";
    const historyForModel: ChatHistoryTurn[] = (
      application ? storedHistory : toHistory(body.history).filter((m) => m.role === "model").slice(0, 1)
    ).map((m) => ({ role: m.role, text: m.text }));

    let responseText: string;
    let trace;

    try {
      const result = await runBankingAgent({
        agent: agentId,
        modelId: modelConfig.id,
        message,
        history: historyForModel,
        pdfBase64: effectivePdfData || undefined,
      });
      responseText = result.text;
      trace = result.trace;
    } catch (err) {
      console.error("Gemini ADK execution error:", err);
      const errMsg = err instanceof Error ? err.message : String(err);
      const isQuota = errMsg.includes("429") || /quota|rate limit|resource exhausted/i.test(errMsg);
      return NextResponse.json(
        {
          text: isQuota
            ? "The selected Gemini model is temporarily rate-limited. Switch to Gemini 2.5 Flash-Lite or try again in a moment."
            : "Doctor Bank AI could not reach Google Gemini right now. Please try switching models or retrying.",
          modelBusy: true,
        },
        { status: isQuota ? 429 : 502 }
      );
    }

    const isFinished = responseText.includes("FINISHED_INTERVIEW");
    const isPartialDownload = responseText.includes("PARTIAL_DOWNLOAD");

    let filledPdfBase64: string | null = null;
    let extractedData: ExtractedData = {};

    if ((isFinished || isPartialDownload) && effectivePdfData) {
      const jsonStartIndex = responseText.indexOf("{");
      const jsonEndIndex = responseText.lastIndexOf("}");

      if (jsonStartIndex !== -1 && jsonEndIndex !== -1) {
        const jsonString = responseText.substring(jsonStartIndex, jsonEndIndex + 1);

        try {
          extractedData = JSON.parse(jsonString) as ExtractedData;
          const pdfBuffer = Buffer.from(effectivePdfData, "base64");
          const pdfDoc = await PDFDocument.load(pdfBuffer);
          const form = pdfDoc.getForm();
          const fields = form.getFields();

          for (const field of fields) {
            const fieldName = field.getName();
            const cleanFieldName = normalizeValue(fieldName);
            const matchingKey = Object.keys(extractedData).find((key) => {
              return (
                cleanFieldName === normalizeValue(key) ||
                cleanFieldName === normalizeValue(String(extractedData[key]))
              );
            });

            if (!matchingKey) continue;
            const rawVal = extractedData[matchingKey];
            if (rawVal === null || rawVal === undefined) continue;

            try {
              if (field instanceof PDFTextField) {
                field.setText(String(rawVal));
              } else if (field instanceof PDFCheckBox) {
                const val = normalizeValue(String(rawVal));
                if (["true", "yes", "x", "1", cleanFieldName].includes(val)) field.check();
              } else if (field instanceof PDFRadioGroup) {
                field.select(String(rawVal));
              } else if (field instanceof PDFDropdown) {
                field.select(String(rawVal));
              }
            } catch (err) {
              console.error(`Failed to fill PDF field ${fieldName}:`, err);
            }
          }

          const pdfBytes = await pdfDoc.save();
          filledPdfBase64 = Buffer.from(pdfBytes).toString("base64");

          responseText = responseText
            .replace(jsonString, "")
            .replace("FINISHED_INTERVIEW", "")
            .replace("PARTIAL_DOWNLOAD", "")
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim();

          if (!responseText) {
            responseText =
              "Your form answers have been mapped onto the PDF. Please review all fields and add any sensitive IDs manually before submitting.";
          }
        } catch (err) {
          console.error("Error parsing extracted PDF JSON:", err);
        }
      }
    }

    let currentAppId: string | null = application?.id ?? null;
    const baseHistory = application ? storedHistory : toHistory(body.history).slice(0, 1);
    const fullChatHistory: StoredMessage[] = [
      ...baseHistory,
      { role: "user", text: message },
      {
        role: "model",
        text: responseText,
        agent: trace.activeAgent,
        agentLabel: trace.agentLabel,
        tools: trace.toolsCalled,
      },
    ];

    const docName = extractedData["Business Name"]
      ? String(extractedData["Business Name"])
      : extractedData["Applicant Name"]
        ? `${String(extractedData["Applicant Name"])} Application`
        : !effectivePdfData
          ? trace.activeAgent === "rate-analyst"
            ? "Bank Rate Comparison"
            : trace.activeAgent === "loan-advisor"
              ? "Loan Advisory Session"
              : "Gemini Banking Chat"
          : isFinished
            ? "Completed Bank Application"
            : "Bank Application - In Progress";

    try {
      if (application) {
        await prisma.application.update({
          where: { id: application.id },
          data: {
            chatHistory: fullChatHistory,
            ...(pdfData && !isFinished && !application.pdfData
              ? { pdfData, pdfName: "Bank Application - In Progress" }
              : {}),
            ...(isFinished
              ? {
                  data: extractedData,
                  pdfName: docName,
                  pdfData: filledPdfBase64 || effectivePdfData || null,
                }
              : {}),
          },
        });
      } else {
        const newApp = await prisma.$transaction(async (tx) => {
          await tx.user.update({
            where: { id: user.id },
            data: { chatsStarted: { increment: 1 } },
          });

          return tx.application.create({
            data: {
              userId: user.id,
              pdfName: docName,
              data: isFinished ? extractedData : {},
              chatHistory: fullChatHistory,
              pdfData: effectivePdfData
                ? isFinished
                  ? filledPdfBase64 || effectivePdfData
                  : effectivePdfData
                : null,
            },
            select: { id: true },
          });
        });

        currentAppId = newApp.id;
      }
    } catch (dbError) {
      console.error("DB Save Error:", dbError);
    }

    return NextResponse.json({
      text: responseText,
      pdfBase64: filledPdfBase64,
      applicationId: currentAppId,
      trace,
    });
  } catch (error: unknown) {
    console.error("Chat API error:", error);
    return NextResponse.json({ text: "Error processing request." }, { status: 500 });
  }
}
