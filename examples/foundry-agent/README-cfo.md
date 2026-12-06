# CFO reconciliation agent

The `cfo-reconciler` Foundry route is an Excel-first, reusable reconciliation agent. Pass worksheet-shaped row objects for `accountsReceivable`, `accountsPayable`, and `journalEntries`; rows are matched by `paymentId`, `invoiceId`, `documentId`, `reference`, or `id` and compared using a configurable amount tolerance.

The reconciliation kernel is pure and adapter-friendly in `agents/cfo-reconciler/reconciliation.ts`. An Excel/CSV loader can feed it today; an MCP or ERP connector can later normalize its records into the same schema without changing the agent. The `submit_reconciliation_for_approval` tool is permission-gated by Foundry, so no posting or export action is considered complete without a human decision.

The agent follows a zero-mental-math policy: the model must call `reconcile_financials` for all arithmetic, totals, variances, statuses, and counts. The approval request carries the structured reconciliation result, and the approval tool derives its issue count from that result.
