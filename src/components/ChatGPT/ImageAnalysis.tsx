import { Button, Group, Modal } from "@mantine/core";
import { i18n, useTranslation } from "next-i18next";
import { useCallback, useRef, useState } from "react";
import Webcam from "react-webcam";
import { api } from "src/utils/api";

type Props = {
  opened: boolean;
  close: () => void;
};

const ImagePredict = ({ opened, close }: Props) => {
  const { t } = useTranslation("common");

  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [facingMode, setFacingMode] = useState<"user" | "environment">(
    "environment"
  );

  const webcamRef = useRef<Webcam>(null);

  const getVision = api.chatgpt.vision.useMutation();

  const capture = useCallback(async () => {
    setLoading(true);
    const imgSrc = webcamRef.current?.getScreenshot();

    if (!imgSrc) return;

    const res = await getVision.mutateAsync({
      image: imgSrc.split(",")[1]!,
      locale: i18n?.language ?? "en",
    });

    setResult(
      res.choices[0] ? res.choices[0].message.content : "Something went wrong"
    );

    setLoading(false);
  }, [webcamRef, getVision]);

  return (
    <Modal
      opened={opened}
      onClose={close}
      size="auto"
      closeButtonProps={{
        "aria-label": t("analysis.close"),
      }}
    >
      <div aria-live="assertive" className="sr-only">
        {loading && t("loading")}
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
          <Button onClick={capture} loading={loading} loaderPosition="center">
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

        {result && (
          <p
            aria-live="assertive"
            style={{ maxWidth: webcamRef.current?.video?.videoWidth }}
          >
            {t("analysis.result")}: {result}
          </p>
        )}
      </div>
    </Modal>
  );
};
export default ImagePredict;
