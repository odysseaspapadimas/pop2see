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
    const res = await fetch("http://localhost:8000/", {
      method: "POST",
      body: JSON.stringify({
        hello: "world",
      }),
    });
    const data = await res.json();

    return data;
  }),
});
