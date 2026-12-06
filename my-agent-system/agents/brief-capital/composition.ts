import { composeAgent } from "glove-foundry";
import portfolioReporting from "./mcp/portfolio-reporting.mcp.js";

export const briefCapitalComponents = composeAgent(portfolioReporting);