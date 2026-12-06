import { defineTransmissionEvent } from "glove-foundry";

export default defineTransmissionEvent({
  direction: "inbound",
  description: "A farmer message arrived from WhatsApp or Telegram.",
});