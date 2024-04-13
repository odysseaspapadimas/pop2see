import OpenAI from "openai";
import { OpenAIStream, StreamingTextResponse } from "ai";
import { PrismaClient } from "@prisma/client/edge";
import { withAccelerate } from "@prisma/extension-accelerate";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "",
});

const prisma = new PrismaClient().$extends(withAccelerate());

export const runtime = "edge";

export default async function POST(req: Request) {
  const { messages, data, chatId } = await req.json();

  const initialMessages = messages.slice(0, -1);
  const currentMessage = messages[messages.length - 1];

  const response = await openai.chat.completions.create({
    model: "gpt-4-vision-preview",
    stream: true,
    max_tokens: 300,
    messages: [
      ...initialMessages,
      {
        ...currentMessage,
        content: [
          { type: "text", text: currentMessage.content },
          {
            type: "image_url",
            image_url: `data:image/jpeg;base64,${data.image}`,
          },
        ],
      },
    ],
  });

  const stream = OpenAIStream(response, {
    onStart: async () => {
      if (!chatId) return;
      //push the initial messages to the chat
      // await prisma.message.create({
      //   data: {
      //     content: "",
      //     role: "USER",
      //     chatId,
      //     image: data.image,
      //   },
      // });
    },
    onCompletion: async (completion) => {
      if (!chatId) return;
      //push the completion to the chat

      await prisma.message.create({
        data: {
          content: completion,
          role: "ASSISTANT",
          chatId,
          image: data.image,
        },
      });
    },
  });
  return new StreamingTextResponse(stream);
}
