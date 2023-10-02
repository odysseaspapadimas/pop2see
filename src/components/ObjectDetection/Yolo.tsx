import ndarray from "ndarray";
import { InferenceSession, Tensor } from "onnxruntime-web";
import ops from "ndarray-ops";
import ObjectDetectionCamera from "./ObjectDetectionCamera";
import { round } from "lodash";
import { yoloClasses } from "./constants/yoloClasses";
import { useRef, useState } from "react";
import { useEffect } from "react";
import { runModelUtils } from "../../utils";
import { useMutation } from "@tanstack/react-query";
import { pollyTts } from "src/utils/polly";
import Webcam from "react-webcam";

const RES_TO_MODEL: [number[], string][] = [
  [[256, 256], "yolov7-tiny_256x256.onnx"],
  [[320, 320], "yolov7-tiny_320x320.onnx"],
  [[416, 416], "yolo-mic.onnx"],
  [[640, 640], "yolov8.onnx"],
];

type Prediction = {
  class: string;
  score: number;
  box: number[];
};

const Yolo = () => {
  const [modelResolution, setModelResolution] = useState<number[]>(
    RES_TO_MODEL[0]![0]
  );
  const [canvasSize, setCanvasSize] = useState([0, 0]);
  const [modelName, setModelName] = useState(RES_TO_MODEL[0]![1]);
  const [session, setSession] = useState<InferenceSession | undefined>(
    undefined
  );
  const [isLoading, setIsLoading] = useState(true);

  const [predictions, setPredictions] = useState<Prediction[]>([]);

  const webcamRef = useRef<Webcam>(null);

  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    let errorCount = 0;
    const getSession = async () => {
      try {
        const session = await runModelUtils.createModelCpu(
          `./_next/static/chunks/pages/${modelName}`
        );
        setSession(session);
        setIsLoading(false);
      } catch (error) {
        console.log("Error occured, retrying in 2 seconds", error);
        setTimeout(() => {
          errorCount++;
          getSession();

          if (errorCount >= 8) {
            console.log("refresh");
            window.location.reload();
          }
        }, 2000);
      }
    };
    getSession();
  }, [modelName, isLoading]);

  const changeModelResolution = () => {
    const index = RES_TO_MODEL.findIndex((item) => item[0] === modelResolution);
    if (index === RES_TO_MODEL.length - 1) {
      setModelResolution(RES_TO_MODEL[0]![0]);
      setModelName(RES_TO_MODEL[0]![1]);
    } else {
      setModelResolution(RES_TO_MODEL[index + 1]![0]);
      setModelName(RES_TO_MODEL[index + 1]![1]);
    }
  };

  const resizeCanvasCtx = (
    ctx: CanvasRenderingContext2D,
    targetWidth: number,
    targetHeight: number,
    inPlace = false
  ) => {
    let canvas: HTMLCanvasElement;

    if (inPlace) {
      // Get the canvas element that the context is associated with
      canvas = ctx.canvas;

      // Set the canvas dimensions to the target width and height
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      // Scale the context to the new dimensions
      ctx.scale(
        targetWidth / canvas.clientWidth,
        targetHeight / canvas.clientHeight
      );
    } else {
      // Create a new canvas element with the target dimensions
      canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      // Draw the source canvas into the target canvas
      canvas
        .getContext("2d")!
        .drawImage(ctx.canvas, 0, 0, targetWidth, targetHeight);

      // Get a new rendering context for the new canvas
      ctx = canvas.getContext("2d")!;
    }

    return ctx;
  };

  const preprocess = (ctx: CanvasRenderingContext2D) => {
    const resizedCtx = resizeCanvasCtx(
      ctx,
      modelResolution[0]!,
      modelResolution[1]!
    );

    const imageData = resizedCtx.getImageData(
      0,
      0,
      modelResolution[0]!,
      modelResolution[1]!
    );
    const { data, width, height } = imageData;
    // data processing
    const dataTensor = ndarray(new Float32Array(data), [width, height, 4]);
    const dataProcessedTensor = ndarray(new Float32Array(width * height * 3), [
      1,
      3,
      width,
      height,
    ]);

    ops.assign(
      dataProcessedTensor.pick(0, 0, null, null),
      dataTensor.pick(null, null, 0)
    );
    ops.assign(
      dataProcessedTensor.pick(0, 1, null, null),
      dataTensor.pick(null, null, 1)
    );
    ops.assign(
      dataProcessedTensor.pick(0, 2, null, null),
      dataTensor.pick(null, null, 2)
    );

    ops.divseq(dataProcessedTensor, 255);

    const tensor = new Tensor("float32", new Float32Array(width * height * 3), [
      1,
      3,
      width,
      height,
    ]);

    (tensor.data as Float32Array).set(dataProcessedTensor.data);
    return tensor;
  };

  const conf2color = (conf: number) => {
    const r = Math.round(255 * (1 - conf));
    const g = Math.round(255 * conf);
    return `rgb(${r},${g},0)`;
  };

  const postprocess = async (
    tensor: Tensor,
    inferenceTime: number,
    ctx: CanvasRenderingContext2D
  ) => {
    const dx = ctx.canvas.width / modelResolution[0]!;
    const dy = ctx.canvas.height / modelResolution[1]!;

    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    for (let i = 0; i < tensor.dims[0]!; i++) {
      let [batch_id, x0, y0, x1, y1, cls_id, score] = tensor.data.slice(
        i * 7,
        i * 7 + 7
      );

      // scale to canvas size
      [x0, x1] = [x0, x1].map((x: any) => x * dx);
      [y0, y1] = [y0, y1].map((x: any) => x * dy);

      [batch_id, x0, y0, x1, y1, cls_id] = [
        batch_id,
        x0,
        y0,
        x1,
        y1,
        cls_id,
      ].map((x: any) => round(x));

      [score] = [score].map((x: any) => round(x * 100, 1));

      const label =
        yoloClasses[cls_id!]!.toString()[0]!.toUpperCase() +
        yoloClasses[cls_id!]!.toString().substring(1) +
        " " +
        score!.toString() +
        "%";

      const prediction = {
        class: yoloClasses[cls_id!]!.toString(),
        score: score,
        box: [x0, y0, x1, y1],
      } as Prediction;

      setPredictions((prev) => [...prev, prediction]);

      if (prediction.class === "cup") {
        //calculate distance from center
        const [x0, y0, x1, y1] = prediction.box;
        if (!x0 || !y0 || !x1 || !y1) return;

        //get dimensions from webcamRef
        const webcamRefCurrent = webcamRef.current;
        if (!webcamRefCurrent) return;
        const canvas_width = webcamRefCurrent.video?.videoWidth;
        const canvas_height = webcamRefCurrent.video?.videoHeight;

        if (!canvas_width || !canvas_height) return;
        setCanvasSize([canvas_width, canvas_height]);

        const center_x = (x0 + x1) / 2;
        const center_y = (y0 + y1) / 2;

        // Calculate the center of the canvas
        const canvas_center_x = canvas_width / 2;
        const canvas_center_y = canvas_height / 2;

        // Calculate the distance between the canvas center and bounding box center
        const distance = Math.sqrt(
          Math.pow(center_x - canvas_center_x, 2) +
            Math.pow(center_y - canvas_center_y, 2)
        );
        const ctx = videoCanvasRef.current?.getContext("2d");
        if (!ctx) return;
        // ctx.beginPath();
        // ctx.moveTo(canvas_center_x, canvas_center_y);
        // ctx.lineTo(center_x, center_y);
        // ctx.strokeStyle = "red"; // Set the line color (you can change it to any color you like)
        // ctx.lineWidth = 2; // Set the line width
        // ctx.stroke();

        console.log(
          distance,
          "distance",
          center_x,
          center_y,
          canvas_center_x,
          canvas_center_y,
          "centers"
        );
        // playBeep(distance);
        // setDistance(distance);
      }

      const color = conf2color(score! / 100);

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(x0!, y0!, x1! - x0!, y1! - y0!);
      ctx.font = "20px Arial";
      ctx.fillStyle = color;
      ctx.fillText(label, x0!, y0! - 5);

      // fillrect with transparent color
      ctx.fillStyle = color.replace(")", ", 0.2)").replace("rgb", "rgba");
      ctx.fillRect(x0!, y0!, x1! - x0!, y1! - y0!);
    }
  };

  const getAudio = useMutation({
    mutationFn: pollyTts,
    onSuccess: (audioUrl) => {
      if (audioRef.current && audioRef.current.paused) {
        audioRef.current.src = audioUrl;
        audioRef.current.play();
      }
    },
  });

  const predictionCounts = useRef<{ [key: string]: number }>({});

  useEffect(() => {
    console.log(predictions, "predictions");
    for (let i = 0; i < predictions.length; i++) {
      const prediction = predictions[i]!;
      // if the score is above 70
      if (prediction.score > 70) {
        // if this is the first detection of this class
        if (!predictionCounts.current[prediction.class]) {
          predictionCounts.current[prediction.class] = 1;
        } else {
          // else if we already detected this class before
          predictionCounts.current[prediction.class]++;
        }

        // if we detected this class 3 times
        if (predictionCounts.current[prediction.class] === 12) {
          getAudio.mutate({ text: prediction.class });

          // const utterance = new SpeechSynthesisUtterance(prediction.class);
          // speechSynthesis.speak(utterance);

          predictionCounts.current[prediction.class] = 0;
          setPredictions([]);
        }
      }
    }

    // if you want to clear the predictions array after each useEffect cycle
  }, [predictions]);

  const [distance, setDistance] = useState(0);
  const videoCanvasRef = useRef<HTMLCanvasElement>(null);

  function playBeep(distance: number) {
    // Create an AudioContext
    const audioContext = new window.AudioContext();

    // Create an oscillator node
    const oscillator = audioContext.createOscillator();

    // Connect the oscillator to the audio context's output (your speakers)
    oscillator.connect(audioContext.destination);

    // Set the oscillator type to 'square', which produces a simple beep sound
    oscillator.type = "square";

    // Calculate the beep frequency based on the distance
    const maxFrequency = 2000; // Adjust this to set the maximum frequency (closer distance)
    const minFrequency = 500; // Adjust this to set the minimum frequency (farther distance)
    const beepFrequency = Math.min(maxFrequency, maxFrequency - distance * 5);

    // Set the frequency of the oscillator (the pitch of the beep)
    oscillator.frequency.setValueAtTime(
      beepFrequency,
      audioContext.currentTime
    );

    // Start the oscillator
    oscillator.start();

    // Stop the oscillator after a fixed duration (e.g., 100 milliseconds)
    const beepDuration = 100; // in milliseconds
    oscillator.stop(audioContext.currentTime + beepDuration / 1000);
  }

  return (
    <>
      <audio ref={audioRef} />
      <ObjectDetectionCamera
        videoCanvasRef={videoCanvasRef}
        webcamRef={webcamRef}
        preprocess={preprocess}
        postprocess={postprocess}
        resizeCanvasCtx={resizeCanvasCtx}
        isLoading={isLoading}
        session={session}
        changeModelResolution={changeModelResolution}
        modelName={modelName}
      />
    </>
  );
};

export default Yolo;
