import { PollyClient, SynthesizeSpeechCommand } from "@aws-sdk/client-polly";
import { NextApiRequest, NextApiResponse } from "next";

const polly = new PollyClient({
    region: "eu-central-1",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  });

const pollyTts = async (text: string) => {
  const command = new SynthesizeSpeechCommand({
    OutputFormat: "mp3",
    Text: text,
    VoiceId: "Joanna",
  });
  try {
    const data = await polly.send(command);
    // process data.

    return data.AudioStream;
  } catch (error) {
    // error handling.

    console.log(error, "error");
  } finally {
    // finally.
  }
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const text = req.body.text;
  const audio = await pollyTts(text);

  res.send(audio);
}
