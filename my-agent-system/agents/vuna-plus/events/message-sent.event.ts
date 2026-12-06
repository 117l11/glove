import { defineTransmissionEvent } from "glove-foundry";

export default defineTransmissionEvent({
  direction: "outbound",
  description: "VUNA+ sent a response to the farmer's chat thread.",
});