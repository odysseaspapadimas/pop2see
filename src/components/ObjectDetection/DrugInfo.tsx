import Webcam from "react-webcam";
import DrugInfoDrawer from "./DrugInfoDrawer";
import { RefObject, useRef, useState } from "react";

type Props = {
  videoCanvasRef: RefObject<HTMLCanvasElement>;
  webcamRef: RefObject<Webcam>;
};
const DrugInfo = ({ videoCanvasRef, webcamRef }: Props) => {
  const [running, setRunning] = useState(false);
  const [expDate, setExpDate] = useState("");
  const runningRef = useRef(false);

  const getText = async (imageData: string) => {
    const res = await fetch(
      "https://vision.googleapis.com/v1/images:annotate",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": process.env.NEXT_PUBLIC_VISION_API_KEY!,
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({
          requests: [
            {
              image: {
                content: imageData,
              },
              features: [
                {
                  type: "TEXT_DETECTION",
                },
              ],
            },
          ],
        }),
      }
    );

    const data = await res.json();
    console.log(data, "data");
    return data;
  };

  const vision = async () => {
    if (runningRef.current) {
      runningRef.current = false;
      setExpDate("");
      console.log('stop')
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
      if (!imageData) return;
      imageData = imageData.slice(imageData.indexOf(",") + 1);

      const data = await getText(imageData!);

      const regex = /\b(\d{2})[-./\s](\d{4})\b/;
      const match = data.responses?.at(0)?.fullTextAnnotation?.text?.match(regex);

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
      } else {
        console.log("No match found.");
      }

      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve())
      );
    }
  };

  return (
    <DrugInfoDrawer
      canvasRef={videoCanvasRef}
      vision={vision}
      running={runningRef.current}
      expDate={expDate}
      setExpDate={setExpDate}
    />
  );
};
export default DrugInfo;
