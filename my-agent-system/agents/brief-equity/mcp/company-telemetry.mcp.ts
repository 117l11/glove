import { defineMcp } from "glove-foundry";
import { z } from "zod";

export default defineMcp({
  description: "Read-only company metrics and product telemetry for Brief Equity diligence",
  config: z.object({ serverUrl: z.string().url() }),
  entry: ({ config }) => ({
    name: "Company telemetry",
    description: "Retrieve company operating metrics, product telemetry, and data-quality context within the authenticated user's access scope.",
    url: config.serverUrl,
    includeTools: [
      "get_company_profile",
      "get_metric_catalog",
      "query_company_metrics",
      "get_revenue_breakdown",
      "get_retention_cohorts",
      "get_product_usage",
      "get_unit_economics",
      "get_burn_and_runway",
      "get_customer_concentration",
      "get_telemetry_data_quality",
    ],
    requestTimeoutMs: 20_000,
  }),
});
