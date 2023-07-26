import { useRef, useState } from "react";
import { QrScanner } from "@yudiel/react-qr-scanner";
import { ActionIcon } from "@mantine/core";
import { IconVolume } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { pollyTts } from "src/utils/polly";
import Head from "next/head";
import { useTranslation } from "next-i18next";

export function isUrl(string: string) {
  let url;

  try {
    url = new URL(string);
  } catch (_) {
    return false;
  }

  return url.protocol === "http:" || url.protocol === "https:";
}

const QRCodeReader = () => {
  const [animate, setAnimate] = useState(false);

  const { t } = useTranslation("common");

  const [data, setData] = useState(t("qr.placeholder"));

  const audioRef = useRef<HTMLAudioElement>(null);

  const getAudio = useMutation({
    mutationFn: pollyTts,
    onSuccess: (audioUrl) => {
      if (!audioRef.current) return;
      audioRef.current.src = audioUrl;
      audioRef.current.play();
    },
  });

  const handleDecode = (result: string) => {
    setData(result);
    setAnimate(true);
    setTimeout(() => {
      setAnimate(false);
    }, 1000);
  };

  return (
    <>
      <Head>
        <title>QR Scanner</title>
      </Head>
      <div id="main-content">
        <div aria-hidden="true" className="mx-auto sm:w-3/4 md:w-2/6">
          <QrScanner
            onDecode={animate ? undefined : handleDecode}
            onError={(error) => console.log(error?.message)}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center">
          {isUrl(data) ? (
            <span
              className="whitespace-pre-line break-all p-2 text-center text-2xl font-semibold"
              aria-live="polite"
            >
              {t("qr.link")}:{" "}
              <a
                href={data}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {new URL(data).hostname}
              </a>
            </span>
          ) : (
            <p
              className="whitespace-pre-line break-all p-2 text-center text-2xl font-semibold"
              aria-live="polite"
            >
              {t("qr.text")}: {data}
            </p>
          )}

          <div className="">
            <ActionIcon
              loading={getAudio.isLoading}
              onClick={() =>
                getAudio.mutate({
                  text: isUrl(data) ? new URL(data).hostname : data,
                })
              }
              aria-label="text to speech"
            >
              <IconVolume />
            </ActionIcon>
            <audio ref={audioRef}></audio>
          </div>
        </div>
      </div>
    </>
  );
};
export default QRCodeReader;
