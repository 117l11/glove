import { composeAgent } from "glove-foundry";
import reconcileFinancials from "./tools/reconcile-financials.tool.js";
import submitReconciliation from "./tools/submit-reconciliation.tool.js";

export const cfoReconcilerComponents = composeAgent(
  reconcileFinancials,
  submitReconciliation,
);
