import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../next-i18next.config.mjs";
import Head from "next/head";
import { Button, Container, Group } from "@mantine/core";
import { Fragment, useCallback, useRef, useState } from "react";
import Webcam from "react-webcam";
import { useTranslation } from "next-i18next";
import { api } from "src/utils/api";
import { i18n } from "next-i18next";

const AnalysisPage = () => {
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
    <>
      <Head>
        <title>{t("navlinks.analysis")}</title>
      </Head>
      <div aria-live="assertive" className="sr-only">
        {loading && t("loading")}
      </div>
      <Container id="main-content" my={12} className="grid place-items-center">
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
          <p aria-live="assertive">
            {t("analysis.result")}: {result}
          </p>
        )}
      </Container>
    </>
  );
};
export default AnalysisPage;

export const getServerSideProps = async ({ locale }: { locale: string }) => ({
  props: {
    ...(await serverSideTranslations(locale, ["common"], nextI18nConfig, [
      "en",
      "el",
    ])),
  },
});
