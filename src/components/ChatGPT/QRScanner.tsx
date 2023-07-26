import { ActionIcon, Modal } from "@mantine/core";
import { QrScanner } from "@yudiel/react-qr-scanner";
import { ChatRequestOptions, CreateMessage, Message, nanoid } from "ai";
import { useEffect, useRef, useState } from "react";
import { api } from "src/utils/api";
import { isUrl } from "../QRCodeReader";
import { useTranslation } from "next-i18next";
import { IconVolume } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { pollyTts } from "src/utils/polly";

type Props = {
  opened: boolean;
  close: () => void;
  append: (
    message: Message | CreateMessage,
    chatRequestOptions?: ChatRequestOptions | undefined
  ) => Promise<string | null | undefined>;
};
const QRScanner = ({ opened, close, append }: Props) => {
  const [sentResult, setSentResult] = useState(false);
  const [result, setResult] = useState("");

  const audioRef = useRef<HTMLAudioElement>(null);

  const { t } = useTranslation("common");

  useEffect(() => {
    if (!opened) return;
    setSentResult(false);
    setResult("");
  }, [opened]);

  api.drug.getInfoQuery.useQuery(
    { id: result },
    {
      enabled: !!result,
      onSuccess: async (drug) => {
        if (!drug || sentResult) return;

        setSentResult(true);
        close();

        console.log("run append");
        await append({
          role: "user",
          content: `Drug ID: ${result}`,
          id: nanoid(),
        });
      },
    }
  );

  const getAudio = useMutation({
    mutationFn: pollyTts,
    onSuccess: (audioUrl) => {
      if (!audioRef.current) return;
      audioRef.current.src = audioUrl;
      audioRef.current.play();
    },
  });

  return (
    <Modal
      opened={opened}
      onClose={close}
      closeButtonProps={{ "aria-label": "Close scanner" }}
    >
      <div aria-label="camera view">
        <div aria-hidden="true">
          <QrScanner
            onDecode={async (result) => {
              if (sentResult) return;
              setResult(result);
            }}
            onError={console.error}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center">
        {isUrl(result) ? (
          <span
            aria-live="polite"
            className="whitespace-pre-line break-all p-2 text-center text-2xl font-semibold"
          >
            {t("qr.link")}:{" "}
            <a
              href={result}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              {new URL(result).hostname}
            </a>
          </span>
        ) : (
          <p
            aria-live="polite"
            className="whitespace-pre-line break-all p-2 text-center text-2xl font-semibold"
          >
            {t("qr.text")}: {result}
          </p>
        )}

        <div className="">
          <ActionIcon
            loading={getAudio.isLoading}
            onClick={() =>
              getAudio.mutate({
                text: isUrl(result) ? new URL(result).hostname : result,
              })
            }
            aria-label="text to speech"
          >
            <IconVolume />
          </ActionIcon>
          <audio ref={audioRef}></audio>
        </div>
      </div>
    </Modal>
  );
};
export default QRScanner;
