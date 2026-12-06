import { defineMcp } from "glove-foundry";
import { z } from "zod";

export default defineMcp({
  description: "Read-only financial data for the Brief CFO agent",
  config: z.object({ serverUrl: z.string().url() }),
  entry: ({ config }) => ({
    name: "Finance data",
    description: "Retrieve source financial records and reports for analysis.",
    url: config.serverUrl,
    includeTools: [
      "get_financial_statements",
      "query_general_ledger",
      "get_cash_position",
      "get_budget_vs_actuals",
      "get_forecast",
      "search_transactions",
    ],
    requestTimeoutMs: 20_000,
  }),
});