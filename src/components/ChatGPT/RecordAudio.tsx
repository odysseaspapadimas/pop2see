import { useMantineTheme } from "@mantine/core";
import { IconMicrophone } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { i18n } from "next-i18next";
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

    const locale = i18n?.language ?? "en";

    const formData = new FormData();

    formData.append("file", audioData, "audio.mp3");
    formData.append("model", "whisper-1");
    formData.append("language", locale);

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

  // Function to generate a beep sound
  function generateBeep(frequency: number) {
    const audioContext = new window.AudioContext();

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = "sine"; // Sine wave for a simple beep sound
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime); // Frequency of the beep

    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime); // Adjust the volume here (0.1 for lower volume)

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.1); // Beep duration (in seconds)
  }

  const [micAccess, setMicAccess] = useState("");

  const checkMicAccess = async () => {
    try {
      const permissionStatus = await navigator.permissions.query({
        // @ts-expect-error microphone is a valid permission name
        name: "microphone",
      });
      setMicAccess(permissionStatus.state);
    } catch (error) {
      console.error("Error checking microphone access:", error);
    }
  };

  useEffect(() => {
    checkMicAccess();
  }, []);

  useEffect(() => {
    console.log(micAccess, "micAccess");
  }, [micAccess]);

  const handleClick = () => {
    if (!recording && micAccess === "granted") {
      setRecording(true);
      generateBeep(1000);
      recorder
        .start()
        .then(() => {
          // something else
        })
        .catch((e: Error) => {
          console.error(e);
        });
    } else if (recording && micAccess === "granted") {
      setRecording(false);
      generateBeep(750);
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
    } else if (micAccess !== "granted") {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then(() => {
          setMicAccess("granted");
          setRecording(true);
          generateBeep(1000);
          recorder
            .start()
            .then(() => {
              // something else
            })
            .catch((e: Error) => {
              console.error(e);
            });
        })
        .catch(() => {
          console.log("No mic for you!");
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
