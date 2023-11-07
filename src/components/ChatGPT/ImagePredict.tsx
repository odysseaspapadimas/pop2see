import { Button, Center, Modal } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { ChatRequestOptions, CreateMessage, Message } from "ai";
import { Fragment, useCallback, useRef, useState } from "react";
import Webcam from "react-webcam";
import { getBase64 } from "src/lib/utils";

type Props = {
  opened: boolean;
  close: () => void;
  append: (
    message: Message | CreateMessage,
    chatRequestOptions?: ChatRequestOptions | undefined
  ) => Promise<string | null | undefined>;
};

type Result = {
  description: Array<Array<string | null>>;
  items: Array<{ description: string; bounding_boxes: Array<Array<number>> }>;
};

const ImagePredict = ({ opened, close }: Props) => {
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);

  const webcamRef = useRef<Webcam>(null);

  const capture = useCallback(async () => {
    setLoading(true);
    const imgSrc = webcamRef.current?.getScreenshot();

    if (!imgSrc) return;

    try {
      const response = await fetch("https://kosmos-fastapi.onrender.com/predict", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(imgSrc.split(",")[1]),
      });

      // Handle the response from your FastAPI route
      const data = (await response.json()) as Result;

      setResult(data);

      setLoading(false);
      // Handle the error
    } catch (error) {
      console.error("Error:", error);
    }
  }, [webcamRef]);

  return (
    <Modal opened={opened} onClose={close}>
      {/* <form onSubmit={handleSubmit}>
        <input type="file" onChange={handleFileChange} />
        <button type="submit">Upload</button>
      </form> */}

      <Webcam
        ref={webcamRef}
        audio={false}
        height={400}
        width={400}
        screenshotFormat="image/jpeg"
      />

      <Center py={16}>
        <Button onClick={capture} loading={loading} loaderPosition="center">
          Capture
        </Button>
      </Center>

      {result && (
        <p aria-live="polite">
          {result.description.map((line) => (
            <Fragment key={line[0]}>{line[0]}</Fragment>
          ))}
        </p>
      )}
    </Modal>
  );
};
export default ImagePredict;
