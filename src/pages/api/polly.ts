import { SynthesizeSpeechCommand } from "@aws-sdk/client-polly";
import { NextApiRequest, NextApiResponse } from "next";
import { polly } from "src/utils/polly";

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
