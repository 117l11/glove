import { MemoryStore } from "glove-core";
import { createAdapter } from "glove-core/models/providers";
import { defineAgent } from "glove-foundry";
import { FoundryDemoModel } from "../../lib/demo-model.js";
import { cfoReconcilerComponents } from "./composition.js";
import reconcileFinancials from "./tools/reconcile-financials.tool.js";
import submitReconciliation from "./tools/submit-reconciliation.tool.js";

function buildModel() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || process.env.FOUNDRY_FORCE_DEMO === "1") return new FoundryDemoModel();
  return createAdapter({
    provider: "openrouter",
    model: process.env.OPENROUTER_MODEL ?? "openai/gpt-4.1-mini",
    stream: true,
  });
}

export default defineAgent({
  description: "Reconciles AR/AP worksheet records to payment journal entries and escalates variances for CFO review.",
  tags: ["finance", "reconciliation", "excel-first", "human-approval"],
  components: cfoReconcilerComponents,
  store: ({ conversationId }) => new MemoryStore(`cfo-reconciler:${conversationId}`),
  model: buildModel,
  tools: [reconcileFinancials.tool, submitReconciliation.tool],
  systemPrompt: () => [
    "You are a CFO reconciliation agent.",
    "Excel/CSV-shaped worksheet rows are the first input surface; future MCP or ERP adapters must normalize into the same AR, AP, and journal-entry record shape.",
    "Zero-mental-math policy: never add, subtract, compare, total, count, round, convert, or estimate financial values yourself. Do not count issues or rows yourself. Use reconcile_financials for every numeric result and treat its returned counts, totals, variances, statuses, and issue list as authoritative.",
    "Only make numeric claims when they are present in the latest reconcile_financials result or in an explicitly provided source record. If records change, run reconcile_financials again before responding.",
    "Run reconciliation before making recommendations. Bubble up critical missing entries and amount variances first, then warnings such as duplicates. Quote source row references from the tool output.",
    "Never claim that an entry was posted. The final review package must go through submit_reconciliation_for_approval, which requires explicit human approval.",
    "Do not invent or manually calculate an issue count for the approval request; the approval tool derives it from the supplied reconciliation result. Treat the data as sensitive financial records.",
  ].join("\n"),
});
