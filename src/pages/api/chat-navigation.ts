// ./app/api/chat/route.ts
import OpenAI from "openai";
import { OpenAIStream, StreamingTextResponse } from "ai";
import { ChatCompletionMessageParam } from "openai/resources";

// Create an OpenAI API client (that's edge friendly!)
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "",
});

// IMPORTANT! Set the runtime to edge
export const runtime = "edge";

export default async function POST(req: Request) {
  // Extract the `prompt` from the body of the request
  const { messages, data } = await req.json();

  const initialMessages = messages.slice(0, -1);
  const systemPrompt: ChatCompletionMessageParam = {
    content: [
      {
        type: "image_url",
        //@ts-expect-error ez
        image_url: "http://pyrate.ddns.net:5010/IMG_20231130_140351.jpg",
      },
      {
        type: "text",
        text: "With this image in mind, I would like you to help navigate to the desired destination based on the image and directions the user provides.",
      },
    ],
    role: "system"
  };
  initialMessages.push(systemPrompt);
  const currentMessage = messages[messages.length - 1];

  console.log(initialMessages, "messages");

  // Ask OpenAI for a streaming chat completion given the prompt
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

  // Convert the response into a friendly text-stream
  const stream = OpenAIStream(response);
  // Respond with the stream
  return new StreamingTextResponse(stream);
}
