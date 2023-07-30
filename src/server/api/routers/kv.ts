import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "src/server/api/trpc";
import { kv } from "@vercel/kv";
import pdf from "@cyber2024/pdf-parse-fixed";

export const kvRouter = createTRPCRouter({
  set: protectedProcedure
    .input(
      z.object({
        key: z.string(),
        value: z.string(),
        name: z.string(),
        messageId: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      let pdfText = "";
      try {
        const base64Data = input.value.replace(
          /^data:application\/pdf;base64,/,
          ""
        );

        // Create a binary buffer from the Base64 data
        const binaryBuffer = Buffer.from(base64Data, "base64");
        const pdfData = await pdf(binaryBuffer);
        console.log(pdfData.text, ": is hello!");
        pdfText = pdfData.text;
      } catch (e) {
        console.log(e, "error");
      }

      // const res = await kv.hset(input.key, {
      //   content: pdfText,
      //   name: input.name,
      //   messageId: input.messageId,
      // }); // 1 hour

      const res = await kv.lpush(input.key, {
        content: pdfText,
        name: input.name,
        messageId: input.messageId,
      });

      kv.expire(input.key, 60 * 60); // 1 hour

      console.log(res, input.key, "res kvset");
    }),
  get: protectedProcedure
    .input(z.object({ key: z.string() }))
    .query(async ({ input }) => {
      const res = await kv.hget(input.key, "name");
      return res as string;
    }),
  getAll: protectedProcedure
    .input(z.object({ key: z.string() }))
    .query(async ({ input }) => {
      const res = await kv.lrange(input.key, 0, -1);
      return res as unknown as {
        content: string;
        name: string;
        messageId: string;
      }[];
    }),
});
