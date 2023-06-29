import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { pollyTts } from "src/utils/polly";

const Vertex = () => {
  const router = useRouter();
  const [stream, setStream] = useState<MediaStream | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const getAudio = useMutation({
    mutationFn: pollyTts,
    onSuccess: (audioUrl) => {
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        console.log("play audio");
        audioRef.current.play();
      }
    },
  });

  const [loadingModel, setLoadingModel] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((stream) => {
        setStream(stream);
        video.srcObject = stream;
        video.play();

        const context = canvas.getContext("2d");
        if (!context) return;

        //let lastFrameTime = performance.now();

        setInterval(async () => {
          // const currentTime = performance.now();
          // const deltaTime = currentTime - lastFrameTime;
          // const fps = 1000 / deltaTime;
          // lastFrameTime = currentTime;

          const videoWidth = video.videoWidth;
          const videoHeight = video.videoHeight;
          canvas.width = videoWidth;
          canvas.height = videoHeight;
          context.drawImage(video, 0, 0, videoWidth, videoHeight);
          let imageUrl = canvas.toDataURL();
          imageUrl = imageUrl.slice(imageUrl.indexOf(",") + 1);

          const res = await fetch(`/api/predict`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              imageUrl,
            }),
          });

          const data = await res.json();
          console.log(data, "data");

          //   drawRect(predictions, context);
          //   checkRepeatedPredictions(predictions);
        }, 32);
      })
      .catch(() => {
        // alert("Camera is unavailable")
      });
  }, [videoRef, canvasRef]);

  useEffect(() => {
    router.events.on("routeChangeStart", () => {
      console.log("route change");
      if (stream) {
        stream.getTracks().forEach((track) => {
          track.stop();
        });
      }
    });
  }, [router, stream]);

  return (
    <div className="mx-auto w-screen sm:w-3/4 md:w-2/6">
      <video ref={videoRef} autoPlay muted playsInline className="hidden" />
      {loadingModel && (
        <p className="p-4 text-center">Please wait while we&apos;re loading</p>
      )}
      <canvas ref={canvasRef} className="max-w-full" />
      <audio ref={audioRef} />
    </div>
  );
};
export default Vertex;

const drawRect = (predictions: any, context: CanvasRenderingContext2D) => {
  // Loop through each prediction
  context.font = "22px Arial";
  context.strokeStyle = "#00FF00";
  context.lineWidth = 2;
  context.fillStyle = "#00FF00";

  for (let i = 0; i < predictions.length; i++) {
    const prediction = predictions[i];

    if (prediction) {
      const [x, y, width, height] = prediction.bbox;
      const text = `${prediction.class} (${Math.round(
        prediction.score * 100
      )}%)`;

      context.beginPath();
      context.rect(x, y, width, height);
      context.stroke();

      context.beginPath();
      context.fillText(text, x, y - 5);
      context.fill();
    }
  }
};
