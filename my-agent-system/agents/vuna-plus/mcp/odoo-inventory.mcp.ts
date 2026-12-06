import { defineMcp } from "glove-foundry";
import { z } from "zod";

export default defineMcp({
  description: "Odoo inventory and registered product-label evidence for VUNA+",
  config: z.object({ serverUrl: z.string().url() }),
  entry: ({ config }) => ({
    name: "Odoo agricultural inventory",
    description: "Search stock by active ingredient and retrieve product price, availability, and label data.",
    url: config.serverUrl,
    includeTools: ["search_products", "get_stock", "get_product_label", "search_efficacy_evidence"],
    requestTimeoutMs: 20_000,
  }),
});