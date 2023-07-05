import Webcam from "react-webcam";
import {
  useRef,
  useState,
  useEffect,
} from "react";
import { runModelUtils } from "src/utils";
import { InferenceSession, Tensor } from "onnxruntime-web";
import { Button, LoadingOverlay } from "@mantine/core";

type Props = {
  preprocess: (ctx: CanvasRenderingContext2D) => Tensor;
  postprocess: (
    outputTensor: Tensor,
    inferenceTime: number,
    ctx: CanvasRenderingContext2D
  ) => void;
  resizeCanvasCtx: (
    ctx: CanvasRenderingContext2D,
    targetWidth: number,
    targetHeight: number,
    inPlace?: boolean
  ) => CanvasRenderingContext2D;
  isLoading: boolean;
  session: InferenceSession | undefined;
  changeModelResolution: () => void;
  modelName: string;
};

const WebcamComponent = ({
  preprocess,
  postprocess,
  isLoading,
  session,
  changeModelResolution,
  modelName,
}: Props) => {
  const [inferenceTime, setInferenceTime] = useState<number>(0);
  const [totalTime, setTotalTime] = useState<number>(0);
  const webcamRef = useRef<Webcam>(null);
  const videoCanvasRef = useRef<HTMLCanvasElement>(null);
  const liveDetection = useRef<boolean>(false);

  const [facingMode, setFacingMode] = useState<string>("environment");
  const originalSize = useRef<number[]>([0, 0]);

  const capture = () => {
    const canvas = videoCanvasRef.current;
    if (!canvas) {
      throw new Error("Canvas not found");
    }
    const context = canvas.getContext("2d", {
      willReadFrequently: true,
    })!;

    if (facingMode === "user") {
      context.setTransform(-1, 0, 0, 1, canvas.width, 0);
    }

    context.drawImage(
      webcamRef.current!.video!,
      0,
      0,
      canvas.width,
      canvas.height
    );

    if (facingMode === "user") {
      context.setTransform(1, 0, 0, 1, 0, 0);
    }
    return context;
  };

  const runModel = async (ctx: CanvasRenderingContext2D) => {
    const data = preprocess(ctx);
    if (!session) {
      throw new Error("Session not found");
    }
    const [outputTensor, inferenceTime] = await runModelUtils.runModel(
      session,
      data
    );

    postprocess(outputTensor, inferenceTime, ctx);
    setInferenceTime(inferenceTime);
  };

  const runLiveDetection = async () => {
    if (liveDetection.current) {
      liveDetection.current = false;
      return;
    }
    liveDetection.current = true;
    while (liveDetection.current) {
      const startTime = Date.now();
      const ctx = capture();
      if (!ctx) return;
      await runModel(ctx);
      setTotalTime(Date.now() - startTime);
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve())
      );
    }
  };

  const processImage = async () => {
    reset();
    const ctx = capture();
    if (!ctx) return;

    // create a copy of the canvas
    const boxCtx = document
      .createElement("canvas")
      .getContext("2d") as CanvasRenderingContext2D;
    boxCtx.canvas.width = ctx.canvas.width;
    boxCtx.canvas.height = ctx.canvas.height;
    boxCtx.drawImage(ctx.canvas, 0, 0);

    await runModel(boxCtx);
    ctx.drawImage(boxCtx.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
  };

  const reset = async () => {
    const context = videoCanvasRef.current!.getContext("2d")!;
    context.clearRect(0, 0, originalSize.current[0]!, originalSize.current[1]!);
    liveDetection.current = false;
  };

  const [SSR, setSSR] = useState(true);

  const setWebcamCanvasOverlaySize = () => {
    const element = webcamRef.current!.video!;
    if (!element) {
      throw new Error("!element")
    }
    const w = element.offsetWidth;
    const h = element.offsetHeight;
    const cv = videoCanvasRef.current;
    if (!cv) {
      throw new Error("!cv")
    }
    cv.width = w;
    cv.height = h;
  };

  // // close camera when browser tab is minimized
  // useEffect(() => {
  //   const handleVisibilityChange = () => {
  //     if (document.hidden) {
  //       liveDetection.current = false;
  //     }
  //     // set SSR to true to prevent webcam from loading when tab is not active
  //     setSSR(document.hidden);
  //   };
  //   setSSR(document.hidden);
  //   document.addEventListener("visibilitychange", handleVisibilityChange);
  // }, []);

  // if (SSR) {
  //   return <div>Loading...</div>;
  // }

  return (
    <div className="align-center flex w-full flex-col justify-evenly">
      {/* {isLoading && <p className="text-center my-4">Loading model...</p>} */}
      <div
        id="webcam-container"
        className="webcam-container flex items-center justify-center relative"
      >
        {/* <LoadingOverlay visible={isLoading} /> */}
        <Webcam
          mirrored={facingMode === "user"}
          audio={false}
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          imageSmoothing={true}
          videoConstraints={{
            facingMode: facingMode,
            // width: width,
            // height: height,
          }}
          onLoadedMetadata={() => {
            setWebcamCanvasOverlaySize();
            originalSize.current = [
              webcamRef.current!.video!.offsetWidth,
              webcamRef.current!.video!.offsetHeight,
            ] as number[];
          }}
          forceScreenshotSourceSize={true}
        />
        <canvas
          id="cv1"
          ref={videoCanvasRef}
          style={{
            position: "absolute",
            zIndex: 10,
            backgroundColor: "rgba(0,0,0,0)",
          }}
        ></canvas>
      </div>
      <div className="flex flex-col items-center justify-center">
        <div className="m-5 flex flex-row flex-wrap items-center justify-center gap-1">
          <div className="flex  items-stretch justify-center gap-1">
            {/* <Button
              onClick={async () => {
                const startTime = Date.now();
                await processImage();
                setTotalTime(Date.now() - startTime);
              }}
            >
              Capture Photo
            </Button> */}

            <Button
              color={liveDetection.current ? "red" : "blue"}
              onClick={async () => {
                if (liveDetection.current) {
                  liveDetection.current = false;
                } else {
                  runLiveDetection();
                }
              }}
            >
              Live Detection
            </Button>
          </div>
          <div className="flex items-stretch justify-center gap-1">
            {/* <Button
              onClick={() => {
                reset();
                setFacingMode(facingMode === "user" ? "environment" : "user");
              }}
            >
              Switch Camera
            </Button> */}
            {/* <Button
              onClick={() => {
                reset();
                changeModelResolution();
              }}
            >
              Change Model
            </Button>
            <Button
              onClick={reset}
            >
              Reset
            </Button> */}
          </div>
        </div>
        {/* <div>Using {modelName}</div>
        <div className="items-cente gap-4r flex w-full flex-row flex-wrap justify-center gap-3 px-5">
          <div>
            {"Model Inference Time: " + inferenceTime.toFixed() + "ms"}
            <br />
            {"Total Time: " + totalTime.toFixed() + "ms"}
            <br />
            {"Overhead Time: +" + (totalTime - inferenceTime).toFixed(2) + "ms"}
          </div>
          <div>
            <div>
              {"Model FPS: " + (1000 / inferenceTime).toFixed(2) + "fps"}
            </div>
            <div>{"Total FPS: " + (1000 / totalTime).toFixed(2) + "fps"}</div>
            <div>
              {"Overhead FPS: " +
                (1000 * (1 / totalTime - 1 / inferenceTime)).toFixed(2) +
                "fps"}
            </div>
          </div>
        </div> */}
      </div>
    </div>
  );
};

export default WebcamComponent;
