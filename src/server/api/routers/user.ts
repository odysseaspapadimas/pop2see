import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "src/server/api/trpc";
import { PromptOptionsSchema } from "prisma/generated/zod";
import { systemPrompt } from "src/utils/openai";

export const userRouter = createTRPCRouter({
  getPromptOptions: protectedProcedure.query(async ({ ctx }) => {
    const res = await ctx.prisma.user.findUnique({
      where: {
        id: ctx.session.user.id,
      },
      select: {
        promptOptions: true,
      },
    });
    return res?.promptOptions;
  }),
  updatePromptOptions: protectedProcedure
    .input(z.object({ promptOptions: PromptOptionsSchema.array() }))
    .mutation(async ({ ctx, input }) => {
      //
      const res = await ctx.prisma.user.update({
        where: {
          id: ctx.session.user.id,
        },
        data: {
          promptOptions: input.promptOptions,
        },
      });
      return res;
    }),
  authenticate: protectedProcedure
    .input(z.object({ password: z.string() }))
    .mutation(async ({ ctx, input }) => {
      if (input.password === process.env.AUTH_PASSWORD) {
        const res = await ctx.prisma.user.update({
          where: {
            id: ctx.session.user.id,
          },
          data: {
            authenticated: true,
          },
        });
        return res;
      } else {
        throw new Error("Incorrect password");
      }
    }),
  getPromptString: protectedProcedure.query(async ({ ctx }) => {
    const res = await ctx.prisma.user.findUnique({
      where: {
        id: ctx.session.user.id,
      },
      select: {
        promptOptions: true,
      },
    });

    const promptOptions = res?.promptOptions;

    if (!promptOptions) return [];

    function customSort(a: string, b: string): number {
      const sortOrder = ["DYSLEXIA", "DISTRACTIBILITY", "BRIEF"];
      const indexA = sortOrder.indexOf(a);
      const indexB = sortOrder.indexOf(b);
      return indexA - indexB;
    }
    let promptString = promptOptions
      .sort(customSort)
      .map((option) => systemPrompt[option])
      .join(" ");

    if (promptOptions.length > 2) {
      promptString += " Here is my question/statement:";
    }

    return promptString;
  }),

  toggleShowBraille: protectedProcedure.mutation(async ({ ctx }) => {
    const res = await ctx.prisma.user.update({
      where: {
        id: ctx.session.user.id,
      },
      data: {
        showBraille: !ctx.session.user.showBraille,
      },
    });
    return res;
  }),
  toggleShowTts: protectedProcedure.mutation(async ({ ctx }) => {
    const res = await ctx.prisma.user.update({
      where: {
        id: ctx.session.user.id,
      },
      data: {
        showTts: !ctx.session.user.showTts,
      },
    });
    return res;
  }),
});
