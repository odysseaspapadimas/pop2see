import { useEffect, useRef, useState } from "react";

const Camera = () => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;

    void navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((currentStream) => {
        setStream(currentStream);
        if (videoRef.current) {
          videoRef.current.srcObject = currentStream;
        }
      });
  }, [videoRef]);
  
  return (
    <div>
      <video className="h-24 w-24" ref={videoRef} autoPlay muted playsInline />
    </div>
  );
};
export default Camera;
