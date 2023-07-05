import { z } from "zod";

import { createTRPCRouter, protectedProcedure, publicProcedure } from "src/server/api/trpc";
import { TRPCError } from "@trpc/server";

export const drugRouter = createTRPCRouter({
  getInfo: protectedProcedure
    .input(z.object({ id: z.string().optional(), name: z.string().optional() }))
    .mutation(({ ctx, input }) => {
      if (!input.id && !input.name) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You must provide either an id or a name",
        });
      }

      console.log(input.id, "input id");

      if (input.id) {
        return ctx.prisma.drug.findUnique({
          where: {
            id: input.id,
          },
        });
      } else if (input.name) {
        return ctx.prisma.drug.findFirst({
          where: {
            name: input.name.toUpperCase(),
          },
        });
      }
    }),
  getInfoQuery: publicProcedure
    .input(z.object({ id: z.string().optional(), name: z.string().optional() }))
    .query(({ ctx, input }) => {
      if (!input.id && !input.name) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You must provide either an id or a name",
        });
      }

      console.log(input.id, "input id");

      if (input.id) {
        return ctx.prisma.drug.findUnique({
          where: {
            id: input.id,
          },
        });
      } else if (input.name) {
        return ctx.prisma.drug.findFirst({
          where: {
            name: input.name.toUpperCase(),
          },
        });
      }
    }),
});
