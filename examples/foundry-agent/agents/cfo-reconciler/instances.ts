import { createConversation, defineAgentInstance, install } from "glove-foundry";
import cfoReconciler from "./agent.js";
import reconcileFinancials from "./tools/reconcile-financials.tool.js";
import submitReconciliation from "./tools/submit-reconciliation.tool.js";

export const cfoReconcilerInstance = defineAgentInstance(cfoReconciler, {
  id: "cfo-reconciler-example",
  workspaceId: "example",
  context: { source: "excel-workbook", approvalPolicy: "human-required" },
  installations: [install(reconcileFinancials), install(submitReconciliation)],
  playbooks: [],
});

export const cfoReconcilerConversation = createConversation(cfoReconcilerInstance, {
  id: "cfo-reconciler-main",
  title: "AR/AP payment reconciliation",
});
