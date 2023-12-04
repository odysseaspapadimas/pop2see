import { Button, Group } from "@mantine/core";
import { useChat } from "ai/react";
import { i18n, useTranslation } from "next-i18next";
import { useRouter } from "next/router";
import { useCallback, useRef, useState } from "react";
import Webcam from "react-webcam";
import { api } from "src/utils/api";

const ImageAnalysis = () => {
  const { t } = useTranslation("common");

  const router = useRouter();

  const [facingMode, setFacingMode] = useState<"user" | "environment">(
    "environment"
  );

  const webcamRef = useRef<Webcam>(null);

  // const getVision = api.chatgpt.vision.useMutation();

  const { messages, append, isLoading, setMessages } = useChat({
    api: "/api/chat-with-vision",
  });

  const getPrompt = api.chatgpt.getPrompt.useQuery();

  const capture = useCallback(async () => {
    const imgSrc = webcamRef.current?.getScreenshot();

    if (!imgSrc) return;

    setMessages([]);

    append(
      {
        content: `${
          getPrompt.data?.content
        }. Respond in the language based on this locale: ${
          i18n?.language ?? "en"
        }.`,
        role: "user",
      },
      { data: { image: imgSrc.split(",")[1]! } }
    );
  }, [webcamRef, append, setMessages, getPrompt.data]);

  console.log(messages, "messages");

  return (
    <div>
      <div aria-live="assertive" className="sr-only">
        {isLoading && t("loading")}
      </div>
      <div className="grid place-items-center">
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
            {t("analysis.capture")}
          </Button>
          <Button
            onClick={() =>
              setFacingMode((prev) =>
                prev === "environment" ? "user" : "environment"
              )
            }
          >
            {t("analysis.switch_camera")}
          </Button>
        </Group>

        {messages.at(-1)?.role === "assistant" && (
          <p
            aria-live={isLoading ? "off" : "assertive"}
            style={{
              maxWidth: router.pathname.includes("chat")
                ? webcamRef.current?.video?.videoWidth
                : "100%",
            }}
            className="break-words whitespace-break-spaces"
          >
            {t("analysis.result")}: {messages.at(-1)?.content}
          </p>
        )}
      </div>
    </div>
  );
};
export default ImageAnalysis;
