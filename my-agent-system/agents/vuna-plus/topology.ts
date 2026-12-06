import { defineAccount, defineInboundRoute, defineOutboundRoute } from "glove-foundry";
import farmerChat from "./transmissions/farmer-chat.transmission.js";

export const telegramAccount = defineAccount({
  id: "vuna-telegram",
  transmission: farmerChat,
  externalAccountId: "vuna-telegram-bot",
  label: "VUNA+ Telegram",
  accessRef: "env://TELEGRAM_BOT_TOKEN",
  metadata: { handle: "VUNA+", provider: "telegram" },
});

export const telegramInbound = defineInboundRoute({
  id: "vuna-telegram-inbound",
  transmission: farmerChat,
  account: telegramAccount,
  visibility: "private",
  enabled: true,
  config: { provider: "telegram" },
});

export const telegramOutbound = defineOutboundRoute({
  id: "vuna-telegram-outbound",
  transmission: farmerChat,
  account: telegramAccount,
  visibility: "private",
  enabled: true,
  config: { provider: "telegram" },
});

export const whatsappAccount = defineAccount({
  id: "vuna-whatsapp",
  transmission: farmerChat,
  externalAccountId: "vuna-whatsapp-business",
  label: "VUNA+ WhatsApp",
  accessRef: "env://WHATSAPP_ACCESS_TOKEN",
  metadata: { handle: "VUNA+", provider: "whatsapp" },
});

export const whatsappInbound = defineInboundRoute({
  id: "vuna-whatsapp-inbound",
  transmission: farmerChat,
  account: whatsappAccount,
  visibility: "private",
  enabled: true,
  config: { provider: "whatsapp" },
});

export const whatsappOutbound = defineOutboundRoute({
  id: "vuna-whatsapp-outbound",
  transmission: farmerChat,
  account: whatsappAccount,
  visibility: "private",
  enabled: true,
  config: { provider: "whatsapp" },
});