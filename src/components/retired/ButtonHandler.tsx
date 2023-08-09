import { useState, useRef, useEffect, useMemo } from "react";
import { Webcam } from "src/utils/webcam";

type Props = {
  cameraRef: React.RefObject<HTMLVideoElement>;
};
const ButtonHandler = ({ cameraRef }: Props) => {
  const [streaming, setStreaming] = useState<"camera" | null>(null); // streaming state
  const webcam = useMemo(() => new Webcam(), []); // webcam handler

  useEffect(() => {
    webcam.open(cameraRef.current); // open webcam
  }, [cameraRef, webcam]);

  return (
    <div className="btn-container">
      {/* Webcam Handler */}
      <button
        onClick={() => {
          // if not streaming
          if (streaming === null && cameraRef.current) {
            // closing image streaming
            webcam.open(cameraRef.current); // open webcam
            cameraRef.current.style.display = "block"; // show camera
            setStreaming("camera"); // set streaming to camera
          }
          // closing video streaming
          else if (streaming === "camera" && cameraRef.current) {
            webcam.close(cameraRef.current);
            cameraRef.current.style.display = "none";
            setStreaming(null);
          } else
            alert(
              `Can't handle more than 1 stream\nCurrently streaming : ${streaming}`
            ); // if streaming video
        }}
      >
        {streaming === "camera" ? "Close" : "Open"} Webcam
      </button>
    </div>
  );
};

export default ButtonHandler;
