// Import dependencies
import { useRef, useState, useEffect } from "react";
import "@tensorflow/tfjs";
import "@tensorflow/tfjs-backend-webgl";
import * as cocossd from "@tensorflow-models/coco-ssd";

const Tensorflow = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((stream) => {
        video.srcObject = stream;
        video.play();

        const context = canvas.getContext("2d");
        if (!context) return;
        const modelPromise = cocossd.load();

        modelPromise.then((model) => {
          setInterval(() => {
            const videoWidth = video.videoWidth;
            const videoHeight = video.videoHeight;
            canvas.width = videoWidth;
            canvas.height = videoHeight;
            context.drawImage(video, 0, 0, videoWidth, videoHeight);
            model.detect(canvas).then((predictions) => {
              console.log(predictions);
              // code to draw bounding boxes around detected objects
              drawRect(predictions, context);
            });
          }, 16);
        });
      });
  }, [videoRef, canvasRef]);

  return (
    <div className="flex flex-col items-center justify-center">
      <video ref={videoRef} autoPlay muted playsInline />
      <canvas ref={canvasRef} />
    </div>
  );
};

export default Tensorflow;

const drawRect = (
  predictions: cocossd.DetectedObject[],
  context: CanvasRenderingContext2D
) => {
  // Loop through each prediction
  context.font = "16px Arial";
  context.strokeStyle = "#00FF00";
  context.lineWidth = 2;
  context.fillStyle = "#00FF00";

  for (let i = 0; i < predictions.length; i++) {
    const prediction = predictions[i];

    if (prediction) {
      // if (prediction.score > 0.65 && prediction.class === "person") {
      //   //text to speech
      //   console.log('speak')
      //   const utterance = new SpeechSynthesisUtterance(
      //     "Hello, I am a robot. Please wear a mask."
      //   );
      //   speechSynthesis.speak(utterance);
      // }

      if (prediction.score > 0.65 && prediction.class === "bottle") {
        //text to speech
        console.log("speak");
        const utterance = new SpeechSynthesisUtterance("Bottle found");
        speechSynthesis.speak(utterance);
      }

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
