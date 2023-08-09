import React, { useState, useEffect, useRef } from "react";
import * as tf from "@tensorflow/tfjs";
import "@tensorflow/tfjs-backend-webgpu"; // set backend to webgl
import ButtonHandler from "./ButtonHandler";
import { detectFrame, detectVideo } from "src/utils/detect";
import { Container, Loader } from "@mantine/core";

type Model = {
  net: tf.GraphModel | null;
  inputShape: number[];
  outputShape?: number[][];
};

const Tensorflow = () => {
  const [loading, setLoading] = useState({ loading: true, progress: 0 }); // loading state
  const [model, setModel] = useState<Model>({
    net: null,
    inputShape: [1, 0, 0, 3],
  }); // init model & input shape

  // references
  const imageRef = useRef<HTMLImageElement>(null);
  const cameraRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // model configs
  const modelName = "yolov8n-seg";

  useEffect(() => {
    tf.ready().then(async () => {
      const yolov8 = await tf.loadGraphModel(
        `./_next/static/chunks/pages/model.json`,
        {
          onProgress: (fractions) => {
            setLoading({ loading: true, progress: fractions }); // set loading fractions
          },
        }
      ); // load model

      // warming up model
      if (!yolov8.inputs[0]?.shape)
        throw new Error("Model input shape is undefined");
      const dummyInput = tf.randomUniform(
        yolov8.inputs[0].shape,
        0,
        1,
        "float32"
      ); // random input
      const warmupResults = yolov8.execute(dummyInput) as tf.Tensor[];

      setLoading({ loading: false, progress: 1 });
      setModel({
        net: yolov8,
        inputShape: yolov8.inputs[0].shape,
        outputShape: warmupResults.map((e) => e.shape),
      }); // set model & input shape

      tf.dispose([warmupResults, dummyInput]); // cleanup memory
    });
  }, []);

  return (
    <Container className="">
      {loading.loading && (
        <>
          <Loader />
          <p>Loading model... {(loading.progress * 100).toFixed(2)}%</p>
        </>
      )}
      <div className="header">
        <h1>📷 YOLOv8 Live Segmentation App</h1>
        <p>
          YOLOv8 live detection application on browser powered by{" "}
          <code>tensorflow.js</code>
        </p>
        <p>
          Serving : <code className="code">{modelName}</code>
        </p>
      </div>

      <div className="relative max-w-2xl">
        <video
          className="w-full"
          autoPlay
          muted
          ref={cameraRef}
          onPlay={() =>
            detectVideo(cameraRef.current, model, canvasRef.current)
          }
        />
        <canvas
          className="absolute inset-0 h-full w-full"
          width={model.inputShape[2]}
          height={model.inputShape[1]}
          ref={canvasRef}
        />
      </div>

      <ButtonHandler cameraRef={cameraRef} />
    </Container>
  );
};
export default Tensorflow;
