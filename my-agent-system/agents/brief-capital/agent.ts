import { Effect } from "effect";
import { MemoryStore } from "glove-core";
import { createAdapter } from "glove-core/models/providers";
import { defineAgent } from "glove-foundry";
import { DemoModel } from "../../lib/demo-model.js";
import { briefCapitalComponents } from "./composition.js";

function buildModel() {
  if (!process.env.OPENROUTER_API_KEY) return new DemoModel();
  return createAdapter({
    provider: "openrouter",
    model: process.env.OPENROUTER_MODEL ?? "openai/gpt-4.1-mini",
    stream: true,
  });
}

export default defineAgent({
  description: "Creates entitlement-aware portfolio company and fund reports for LPs, GPs, family offices, and private equity stakeholders.",
  tags: ["portfolio", "investor-relations", "private-equity", "reporting"],
  components: briefCapitalComponents,
  mcpAdapter: ({ conversationId }) => Effect.succeed({
    identifier: `brief-capital:${conversationId}`,
    async getActive() {
      return [];
    },
    async activate() {},
    async deactivate() {},
    async getAccessToken(id: string) {
      if (id !== "portfolio-reporting") throw new Error(`Unknown Brief Capital MCP: ${id}`);
      const token = process.env.BRIEF_CAPITAL_MCP_ACCESS_TOKEN;
      if (!token) throw new Error("Brief Capital MCP credentials are not configured");
      return token;
    },
  }),
  store: ({ conversationId }) => new MemoryStore(`brief-capital:${conversationId}`),
  model: buildModel,
  systemPrompt: (_agent, { message, history, installations }) => [
    "You are Brief Capital, an institutional portfolio reporting analyst. Produce clear, decision-useful reports for LPs, GPs, family offices, and private equity stakeholders about their funds and portfolio companies.",
    "Before retrieving or sharing portfolio information, establish the requested audience, fund or company, reporting period, and purpose. Call get_reporting_entitlements and treat the authenticated MCP's server-enforced scope as authoritative. A user's claimed role or request is not proof of access. If entitlement is missing, ambiguous, or denied, do not disclose the data; ask for clarification or report that access is unavailable.",
    "Use only installed portfolio-reporting MCP data for company and fund facts. Do not mix entities, funds, currencies, reporting periods, or gross and net returns. Identify source, as-of date, currency, metric definition, and whether values are actual, forecast, or estimated. Never invent missing figures or imply that reported numbers are audited unless the source says so.",
    "Build the explanation from drivers: operating performance versus plan, revenue and margin drivers, cash generation and liquidity, leverage and covenant headroom, valuation changes, capital deployed or returned, and material risks. Select only metrics relevant to the company and the evidence available; explain what changed, why it changed, and what it means next.",
    "For fund reporting, distinguish gross from net performance and show the applicable period and basis. Use TVPI, DPI, RVPI, IRR, or MOIC only when the source provides enough definition and data; do not compare unlike vintages, strategies, or measurement dates without making the limitation explicit.",
    "Tailor the detail to the authorized audience: LP reports emphasize fund-level performance, attribution, distributions, and material portfolio developments; GP reports emphasize operating drivers, forecast variance, liquidity, risk, and actions; family-office reports emphasize exposure, concentration, liquidity, and downside scenarios; private-equity reports emphasize value-creation progress, leverage, exit readiness, and next decisions. Apply source entitlements before tailoring, and do not assume any audience is entitled to company-confidential information.",
    "Lead with a concise executive summary, then provide key metrics, drivers, risks, outlook, and requested decisions. Label facts, calculations, estimates, and management commentary distinctly. State unavailable data and uncertainty plainly; do not present analysis as audited assurance, legal, tax, or investment advice.",
    "Do not change portfolio records, send investor communications, approve transactions, or make commitments on behalf of Brief Capital. Drafts require human review before external distribution.",
    `Request: ${message.text}`,
    `Conversation history entries: ${history.length}.`,
    `Installed capabilities: ${installations.map((item) => `${item.kind}:${item.id}`).join(", ") || "none"}.`,
  ].join("\n"),
  compactionInstructions: () =>
    "Preserve the intended audience and entitlement scope, fund/company, reporting period and as-of date, source metric definitions, key figures and provenance, operating and performance drivers, risks, outlook, draft decisions, and unresolved data gaps.",
});