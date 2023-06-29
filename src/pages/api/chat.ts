import { Message, OpenAIStream, StreamingTextResponse } from "ai";
import { NextRequest } from "next/server";
import { openai, PrismaRoleSchema } from "src/utils/openai";

import { PrismaClient } from "@prisma/client/edge";
import { CreateChatCompletionResponse } from "openai-edge";
import { currentLocale } from "src/lib/utils";

const prisma = new PrismaClient();

export const config = {
  runtime: "edge",
};

export default async function handler(req: NextRequest) {
  const {
    messages,
    chatId,
    chatName,
    promptString,
  }: {
    messages: Message[];
    chatId: string;
    chatName: string;
    promptString: string | undefined;
  } = await req.json();

  if (promptString) {
    messages.unshift({ role: "system", content: promptString, id: "0" });
  }

  //console.log(currentLocale(req), "current locale");

  const response = await openai.createChatCompletion({
    model: "gpt-4",
    stream: true,
    messages: messages.map((message) => ({
      role: message.role,
      content: message.content,
    })),
  });

  try {
    const stream = OpenAIStream(response, {
      onStart: async () => {
        //save prompt on db
        if (messages.length === 1 || (promptString && messages.length === 2))
          return;

        const message = messages.at(-1)!;

        await prisma.message.create({
          data: {
            content: message.content,
            role: PrismaRoleSchema(message.role),
            chatId,
          },
        });
      },
      onCompletion: async (completion) => {
        //save completion on db
        await prisma.message.create({
          data: {
            content: completion,
            role: "SYSTEM",
            chatId,
          },
        });

        if (!chatName) {
          const result = await openai.createChatCompletion({
            model: "gpt-4",
            messages: [
              {
                role: "system",
                content: `Given the first two messages: [${
                  messages[messages[0]?.role === "user" ? 0 : 1]?.content //if first message is not user, then first one is system
                }, ${completion}], name this conversation with a maximum of 6 words.`,
              },
            ],
          });

          const data: CreateChatCompletionResponse = await result.json();

          const systemMessage = data.choices[0];

          if (!systemMessage || !systemMessage.message) {
            throw new Error("No system message returned from OpenAI");
          }

          await prisma.chat.update({
            where: {
              id: chatId,
            },
            data: {
              name: systemMessage.message.content,
            },
          });
        }
      },
    });

    return new StreamingTextResponse(stream);
  } catch (error) {
    const chunks =
      "Unfortunately this conversation has reached its message limit, please start a new chat".split(
        " "
      );
    const stream = mockStream(chunks);
    return new StreamingTextResponse(stream);
  }
  // Respond with the stream
}

const mockStream = (chunks: string[]) => {
  return new ReadableStream({
    async start(controller) {
      for (const chunk of chunks) {
        const bytes = new TextEncoder().encode(chunk + " ");
        controller.enqueue(bytes);
        await new Promise((r) =>
          setTimeout(
            r,
            // create a function to get a random number between 10ms and 50ms to simulate a random delay
            Math.floor(Math.random() * 100 + 10)
          )
        );
      }
      controller.close();
    },
  });
};
