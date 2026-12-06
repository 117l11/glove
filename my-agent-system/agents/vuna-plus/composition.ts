import { composeAgent } from "glove-foundry";
import farmerChat from "./apps/farmer-chat.app.js";
import mpesaPayments from "./mcp/mpesa-payments.mcp.js";
import odooInventory from "./mcp/odoo-inventory.mcp.js";
import voice from "./mcp/voice.mcp.js";
import calculatePlotDose from "./tools/calculate-plot-dose.tool.js";

export const vunaPlusComponents = composeAgent(
  farmerChat,
  odooInventory,
  mpesaPayments,
  voice,
  calculatePlotDose,
);