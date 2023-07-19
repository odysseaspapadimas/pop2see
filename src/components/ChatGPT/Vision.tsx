import { Modal } from "@mantine/core";
import { ChatRequestOptions, CreateMessage, Message } from "ai";
import { useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import getText from "src/utils/getText";

type Props = {
  opened: boolean;
  close: () => void;
  append: (
    message: Message | CreateMessage,
    chatRequestOptions?: ChatRequestOptions | undefined
  ) => Promise<string | null | undefined>;
};

const Vision = ({ opened, close, append }: Props) => {
  const runningRef = useRef(false);
  const webcamRef = useRef<Webcam>(null);
  const [running, setRunning] = useState(false);
  const [expDate, setExpDate] = useState("");

  const run = async () => {
    if (runningRef.current) {
      runningRef.current = false;
      setExpDate("");
      console.log("stop");
      setRunning(false);
      return;
    }

    //tts
    const synth = window.speechSynthesis;
    const utterThis = new SpeechSynthesisUtterance(
      "Please scan the side of the package to get the expiration date."
    );
    synth.speak(utterThis);
    setRunning(true);
    runningRef.current = true;
    while (runningRef.current) {
      let imageData = webcamRef.current?.getCanvas()?.toDataURL();
      console.log(!!imageData, "img data");
      if (!imageData) continue;
      imageData = imageData.slice(imageData.indexOf(",") + 1);

      const data = await getText(imageData!);
      console.log(data, "text resp");
      const regex = /\b(\d{2})[-./\s](\d{4})\b/;
      const match = data.responses
        ?.at(0)
        ?.fullTextAnnotation?.text?.match(regex);

      if (match) {
        const month = match[1];
        const year = match[2];

        setExpDate(`${month}/${year}`);
        runningRef.current = false;

        const synth = window.speechSynthesis;
        const utterThis = new SpeechSynthesisUtterance(
          `This drug expires on ${month}/${year}`
        );
        synth.speak(utterThis);
        console.log(`This drug expires on ${month}/${year}`);

        append({
          role: "user",
          content: `This drug expires on ${month}/${year}`,
        });
        close();
      } else {
        console.log("No match found.");
      }

      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve())
      );
    }
  };

  return (
    <Modal opened={opened} onClose={close} title="Vision" size="lg">
      <Webcam
        audio={false}
        ref={webcamRef}
        screenshotFormat="image/jpeg"
        imageSmoothing={true}
        videoConstraints={{
          facingMode: "environment",
        }}
        onLoadedMetadata={() => {
          run();
        }}
        forceScreenshotSourceSize={true}
      />
    </Modal>
  );
};
export default Vision;
