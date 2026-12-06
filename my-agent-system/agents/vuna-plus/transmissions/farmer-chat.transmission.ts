import { Effect, Schema } from "effect";
import { defineTransmission } from "glove-foundry";
import cropHelp from "../predicates/crop-help.predicate.js";
import messageReceived from "../events/message-received.event.js";
import messageSent from "../events/message-sent.event.js";

const sendMessage = {
  id: "farmer-chat:send",
  description: "Send VUNA+ guidance to a farmer's chat thread",
  account: "required",
  effect: "write",
} as const;

function deliver(
  input: { readonly threadId: string; readonly text: string },
  provider: string,
  context: { readonly withAccountSession?: <A>(operation: string, use: (session: unknown) => Effect.Effect<A, unknown, never>) => Effect.Effect<A, unknown, never> },
) {
  if (!context.withAccountSession) return Effect.die(new Error("Farmer chat credentials are unavailable"));

  return context.withAccountSession("farmer-chat:send", (value) => {
    const session = value as { readonly token: string; readonly phoneNumberId?: string };
    return Effect.tryPromise({
      try: async () => {
        const token = session.token;
        if (!token) throw new Error("Chat credentials are not configured");
        if (provider === "telegram") {
        const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ chat_id: input.threadId, text: input.text }),
        });
        if (!response.ok) throw new Error(`Telegram returned HTTP ${response.status}`);
        const body = await response.json() as { result?: { message_id?: number } };
        if (body.result?.message_id === undefined) throw new Error("Telegram response had no message id");
        return { externalMessageId: String(body.result.message_id) };
        }

        if (provider === "whatsapp") {
        const phoneNumberId = session.phoneNumberId;
        if (!phoneNumberId) throw new Error("WhatsApp credentials are not configured");
        if (!/^\d+$/.test(phoneNumberId)) throw new Error("WHATSAPP_PHONE_NUMBER_ID must be numeric");
        const response = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
          method: "POST",
          headers: {
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: input.threadId,
            type: "text",
            text: { body: input.text },
          }),
        });
        if (!response.ok) throw new Error(`WhatsApp returned HTTP ${response.status}`);
        const body = await response.json() as { messages?: Array<{ id?: string }> };
        const externalMessageId = body.messages?.[0]?.id;
        if (!externalMessageId) throw new Error("WhatsApp response had no message id");
        return { externalMessageId };
        }

        throw new Error(`Unsupported chat provider: ${provider}`);
      },
      catch: (cause) => new Error("Farmer chat delivery failed", { cause }),
    }).pipe(Effect.orDie);
  }).pipe(Effect.orDie);
}

const farmerChat = defineTransmission({
  name: "Farmer chat",
  description: "WhatsApp and Telegram text messaging for VUNA+",
  account: {
    required: true,
    metadata: Schema.Struct({
      handle: Schema.String,
      provider: Schema.Literal("telegram", "whatsapp"),
    }),
  },
  capabilities: [sendMessage],
  events: [messageReceived, messageSent],
  inbound: {
    config: Schema.Struct({ provider: Schema.Literal("telegram", "whatsapp") }),
    event: Schema.Struct({
      threadId: Schema.String,
      text: Schema.String,
      attachments: Schema.optional(Schema.Array(Schema.Struct({
        url: Schema.String,
        mediaType: Schema.String,
      }))),
    }),
    classify: () => Effect.succeed(messageReceived),
    predicates: [cropHelp],
  },
  outbound: {
    config: Schema.Struct({ provider: Schema.Literal("telegram", "whatsapp") }),
    input: Schema.Struct({ threadId: Schema.String, text: Schema.String }),
    output: Schema.Struct({ externalMessageId: Schema.String }),
    adapter: {
      deliver: (input, context) =>
        deliver(input, (context.route.config as { provider?: string }).provider ?? "telegram", context),
    },
  },
});

export default farmerChat;