# Doctor Bank AI

**A Google Gemini-Powered Banking AI Assistant** featuring Agent Development Kit (ADK) multi-agent orchestration, multimodal PDF bank form filling, Sri Lankan bank rate intelligence via Gemini Function Calling, and real-time Gemini Live API voice conversations.

## Google Gemini & Cloud Architecture

- **Google AI Studio & `@google/genai` SDK**: Unified client (`lib/geminiClient.ts`) powering Gemini 2.5 Flash, Gemini 2.5 Pro, Gemini 2.5 Flash-Lite, and Gemma 3 27B.
- **Agent Development Kit (ADK) Pattern (`lib/agents/`)**:
  - **Coordinator**: Routes user intent via deterministic signals + Gemini Structured Outputs.
  - **Form Filler Agent**: Multimodal PDF vision + AcroForm field mapping (`pdf-lib` + `unpdf`) with strict PII guardrails.
  - **Rate Analyst Agent**: Gemini Function Calling (`compare_bank_rates`, `get_bank_details`, `calculate_emi`) over curated Sri Lankan bank rates (`data/sri-lanka-bank-rates.json`).
  - **Loan Advisor Agent**: Debt-to-income affordability (`assess_loan_affordability`), EMI modeling, and bank document checklists (`get_document_checklist`).
- **Gemini Live API (`app/api/live-token/route.ts` & `components/chat/LiveVoicePanel.tsx`)**: Issues short-lived ephemeral tokens so users can hold real-time bidirectional voice sessions directly in the browser.
- **Vertex AI & Cloud Run Ready**: Switch seamlessly to Google Cloud Vertex AI with `GOOGLE_GENAI_USE_VERTEXAI=true`, and deploy to Cloud Run using the included `Dockerfile`.

## Quick Start

1. Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY`, `DATABASE_URL`, `NEXTAUTH_SECRET`, and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
2. Install dependencies & generate Prisma client:
   ```bash
   npm install
   npx prisma generate
   ```
3. Run locally:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```
