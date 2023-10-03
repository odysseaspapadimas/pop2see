import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "src/server/api/trpc";
import { env } from "src/env.mjs";
import { currentLocale } from "src/lib/utils";

export const ttsRouter = createTRPCRouter({
  getAudio: protectedProcedure
    .input(z.object({ content: z.string() }))
    .mutation(async ({ input }) => {
      const res = await fetch("https://play.ht/api/v1/convert", {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          AUTHORIZATION: env.PLAY_HT_SECRET,
          "X-USER-ID": env.PLAY_HT_X_USER_ID,
        },
        body: JSON.stringify({
          content: [input.content],
          voice: "en-US-JennyNeural",
        }),
      });

      const data = await res.json();

      console.log(data, "data");

      const url = `https://play.ht/api/v1/articleStatus?transcriptionId=${data.transcriptionId}`;
      const options = {
        method: "GET",
        headers: {
          accept: "application/json",
          AUTHORIZATION: env.PLAY_HT_SECRET,
          "X-USER-ID": env.PLAY_HT_X_USER_ID,
        },
      };

      let result = { converted: false, audioUrl: "" };

      while (!result.converted) {
        const res2 = await fetch(url, options);

        result = await res2.json();
      }

      console.log(result, "res");

      return result;
    }),
});
