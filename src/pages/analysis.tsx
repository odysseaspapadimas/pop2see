import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../next-i18next.config.mjs";
import Head from "next/head";
import { Button, Container, Group } from "@mantine/core";
import { Fragment, useCallback, useRef, useState } from "react";
import Webcam from "react-webcam";
import { useTranslation } from "next-i18next";

type Result = {
  description: Array<Array<string | null>>;
  items: Array<{ description: string; bounding_boxes: Array<Array<number>> }>;
};

const AnalysisPage = () => {
  const { t } = useTranslation("common");

  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);

  const [facingMode, setFacingMode] = useState<"user" | "environment">(
    "environment"
  );

  const webcamRef = useRef<Webcam>(null);

  const capture = useCallback(async () => {
    setLoading(true);
    const imgSrc = webcamRef.current?.getScreenshot();

    if (!imgSrc) return;

    try {
      const response = await fetch(
        "https://kosmos-fastapi.onrender.com/predict",
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(imgSrc.split(",")[1]),
        }
      );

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
          <p aria-live="polite">
            {t("analysis.result")}:{" "}
            {result.description.map((line) => (
              <Fragment key={line[0]}>{line[0]}</Fragment>
            ))}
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
