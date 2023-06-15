import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "src/server/api/trpc";
import { PromptOptionsSchema } from "prisma/generated/zod";

export const userRouter = createTRPCRouter({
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
});
