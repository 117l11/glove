import { composeAgent } from "glove-foundry";
import companyTelemetry from "./mcp/company-telemetry.mcp.js";

export const briefEquityComponents = composeAgent(companyTelemetry);
