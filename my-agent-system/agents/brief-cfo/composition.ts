import { composeAgent } from "glove-foundry";
import financeData from "./mcp/finance-data.mcp.js";

export const briefCfoComponents = composeAgent(financeData);