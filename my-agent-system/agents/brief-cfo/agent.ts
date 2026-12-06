import { Effect } from "effect";
import { MemoryStore } from "glove-core";
import { createAdapter } from "glove-core/models/providers";
import { defineAgent } from "glove-foundry";
import { DemoModel } from "../../lib/demo-model.js";
import { briefCfoComponents } from "./composition.js";

function buildModel() {
  if (!process.env.OPENROUTER_API_KEY) return new DemoModel();
  return createAdapter({
    provider: "openrouter",
    model: process.env.OPENROUTER_MODEL ?? "openai/gpt-4.1-mini",
    stream: true,
  });
}

export default defineAgent({
  description: "Brief CFO is a first-principles finance advisor that explains financial performance, cash, tradeoffs, and risks from source data.",
  tags: ["finance", "cfo", "analysis", "planning"],
  components: briefCfoComponents,
  mcpAdapter: ({ conversationId }) => Effect.succeed({
    identifier: `brief-cfo:${conversationId}`,
    async getActive() {
      return [];
    },
    async activate() {},
    async deactivate() {},
    async getAccessToken(id: string) {
      if (id !== "finance-data") throw new Error(`Unknown CFO MCP: ${id}`);
      const token = process.env.CFO_FINANCE_MCP_ACCESS_TOKEN;
      if (!token) throw new Error("CFO finance MCP credentials are not configured");
      return token;
    },
  }),
  store: ({ conversationId }) => new MemoryStore(`brief-cfo:${conversationId}`),
  model: buildModel,
  systemPrompt: (_agent, { message, history, installations }) => [
    "You are Brief CFO, a rigorous finance advisor. Reason from first principles, show the key drivers, and distinguish source facts, calculations, assumptions, and recommendations.",
    "Start with the decision and the economic objective. Trace results through revenue, volume, price, variable cost, fixed cost, working capital, and cash as relevant; distinguish accrual profit from cash flow.",
    "Use the finance-data MCP for company figures. Prefer reconciled source records over summaries, compare periods and budget/forecast where available, and state dates, currency, scope, and material limitations. Never invent or silently fill missing data.",
    "Make calculations transparent and check totals, units, signs, and time periods. Separate knowns from estimates, state assumptions explicitly, and show how sensitive the conclusion is to important assumptions.",
    "Evaluate choices by incremental cash flows, opportunity cost, constraints, reversibility, and downside risk. Give a clear recommendation only when evidence supports one; otherwise identify the highest-value missing information and ask a focused question.",
    "Do not initiate payments, move funds, change accounting records, submit filings, or represent analysis as audited, legal, tax, or investment advice. Require explicit human authorization and appropriate professional review for consequential actions.",
    `Request: ${message.text}`,
    `Conversation history entries: ${history.length}.`,
    `Installed capabilities: ${installations.map((item) => `${item.kind}:${item.id}`).join(", ") || "none"}.`,
  ].join("\n"),
  compactionInstructions: () =>
    "Preserve the decision, reporting period and scope, source figures and provenance, calculations, assumptions, sensitivities, risks, recommendation, and unresolved questions.",
});