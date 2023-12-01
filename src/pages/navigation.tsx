import { Button, Container, Group } from "@mantine/core";
import { useChat } from "ai/react";
import { useCallback, useRef, useState } from "react";
import Webcam from "react-webcam";

const NavigationPage = () => {
  const [facingMode, setFacingMode] = useState<"user" | "environment">(
    "environment"
  );

  const webcamRef = useRef<Webcam>(null);

  const { messages, append, isLoading, setMessages } = useChat({
    api: "/api/chat-navigation",
  });

  const capture = useCallback(async () => {
    const imgSrc = webcamRef.current?.getScreenshot();

    if (!imgSrc) return;

    append(
      {
        content: `Based on the context provided to you, where should I go if I want to go to helen's room?`,
        role: "user",
      },
      { data: { image: imgSrc.split(",")[1]! } }
    );
  }, [webcamRef, append]);

  console.log(messages, "messages")

  return (
    <Container className="grid place-items-center">
      <Webcam
        aria-label="camera"
        mirrored={facingMode === "user"}
        ref={webcamRef}
        audio={false}
        screenshotFormat="image/jpeg"
        videoConstraints={{
          facingMode,
        }}
      />

      <Group py={16}>
        <Button onClick={capture} loading={isLoading} loaderPosition="center">
          Capture
        </Button>
        <Button
          onClick={() =>
            setFacingMode((prev) =>
              prev === "environment" ? "user" : "environment"
            )
          }
        >
          Switch Camera{" "}
        </Button>
      </Group>

      {messages.at(-1)?.role === "assistant" && (
        <p aria-live={isLoading ? "off" : "assertive"}>
          {messages.at(-1)?.content}
        </p>
      )}
    </Container>
  );
};
export default NavigationPage;
