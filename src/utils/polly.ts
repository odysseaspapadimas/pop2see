import { PollyClient } from "@aws-sdk/client-polly";
import { env } from "src/env.mjs";

export const polly = new PollyClient({
  region: "eu-central-1",
  credentials: {
    accessKeyId: env.AWS_ACCESS_KEY_ID,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
  },
});

export const pollyTts = async ({ text }: { text: string }) => {
  const res = await fetch("/api/polly", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  });

  if (!res.ok || !res.body)
    throw new Error(`${res.status} = ${res.statusText}`);

  const reader = res.body.getReader();
  const chunks = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }

  const blob = new Blob(chunks, { type: "audio/mp3" });

  const audioUrl = URL.createObjectURL(blob);

  return audioUrl;
};
