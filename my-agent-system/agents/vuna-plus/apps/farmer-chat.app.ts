import { defineApp } from "glove-foundry";
import farmerChat from "../transmissions/farmer-chat.transmission.js";

export default defineApp({
  description: "WhatsApp and Telegram messaging for farmers",
  inbound: [farmerChat],
  outbound: [farmerChat],
});