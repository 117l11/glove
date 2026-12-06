import { Effect } from "effect";
import { defineTransmissionPredicate } from "glove-foundry";

const cropHelp = defineTransmissionPredicate({
  match: (event: {
    readonly text: string;
    readonly attachments?: ReadonlyArray<{ readonly mediaType: string }>;
  }) => {
    const text = event.text.toLowerCase();
    return Effect.succeed(
      (event.attachments?.length ?? 0) > 0 ||
      /\b(crop|plant|maize|corn|tomatoes?|beans?|pest|disease|leaf|leaves|fungus|fungal|aphid|worm|plot|shamba|mahindi|nyanya|maharagwe)\b/.test(text),
    );
  },
});

export default cropHelp;