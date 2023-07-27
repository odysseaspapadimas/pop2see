import { useMantineTheme } from "@mantine/core";
import { IconMicrophone } from "@tabler/icons-react";
import { useState } from "react";
//@ts-ignore
import MicRecorder from "mic-recorder-to-mp3";

const recorder = new MicRecorder({
  bitRate: 128,
});

const RecordAudio = ({
  setInput,
}: {
  setInput: React.Dispatch<React.SetStateAction<string>>;
}) => {
  const theme = useMantineTheme();

  const getTranscript = async (audioData: Blob) => {
    console.log("rec complete");

    const formData = new FormData();

    formData.append("file", audioData, "audio.mp3");
    formData.append("model", "whisper-1");
    formData.append("language", "en");

    console.log(formData, "formData");

    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      headers: {
        Authorization: `Bearer ${process.env.NEXT_PUBLIC_OPENAI_API_KEY}`,
      },
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    return data.text;
  };

  const [recording, setRecording] = useState(false);

  const handleClick = () => {
    if (!recording) {
      setRecording(true);
      recorder
        .start()
        .then(() => {
          // something else
        })
        .catch((e: Error) => {
          console.error(e);
        });
    } else {
      setRecording(false);
      recorder
        .stop()
        .getMp3()
        .then(async (arrayItems: [BlobPart[], Blob]) => {
          // do what ever you want with buffer and blob
          // Example: Create a mp3 file and play

          console.log(arrayItems, "array items");

          const [buffer, blob] = arrayItems;
          const file = new File(buffer, "audio.mp3", {
            type: blob.type,
            lastModified: Date.now(),
          });

          const text = await getTranscript(file);
          setInput(text);
          console.log(text, "text");
        })
        .catch((e: Error) => {
          console.log(e);
        });
    }
  };

  return (
    <button aria-label="speech to text" onClick={handleClick} type="button">
      <IconMicrophone
        className={`cursor-pointer ${recording ? "animate-pulse" : ""}`}
        color={recording ? theme.colors.blue[6] : theme.primaryColor[6]}
      />
    </button>
  );
};
export default RecordAudio;
