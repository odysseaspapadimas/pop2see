import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { type GetServerSidePropsContext } from "next";
import {
  getServerSession,
  type NextAuthOptions,
  type DefaultSession,
  Session,
} from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";

import { PromptOptionsType } from "prisma/generated/zod";
import { env } from "src/env.mjs";
import { prisma } from "src/server/db";
import { IncomingWebhook } from "@slack/webhook";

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
      showBraille: boolean;
      showTts: boolean;
      authenticated: boolean;
      // ...other properties
    } & DefaultSession["user"];
  }

  interface User {
    promptOptions?: PromptOptionsType[];
    showBraille: boolean;
    showTts: boolean;
    authenticated: boolean;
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
    jwt: async ({ token }) => {
      return token;
    },
    session: async ({ session, user, token }) => {
      if (token) {
        const user = {
          id: "clkqpr3810000qk0ha2kzli5o",
          email: "preview@account.com",
          name: "Preview Account",
          image: "https://avatars.githubusercontent.com/u/26507069?v=4",
          showBraille: false,
          showTts: false,
          promptOptions: [],
          authenticated: true,
        };

        return {
          ...session,
          user: {
            ...user,
          },
        };
      }
      return {
        ...session,
        user: {
          ...user,
        },
      };
    },
    // signIn: async ({ user: { email } }) => {
    //   const emails = process.env.AUTHORIZED_EMAILS!.split(",");
    //   const authorized = emails.includes(email!);
    //   if (authorized) {
    //     return true;
    //   } else {
    //     return "/signin?unauthorized";
    //   }
    // },
    redirect: async ({ url, baseUrl }) => {
      if (url.includes("signin")) {
        return baseUrl;
      }
      return url;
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
    async createUser({ user }) {
      const webhook = new IncomingWebhook(process.env.SLACK_WEBHOOK_URL!);
      webhook.send({
        text: `New user just signed up ${user.name}\n${user.email}`,
      });
    },
  },
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    }),
    CredentialsProvider({
      credentials: {},
      async authorize() {
        return Promise.resolve({
          id: "clkqpr3810000qk0ha2kzli5o",
          email: "preview@account.com",
          name: "Preview Account",
          image: "https://avatars.githubusercontent.com/u/26507069?v=4",
          showBraille: false,
          showTts: false,
          promptOptions: [],
          authenticated: true,
        });
      },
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
  pages: {
    signIn: "/signin",
  },
  session: {
    strategy:
      process.env.VERCEL_ENV === "preview" &&
      process.env.NODE_ENV === "development"
        ? "jwt"
        : "database",
  },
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
