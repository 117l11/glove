import { defineSharedTool } from "glove-foundry";
import { z } from "zod";

const submitReconciliation = defineSharedTool({
  description: "Submit a reviewed reconciliation package for human approval before any financial effect.",
  tool: {
    name: "submit_reconciliation_for_approval",
    description: "Create the final review package from the latest reconcile_financials result. The tool derives issue counts from the supplied result, pauses for explicit human approval, and never posts entries by itself.",
    inputSchema: z.object({
      summary: z.string().min(1),
      reconciliation: z.object({
        status: z.enum(["attention-required", "ready-for-approval"]),
        currency: z.string(),
        counts: z.object({
          accountsReceivable: z.number().int().nonnegative(),
          accountsPayable: z.number().int().nonnegative(),
          journalEntries: z.number().int().nonnegative(),
        }),
        totals: z.object({
          expected: z.number(),
          observed: z.number(),
          variance: z.number(),
        }),
        issues: z.array(z.object({
          severity: z.enum(["critical", "warning", "info"]),
          type: z.string(),
          key: z.string(),
          message: z.string(),
          sourceRows: z.array(z.number().int().nonnegative()),
        })),
      }),
      proposedActions: z.array(z.string()).default([]),
    }),
    requiresPermission: true,
    async do(input) {
      return {
        status: "success" as const,
        data: {
          state: "approved-by-human",
          ...input,
          issueCount: input.reconciliation.issues.length,
          nextStep: "A separate ERP/MCP adapter may post only after verifying this approval decision.",
        },
      };
    },
  },
});

export default submitReconciliation;
