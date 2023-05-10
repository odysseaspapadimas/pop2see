import { useEffect, useRef, useState } from "react";

const SocketTesting = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const imageRef = useRef<HTMLImageElement>(null);

  const [imageSrc, setImageSrc] = useState<string>("");

  useEffect(() => {
    const socket = new WebSocket("ws://localhost:8000");

    socket.addEventListener("open", (event) => {
      const video = document.createElement("video");
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      navigator.mediaDevices.getUserMedia({ video: true }).then((stream) => {
        video.srcObject = stream;
        // videoRef.current?.srcObject = stream;
        video.play();
        setInterval(() => {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx?.drawImage(video, 0, 0);
          const dataURL = canvas.toDataURL("image/jpeg");
          socket.send(dataURL);
        }, 1000 / 1); // Send 1 frame per second
      });
    });

    socket.addEventListener("message", async (event) => {
      console.log("Message from Python: ");

      setImageSrc(event.data);
    });

    return () => {
      socket.close();
    };
  }, []);
  return (
    <div>
      {/* <video className="h-24 w-24" ref={videoRef} autoPlay muted playsInline /> */}
      <img className="h-24 w-24" src={`data:image/png;base64,${imageSrc}`} />

      <canvas className="h-24 w-24" ref={canvasRef} />
    </div>
  );
};
export default SocketTesting;

function blobToBase64(blob) {
  return new Promise((resolve, _) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}
