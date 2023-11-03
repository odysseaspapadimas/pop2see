import { z } from "zod";
import { client } from "@gradio/client";

import {
  createTRPCRouter,
  publicProcedure,
  protectedProcedure,
} from "src/server/api/trpc";

export const exampleRouter = createTRPCRouter({
  hello: publicProcedure
    .input(z.object({ text: z.string() }))
    .query(({ input }) => {
      return {
        greeting: `Hello ${input.text}`,
      };
    }),
  getSecretMessage: protectedProcedure.query(() => {
    return "you can now see this secret message!";
  }),
  llm: publicProcedure.query(async () => {
    const response_0 = await fetch(
      "https://raw.githubusercontent.com/gradio-app/gradio/main/test/test_files/bus.png"
    );
    const exampleImage = await response_0.blob();

    const app = await client("https://ydshieh-kosmos-2.hf.space/", {});
    const result = await app.predict(4, [
      exampleImage, // blob in 'Test Image' Image component
      "Brief", // string  in 'Description Type' Radio component
    ]);

    //@ts-ignore TEMPORARY
    console.log(result.data);

    return result;
  }),
});
