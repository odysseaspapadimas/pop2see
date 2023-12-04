import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "src/server/api/trpc";
import { openai } from "src/utils/openai";
import { prisma } from "src/server/db";

const getPrompt = async () => {
  const response = await prisma.prompt.findUnique({
    where: {
      id: "clpqq6nuc00006h0u6ho106q9",
    },
  });

  return response;
}

export const chatgptRouter = createTRPCRouter({
  // sendMessage: protectedProcedure
  //   .input(z.object({ message: z.string(), chatId: z.string() }))
  //   .mutation(async ({ ctx, input }) => {
  //     const { chat } = await ctx.prisma.message.create({
  //       data: {
  //         content: input.message,
  //         role: "USER",
  //         chatId: input.chatId,
  //       },
  //       include: {
  //         chat: {
  //           include: {
  //             messages: true,
  //           },
  //         },
  //       },
  //     });

  //     const messages: ChatCompletionRequestMessage[] = chat.messages.map(
  //       (message) => ({
  //         role: ChatGPTMessageRole[message.role],
  //         content: message.content,
  //       })
  //     );

  //     if (ctx.session.user.promptOptions) {
  //       function customSort(a: string, b: string): number {
  //         const sortOrder = ["DYSLEXIA", "DISTRACTIBILITY", "BRIEF"];
  //         const indexA = sortOrder.indexOf(a);
  //         const indexB = sortOrder.indexOf(b);
  //         return indexA - indexB;
  //       }
  //       let promptOptions = ctx.session.user.promptOptions
  //         .sort(customSort)
  //         .map((option) => systemPrompt[option])
  //         .join(" ");

  //       if (promptOptions.length > 2) {
  //         promptOptions += " Here is my question/statement:";
  //       }

  //       messages.unshift({ role: "system", content: promptOptions });
  //     }

  //     const payload: CreateChatCompletionRequest = {
  //       model: "gpt-4",
  //       messages,
  //     };

  //     const result = await openai.createChatCompletion(payload);

  //     if (result.status === 200) {
  //       throw new TRPCError({
  //         code: "INTERNAL_SERVER_ERROR",
  //         message: "OpenAI API is down. Please try again later.",
  //       });
  //     }

  //     const systemMessage = result.data.choices[0];

  //     if (!systemMessage || !systemMessage.message) {
  //       throw new Error("No system message returned from OpenAI");
  //     }

  //     const res = await ctx.prisma.message.create({
  //       data: {
  //         content: systemMessage.message.content,
  //         role: PrismaRoleSchema(systemMessage.message.role),
  //         chat: {
  //           connect: {
  //             id: chat.id,
  //           },
  //         },
  //       },
  //     });

  //     if (!chat.name) {
  //       const result = await openai.createChatCompletion({
  //         model: "gpt-4",
  //         messages: [
  //           {
  //             role: "system",
  //             content: `Given the first two messages: ${messages[0]?.content} ${messages[1]?.content}, name this conversation with a maximum of 6 words.`,
  //           },
  //         ],
  //       });

  //       const systemMessage = result.data.choices[0];

  //       if (!systemMessage || !systemMessage.message) {
  //         throw new Error("No system message returned from OpenAI");
  //       }
  //       console.log(systemMessage, "systemmesssage name");

  //       await ctx.prisma.chat.update({
  //         where: {
  //           id: chat.id,
  //         },
  //         data: {
  //           name: systemMessage.message.content,
  //         },
  //       });
  //     }

  //     return res;
  //   }),

  getChats: protectedProcedure.query(async ({ ctx }) => {
    const result = await ctx.prisma.chat.findMany({
      where: {
        userId: ctx.session.user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return result;
  }),

  getChat: protectedProcedure
    .input(z.object({ chatId: z.string() }))
    .query(async ({ input, ctx }) => {
      const result = await ctx.prisma.chat.findUnique({
        where: {
          id: input.chatId,
        },
        include: {
          messages: {
            orderBy: {
              createdAt: "asc",
            },
          },
        },
      });

      return result;
    }),

  createChat: protectedProcedure
    .input(
      z.object({ id: z.string(), message: z.string(), messageId: z.string() })
    )
    .mutation(async ({ ctx, input }) => {
      const chat = await ctx.prisma.chat.create({
        data: {
          id: input.id,
          userId: ctx.session.user.id,
          messages: {
            create: [
              { id: input.messageId, content: input.message, role: "USER" },
            ],
          },
        },
        include: {
          messages: true,
        },
      });

      return chat;
    }),

  deleteChat: protectedProcedure
    .input(z.object({ chatId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.chat.delete({
        where: {
          id: input.chatId,
        },
      });
    }),
  getWeather: protectedProcedure
    .input(z.object({ location: z.string() }))
    .mutation(async ({ input }) => {
      const geoResult = await fetch(
        `http://api.openweathermap.org/geo/1.0/direct?q=${input.location}&limit=1&appid=${process.env.WEATHER_API_KEY}`
      );

      const geoData = await geoResult.json();

      if (!geoData.length) {
        throw new Error("No location found");
      }

      const {
        lat,
        lon,
      }: {
        lat: number;
        lon: number;
        local_names: { [key: string]: string };
        country: string;
      } = geoData[0];

      const weatherResult = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}&units=metric`
      );

      const weatherData = await weatherResult.json();

      return weatherData;
    }),
  vision: protectedProcedure
    .input(z.object({ image: z.string(), locale: z.string() }))
    .mutation(async ({ input }) => {
      const prompt = await getPrompt();
      const res = await openai.chat.completions.create({
        model: "gpt-4-vision-preview",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Whats in this image? Be descriptive. Example: The image shows a man in front of a neutral-colored wall. He has short hair, wears glasses, and is donning a pair of over-ear headphones. Respond in the language based on this locale: ${input.locale}.`,
                // The text prompt includes instructions for the OpenAI model to
                // describe the image and format the response in a certain way.
              },
              {
                type: "image_url",
                image_url: {
                  // Attach the base64 image data to the request, formatted as a
                  // data URL.
                  url: `data:image/jpeg;base64,${input.image}`,
                  detail: "low",
                },
              },
            ],
          },
        ],
        max_tokens: 350, // Set a limit on the number of tokens (words) the model should generate.
      });

      console.log(res.choices[0]?.message.content, "res");

      return res;
    }),
  editPrompt: protectedProcedure
    .input(z.object({ prompt: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const result = await ctx.prisma.prompt.update({
        where: {
          id: "clpqq6nuc00006h0u6ho106q9",
        },
        data: {
          content: input.prompt,
        },
      });

      return result;
    }),

  getPrompt: protectedProcedure.query(async ({ ctx }) => {
    const result = await ctx.prisma.prompt.findUnique({
      where: {
        id: "clpqq6nuc00006h0u6ho106q9",
      },
    });

    return result;
  }),
});
