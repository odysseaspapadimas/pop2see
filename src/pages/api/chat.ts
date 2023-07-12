import { AIStream, AIStreamCallbacks, StreamingTextResponse } from "ai";
import { NextRequest } from "next/server";
import { openai, parseOpenAIStream, PrismaRoleSchema } from "src/utils/openai";

import { PrismaClient } from "@prisma/client/edge";
import {
  ChatCompletionFunctions,
  CreateChatCompletionRequest,
  CreateChatCompletionRequestFunctionCall,
  CreateChatCompletionResponse,
} from "openai-edge";
// import { currentLocale } from "src/lib/utils";

const prisma = new PrismaClient();

export const config = {
  runtime: "edge",
};

const functions: ChatCompletionFunctions[] = [
  {
    name: "get_current_weather",
    description:
      "Get the current weather, do not assume the users location and ask for it if not provided. Attach an emoji according to the weather e.g ☀️ for sunny, 🌧 for rainy etc.",
    parameters: {
      type: "object",
      properties: {
        location: {
          type: "string",
          description:
            "The city and country if required e.g London, UK, ask the user for their location if not provided, do not assume the users location.",
        },
        format: {
          type: "string",
          enum: ["celsius", "fahrenheit"],
          description:
            "The temperature unit to use. Infer this from the users location.",
        },
      },
      required: ["location", "format"],
    },
  },
  {
    name: "scan_barcode",
    description:
      "Open QR scanner. Answer by saying only 'Sure, opening QR Scanner shortly'.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_current_time",
    description: "Get the current time",
    parameters: {
      type: "object",
      properties: {},
      required: [],
    },
  },
  {
    name: "get_drug_info",
    description: `Get drug information based on id or name, respond in the language of the user, format your response like this
      Drug with ID <id here> is named: <drug name here>
      - Dosage: <dosage information>
      - Doses: <doses information> 
    `,
    parameters: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "The id of the drug",
        },
        name: {
          type: "string",
          description: "The name of the drug",
        },
      },
      required_or: ["id", "name"],
    },
  },
];

export default async function handler(req: NextRequest) {
  const {
    messages,
    function_call,
    chatId,
    chatName,
    promptString,
  }: {
    messages: CreateChatCompletionRequest["messages"] & { file?: string }[];
    function_call: CreateChatCompletionRequestFunctionCall;
    chatId: string;
    chatName: string;
    promptString: string | undefined;
  } = await req.json();

  if (promptString) {
    messages.unshift({ role: "system", content: promptString });
  }
  
  //console.log(currentLocale(req), "current locale");

  const response = await openai.createChatCompletion({
    model: "gpt-3.5-turbo-0613",
    stream: true,
    messages,
    functions,
    function_call,
  });

  try {
    const stream = OpenAIStream(response, {
      onStart: async () => {
        //save prompt on db
        if (messages.length === 1 || (promptString && messages.length === 2))
          return;

        const message = messages.at(-1)!;

        console.log(message.content, message.role, "onStart");
        if (message.role === "function" || !message.content) return;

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
        console.log(completion, "oncomplete");
        try {
          const parsed = JSON.parse(completion);
          if (parsed.function_call) return;
        } catch (error) {}
        await prisma.message.create({
          data: {
            content: completion,
            role: "ASSISTANT",
            chatId,
          },
        });

        if (!chatName) {
          const result = await openai.createChatCompletion({
            model: "gpt-3.5-turbo",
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
    console.error(error, "error");
    const chunks =
      "Unfortunately this conversation has reached its message limit, please start a new chat".split(
        " "
      );
    const stream = mockStream(chunks);
    return new StreamingTextResponse(stream);
  }
  //Respond with the stream

  //const stream = OpenAIStream(response);
  //return new StreamingTextResponse(stream);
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

export function OpenAIStream(
  res: Response,
  cb?: AIStreamCallbacks
): ReadableStream {
  if (res.ok) {
    return AIStream(res, parseOpenAIStream(), cb);
  } else {
    if (res.body) {
      const reader = res.body.getReader();
      return new ReadableStream({
        async start(controller) {
          const { done, value } = await reader.read();
          if (!done) {
            const errorText = new TextDecoder().decode(value);
            controller.error(new Error(`Response error: ${errorText}`));
          }
        },
      });
    } else {
      return new ReadableStream({
        start(controller) {
          controller.error(new Error("Response error: No response body"));
        },
      });
    }
  }
}
