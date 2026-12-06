import { defineMcp } from "glove-foundry";
import { z } from "zod";

export default defineMcp({
  description: "Speech transcription and spoken replies for VUNA+ voice conversations",
  config: z.object({ serverUrl: z.string().url() }),
  entry: ({ config }) => ({
    name: "VUNA+ voice",
    description: "Transcribe farmer audio and synthesize spoken guidance.",
    url: config.serverUrl,
    includeTools: ["transcribe_audio", "synthesize_speech"],
    requestTimeoutMs: 45_000,
  }),
});