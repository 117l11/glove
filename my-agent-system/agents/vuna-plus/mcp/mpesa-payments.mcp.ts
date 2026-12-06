import { defineMcp } from "glove-foundry";
import { z } from "zod";

export default defineMcp({
  description: "M-Pesa checkout for a farmer-selected product and confirmed total",
  config: z.object({ serverUrl: z.string().url() }),
  entry: ({ config }) => ({
    name: "M-Pesa payments",
    description: "Request and verify M-Pesa STK Push payments.",
    url: config.serverUrl,
    includeTools: ["request_mpesa_stk_push", "check_mpesa_payment"],
    requestTimeoutMs: 30_000,
  }),
});