import {
  AIStream,
  AIStreamCallbacks,
  Message,
  OpenAIStream,
  StreamingTextResponse,
} from "ai";
import { NextRequest } from "next/server";
import { openai, parseOpenAIStream, PrismaRoleSchema } from "src/utils/openai";

import { PrismaClient } from "@prisma/client/edge";
import {
  ChatCompletionFunctions,
  ChatCompletionRequestMessage,
  CreateChatCompletionRequestFunctionCall,
  CreateChatCompletionResponse,
} from "openai-edge";
import { getWeather } from "src/lib/server-functions";
import { kv } from "@vercel/kv";
// import { currentLocale } from "src/lib/utils";

const prisma = new PrismaClient();

export const config = {
  runtime: "edge",
};

export const functions: ChatCompletionFunctions[] = [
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
            "The city and country if required, do not assume the user's location.",
        },
        format: {
          type: "string",
          enum: ["celsius", "fahrenheit"],
          description:
            "The temperature unit to use. Infer this from the users location. Reply with C or F",
        },
      },
      required: ["location", "format"],
    },
  },
  {
    name: "scan_barcode",
    description: "Answer by saying only 'Sure, opening QR Scanner shortly'.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_drug_expiration_date",
    description:
      "Reply with 'Sure, opening camera, please scan the side package'",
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
  {
    name: "get_hospital_info",
    description: "Get hospital information based on name",
    parameters: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description:
            'The name of the hospital, infer the hospital from this list: ["ΠΓΝΠ"]',
        },
      },
      required: ["name"],
    },
  },
  {
    name: "call_number",
    description: "Call a number",
    parameters: {
      type: "object",
      properties: {
        number: {
          type: "string",
          description: "The number to call",
        },
      },
      required: ["number"],
    },
  },
];

export default async function handler(req: NextRequest) {
  const {
    messages: extraMessages,
    function_call,
    chatId,
    chatName,
    promptString,
  }: {
    messages: Message[];
    function_call: CreateChatCompletionRequestFunctionCall;
    chatId: string;
    chatName: string;
    promptString: string | undefined;
  } = await req.json();

  const messages: ChatCompletionRequestMessage[] = extraMessages.map(
    ({ content, role, name }) => ({ content, role, name })
  );

  const kvRes: { name: string; content: string; messageId: string }[] | null =
    await kv.lrange(chatId, 0, -1);
  console.log(kvRes, "kvres");

  if (kvRes.length > 0) {
    messages.unshift({
      role: "system",
      content: `You have the capability of reading PDF files. This is a list of the current available PDFs provided to you: ${kvRes.map(
        (item) => `Name: ${item.name}, Content: ${item.content.trim()}}, `
      )}`,
    });
  }

  if (promptString) {
    messages.unshift({ role: "system", content: promptString });
  }

  console.log(messages, "messages");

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
      experimental_onFunctionCall: async (
        { name, arguments: args },
        createFunctionCallMessages
      ) => {
        if (name === "get_current_weather") {
          const location = args.location as string;

          if (!location) {
            const newMessages = createFunctionCallMessages(
              "In order to provide you with accurate weather information, could you please provide the name of a city or a specific location"
            );
            return openai.createChatCompletion({
              //@ts-ignore
              messages: [...messages, ...newMessages],
              stream: true,
              model: "gpt-3.5-turbo-0613",
              functions,
            });
          }

          const weatherData = await getWeather({ location });

          const newMessages = createFunctionCallMessages(weatherData);

          return openai.createChatCompletion({
            //@ts-ignore
            messages: [...messages, ...newMessages],
            stream: true,
            model: "gpt-3.5-turbo-0613",
            functions,
          });
        } else if (name === "get_drug_info") {
          const { id, name } = args as { id?: string; name?: string };

          if (!id && !name) {
            const newMessages = createFunctionCallMessages(
              "Please provide either a drug id or name"
            );
            return openai.createChatCompletion({
              //@ts-ignore
              messages: [...messages, ...newMessages],
              stream: true,
              model: "gpt-3.5-turbo-0613",
              functions,
            });
          }

          const drug = await prisma.drug.findFirst({
            where: {
              id: id || undefined,
              name: name?.toUpperCase() || undefined,
            },
          });

          if (!drug) {
            const newMessages = createFunctionCallMessages("No drug found");
            return openai.createChatCompletion({
              //@ts-ignore
              messages: [...messages, ...newMessages],
              stream: true,
              model: "gpt-3.5-turbo-0613",
              functions,
            });
          }

          const newMessages = createFunctionCallMessages(JSON.stringify(drug));

          return openai.createChatCompletion({
            //@ts-ignore
            messages: [...messages, ...newMessages],
            stream: true,
            model: "gpt-3.5-turbo-0613",
            functions,
          });
        } else if (name === "get_hospital_info") {
          const { name } = args as { name?: string };

          if (!name) {
            const newMessages = createFunctionCallMessages(
              "Please provide a hospital name"
            );
            return openai.createChatCompletion({
              //@ts-ignore
              messages: [...messages, ...newMessages],
              stream: true,
              model: "gpt-3.5-turbo-0613",
              functions,
            });
          }

          const hospital = await prisma.hospital.findFirst({
            where: {
              name: name.toUpperCase(),
            },
            include: {
              clinics: true,
            },
          });

          if (!hospital) {
            const newMessages = createFunctionCallMessages("No hospital found");
            return openai.createChatCompletion({
              //@ts-ignore
              messages: [...messages, ...newMessages],
              stream: true,
              model: "gpt-3.5-turbo-0613",
              functions,
            });
          }

          const newMessages = createFunctionCallMessages(
            JSON.stringify(hospital)
          );

          return openai.createChatCompletion({
            //@ts-ignore
            messages: [...messages, ...newMessages],
            stream: true,
            model: "gpt-3.5-turbo-0613",
            functions,
          });
        }
      },
      onStart: async () => {
        //save prompt on db
        if (
          extraMessages.length === 1 ||
          (promptString && extraMessages.length === 2)
        )
          return;

        const message = extraMessages.at(-1)!;

        console.log(message.content, message.role, "onStart");
        if (message.role === "function" || !message.content) return;

        await prisma.message.create({
          data: {
            id: message.id,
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

    const stream = mockStream(
      "Unfortunately this conversation has reached its message limit, please start a new chat"
    );
    return new StreamingTextResponse(stream);
  }
  //Respond with the stream

  //const stream = OpenAIStream(response);
  //return new StreamingTextResponse(stream);
}

const mockStream = (message: string) => {
  const chunks = message.split(" ");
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

export function _OpenAIStream(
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
