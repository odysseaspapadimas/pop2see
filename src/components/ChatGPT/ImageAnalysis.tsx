import { Button, Group } from "@mantine/core";
import { useChat } from "ai/react";
import { i18n, useTranslation } from "next-i18next";
import { useRouter } from "next/router";
import { useCallback, useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { api } from "src/utils/api";

type ImageAnalysisProps = { chatId?: string };

const ImageAnalysis = ({ chatId }: ImageAnalysisProps) => {
  const { t } = useTranslation("common");

  const router = useRouter();

  const [facingMode, setFacingMode] = useState<"user" | "environment">(
    "environment"
  );

  const webcamRef = useRef<Webcam>(null);

  // const getVision = api.chatgpt.vision.useMutation();
  const utils = api.useContext();

  const { messages, append, isLoading, setMessages } = useChat({
    api: "/api/chat-with-vision",
    id: chatId,
    body: {
      chatId,
    },
    onFinish: () => {
      utils.chatgpt.getChat.invalidate({ chatId });
    },
  });

  useEffect(() => {
    console.log(messages, "messages image modal", chatId, "chatid");
  }, [messages, chatId]);

  const capture = useCallback(async () => {
    const imgSrc = webcamRef.current?.getScreenshot();

    if (!imgSrc) return;

    setMessages([]);

    append(
      {
        content: `Whats in this image? Be descriptive. Example: The image shows a man in front of a neutral-colored wall. He has short hair, wears glasses, and is donning a pair of over-ear headphones. Respond in the language based on this locale: ${
          i18n?.language ?? "en"
        }.`,
        role: "user",
      },
      { data: { image: imgSrc.split(",")[1]! } }
    );
  }, [webcamRef, append, setMessages]);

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
          >
            {t("analysis.result")}: {messages.at(-1)?.content}
          </p>
        )}
      </div>
    </div>
  );
};
export default ImageAnalysis;
