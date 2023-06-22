// Import dependencies
import { useRef, useState, useEffect } from "react";
import "@tensorflow/tfjs";
import "@tensorflow/tfjs-backend-webgl";
import * as cocossd from "@tensorflow-models/coco-ssd";
import { useMutation } from "@tanstack/react-query";
import { pollyTts } from "src/utils/polly";
import { useRouter } from "next/router";

const Tensorflow = () => {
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

  const [predictions, setPredictions] = useState<cocossd.DetectedObject[]>([]);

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
        const modelPromise = cocossd.load();
        function checkRepeatedPredictions(
          currentPredictions: cocossd.DetectedObject[]
        ) {
          setPredictions((prev) => [...prev, ...currentPredictions]);
        }

        modelPromise.then((model) => {
          setLoadingModel(false);
          //let lastFrameTime = performance.now();

          setInterval(() => {
            // const currentTime = performance.now();
            // const deltaTime = currentTime - lastFrameTime;
            // const fps = 1000 / deltaTime;
            // lastFrameTime = currentTime;

            const videoWidth = video.videoWidth;
            const videoHeight = video.videoHeight;
            canvas.width = videoWidth;
            canvas.height = videoHeight;
            context.drawImage(video, 0, 0, videoWidth, videoHeight);
            model
              .detect(canvas)
              .then((predictions) => {
                // code to draw bounding boxes around detected objects
                drawRect(predictions, context);
                checkRepeatedPredictions(predictions);

                // Display FPS on the canvas
                // context.fillStyle = "white";
                // context.font = "20px Arial";
                // context.fillText(`FPS: ${fps.toFixed(2)}`, 10, 30); // Change the x, y position according to where you want to show FPS on canvas
              })
              .catch((err) => {
                console.log(err);
              });
          }, 32);
        });
      })
      .catch(() => {
        // alert("Camera is unavailable")
      });
  }, [videoRef, canvasRef]);

  useEffect(() => {
    // loop through predictions and check if there are any repeated predictions more than 5 times
    // if there are, then print the specific repeated prediction and delete the predictions array

    const checkRepeatedPredictions = (
      predictions: cocossd.DetectedObject[]
    ) => {
      const counts: { [key: string]: number } = {};

      for (const prediction of predictions) {
        if (prediction.score > 0.7) {
          counts[prediction.class] = (counts[prediction.class] || 0) + 1;
        }
      }

      for (const key in counts) {
        //@ts-ignore
        if (counts[key] > 10) {
          return key;
        }
      }

      return null;
    };

    if (predictions.length > 10) {
      const repeatedPrediction = checkRepeatedPredictions(predictions);

      if (repeatedPrediction) {
        console.log(repeatedPrediction, "prediction");
        // const utterance = new SpeechSynthesisUtterance(
        //   repeatedPrediction + " found"
        // );
        // speechSynthesis.speak(utterance);
        if (audioRef.current?.paused) {
          getAudio.mutate({ text: repeatedPrediction + " found" });
        }
        setPredictions([]); // You may need to change this to a prop function passed down from parent component if predictions state is managed in parent component
      }
    }
  }, [predictions, getAudio]);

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

export default Tensorflow;

const drawRect = (
  predictions: cocossd.DetectedObject[],
  context: CanvasRenderingContext2D
) => {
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
