import { defineMcp } from "glove-foundry";
import { z } from "zod";

export default defineMcp({
  description: "Entitlement-scoped portfolio and fund reporting data for Brief Capital",
  config: z.object({ serverUrl: z.string().url() }),
  entry: ({ config }) => ({
    name: "Portfolio reporting",
    description: "Read portfolio and fund data only within the authenticated user's reporting entitlements.",
    url: config.serverUrl,
    includeTools: [
      "get_reporting_entitlements",
      "get_portfolio_company_updates",
      "get_company_kpis",
      "get_company_financials",
      "get_company_risks",
      "get_valuation_summary",
      "get_fund_performance",
      "get_realized_unrealized_returns",
      "get_capital_activity",
    ],
    requestTimeoutMs: 20_000,
  }),
});