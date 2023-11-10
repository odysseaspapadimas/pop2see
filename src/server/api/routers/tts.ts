import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "src/server/api/trpc";
import { openai } from "src/utils/openai";
import { bytesToBase64 } from "byte-base64";

export const ttsRouter = createTRPCRouter({
  getAudio: protectedProcedure
    .input(z.object({ content: z.string() }))
    .mutation(async ({ input }) => {
      const mp3 = await openai.audio.speech.create({
        input: input.content,
        model: "tts-1",
        voice: "nova",
      });

      const buffer = Buffer.from(await mp3.arrayBuffer());

      const base64string = bytesToBase64(buffer);

      const audioUrl = `data:audio/mp3;base64,${base64string}`;

      return audioUrl;
    }),
});
