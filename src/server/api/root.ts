import { createTRPCRouter } from "src/server/api/trpc";
import { chatgptRouter } from "./routers/chatgpt";
import { userRouter } from "./routers/user";
import { ttsRouter } from "./routers/tts";
import { drugRouter } from "./routers/drug";
import { kvRouter } from "./routers/kv";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  chatgpt: chatgptRouter,
  user: userRouter,
  tts: ttsRouter,
  drug: drugRouter,
  kv: kvRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;
