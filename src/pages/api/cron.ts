import { IncomingWebhook } from "@slack/webhook";
import type { NextApiRequest, NextApiResponse } from "next";
import dayjs from "dayjs";
import { ChatCompletionMessageParam } from "openai/resources";
import { openai } from "src/utils/openai";

export default async function handler(
  request: NextApiRequest,
  response: NextApiResponse
) {
  const today = dayjs(new Date()).format("dddd");
  const messages = [
    { role: "system", content: "You are a helpful assistant." },
    { role: "system", content: `Today is: ${today}` },
    {
      role: "user",
      content:
        "We have a slack channel for our team. I want to send a message to the channel. Gilda is our social media person. She always forgets to send the posts in the channel. I want you to remind her to send the posts in the channel. Reply only with the message you create for Gilda. I don't want you to specifically mention the task she has to do. Just remind her that it's time. This will be posted with a cron job multiple times a week so try to be as original in your messages as possible. Make it fun and engaging. Mention the day of the week.",
    },
  ] as ChatCompletionMessageParam[];

  const res = await openai.chat.completions.create({
    model: "gpt-3.5-turbo-1106",
    messages,
    temperature: 1,
  });

  console.log(res.choices[0]?.message, "res");

  if (res.choices[0]?.message.content) {
    const webhook = new IncomingWebhook(process.env.SLACK_GILDA_URL!);
    webhook.send({
      text: res.choices[0].message.content,
    });
  }

  response.json({ message: "Message sent" });
}
