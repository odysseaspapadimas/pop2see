import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { type GetServerSidePropsContext } from "next";
import {
  getServerSession,
  type NextAuthOptions,
  type DefaultSession,
  Session,
} from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PromptOptionsType } from "prisma/generated/zod";
import { env } from "src/env.mjs";
import { prisma } from "src/server/db";

/**
 * Module augmentation for `next-auth` types. Allows us to add custom properties to the `session`
 * object and keep type safety.
 *
 * @see https://next-auth.js.org/getting-started/typescript#module-augmentation
 */
declare module "next-auth" {
  interface Session extends DefaultSession {
    user: {
      id: string;
      promptOptions?: PromptOptionsType[];
      // ...other properties
    } & DefaultSession["user"];
  }

  interface User {
    promptOptions?: PromptOptionsType[];
  }
}

export type SessionUpdate = (data?: any) => Promise<Session | null>;

/**
 * Options for NextAuth.js used to configure adapters, providers, callbacks, etc.
 *
 * @see https://next-auth.js.org/configuration/options
 */
export const authOptions: NextAuthOptions = {
  callbacks: {
    session: async ({ session, user }) => {
      // if (process.env.NODE_ENV === "development") {
      //   return (session = {
      //     user: {
      //       id: "cliu2mf7f0000wcn0j4mg7ia2",
      //       name: "Odysseas Papadimas",
      //       email: "odysseas.patra@gmail.com",
      //       image:
      //         "https://lh3.googleusercontent.com/a/AAcHTtfmBXQ_74XM1EgnibVNfOwCUVS10pvmZTaOwYKC=s96-c",
      //       promptOptions: ["BRIEF"],
      //     },
      //     expires: "2023-07-27T08:28:48.685Z",
      //   });
      // }
      return {
        ...session,
        user: {
          ...user,
        },
      };
    },
  },
  events: {
    async signIn({ account, isNewUser, user }) {
      if (isNewUser && account?.type == "oauth") {
        await prisma.user.update({
          where: {
            id: user.id,
          },
          data: {
            emailVerified: new Date(),
          },
        });
      }
    },
  },
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    }),
    /**
     * ...add more providers here.
     *
     * Most other providers require a bit more work than the Discord provider. For example, the
     * GitHub provider requires you to add the `refresh_token_expires_in` field to the Account
     * model. Refer to the NextAuth.js docs for the provider you want to use. Example:
     *
     * @see https://next-auth.js.org/providers/github
     */
  ],
};

/**
 * Wrapper for `getServerSession` so that you don't need to import the `authOptions` in every file.
 *
 * @see https://next-auth.js.org/configuration/nextjs
 */
export const getServerAuthSession = (ctx: {
  req: GetServerSidePropsContext["req"];
  res: GetServerSidePropsContext["res"];
}) => {
  return getServerSession(ctx.req, ctx.res, authOptions);
};
