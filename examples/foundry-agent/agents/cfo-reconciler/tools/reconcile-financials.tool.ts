import { defineSharedTool } from "glove-foundry";
import { reconciliationInputSchema, reconcileFinancialRecords } from "../reconciliation.js";

const reconcileFinancials = defineSharedTool({
  description: "The only authority for AR/AP reconciliation arithmetic, counts, totals, statuses, and variances.",
  tool: {
    name: "reconcile_financials",
    description: "Read worksheet-shaped accounts receivable and payable records and compare them with journal entries. This tool performs all arithmetic and counting. Use stable invoice, payment, document, or reference IDs when available; do not calculate any result in the conversation.",
    inputSchema: reconciliationInputSchema,
    readOnlyHint: true,
    async do(input) {
      return { status: "success" as const, data: reconcileFinancialRecords(input) };
    },
  },
});

export default reconcileFinancials;
