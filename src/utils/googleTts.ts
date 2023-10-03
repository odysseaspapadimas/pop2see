import { env } from "src/env.mjs";

export const googleTts = async ({
  text,
  locale,
}: {
  text: string;
  locale: string;
}) => {
  const res = await fetch(
    "https://texttospeech.googleapis.com/v1/text:synthesize",
    {
      method: "POST",
      headers: {
        "x-goog-api-key": process.env.NEXT_PUBLIC_GOOGLE_TTS_API_KEY!,
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({
        input: {
          text: text,
        },
        voice: {
          languageCode: locale,
        },
        audioConfig: {
          audioEncoding: "MP3",
        },
      }),
    }
  );

  const data = await res.json();

  const audio = data.audioContent;
  const audioUrl = `data:audio/mpeg;base64,${audio}`;
  return audioUrl;
};
