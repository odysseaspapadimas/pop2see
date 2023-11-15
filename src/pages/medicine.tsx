import { Accordion, Button, Container, Drawer } from "@mantine/core";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../next-i18next.config.mjs";
import Head from "next/head";
import { QrScanner } from "@yudiel/react-qr-scanner";
import { useDisclosure } from "@mantine/hooks";
import { MutableRefObject, useEffect, useRef, useState } from "react";
import { api } from "src/utils/api";
import getText from "src/utils/getText";
import Webcam from "react-webcam";
import { useTranslation } from "next-i18next";
import { BarcodeDetector } from "barcode-detector";

const MedicinePage = () => {
  const [opened, { open, close }] = useDisclosure(false);
  const [result, setResult] = useState("");
  const [lastResult, setLastResult] = useState("");
  const [lastExpDate, setLastExpDate] = useState("");
  const [, setError] = useState("");

  const [, setRunning] = useState(false);

  const [expDate, setExpDate] = useState("");
  const runningRef = useRef(false);

  const { t } = useTranslation("common");

  const vision = async () => {
    console.log(runningRef.current, "running2");
    if (runningRef.current) {
      runningRef.current = false;
      setExpDate("");
      console.log("stop");
      setRunning(false);
      return;
    }

    //tts
    const synth = window.speechSynthesis;
    const utterThis = new SpeechSynthesisUtterance(
      "Please scan the side of the package to get the expiration date."
    );
    synth.speak(utterThis);
    setRunning(true);
    runningRef.current = true;
    while (runningRef.current) {
      let imageData = webcamRef.current?.getCanvas()?.toDataURL();
      if (!imageData) return;
      imageData = imageData.slice(imageData.indexOf(",") + 1);

      const data = await getText(imageData!);

      const regex = /\b(\d{2})[-./\s](\d{4})\b/;
      const match = data.responses
        ?.at(0)
        ?.fullTextAnnotation?.text?.match(regex);

      if (match) {
        const month = match[1];
        const year = match[2];

        setExpDate(`${month}/${year}`);
        setLastExpDate(`${month}/${year}`);
        runningRef.current = false;

        const synth = window.speechSynthesis;
        const utterThis = new SpeechSynthesisUtterance(
          `This drug expires on ${month}/${year}`
        );
        synth.speak(utterThis);
        console.log(`This drug expires on ${month}/${year}`);
      } else {
        console.log("No match found.");
      }

      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve())
      );
    }
  };

  const webcamRef = useRef<Webcam>(null);

  const drugQuery = api.drug.getInfoQuery.useQuery(
    { id: result },
    {
      enabled: !!result,
      onSuccess: (data) => {
        if (data) {
          if (opened) return;
          //tts
          const synth = window.speechSynthesis;
          const utterThis = new SpeechSynthesisUtterance(
            "Drug information found"
          );
          synth.speak(utterThis);
          open();
          setLastResult(result);
          if (!runningRef.current) {
            vision();
          }
        }
      },
    }
  );

  const intervalRef = useRef(null) as MutableRefObject<NodeJS.Timeout | null>;

  const detect = async () => {
    const barcode = new BarcodeDetector();

    const interval = setInterval(async () => {
      const image = webcamRef.current?.getCanvas();
      console.log("intnerval");
      if (image) {
        const res = await barcode.detect(image);

        if (res.length > 0) {
          console.log(res, "res");
          const value = res.filter((r) => r.format === "ean_13")[0]?.rawValue;
          console.log(value);
          if (opened || drugQuery.isFetching || !value) return;
          setResult(value);
          // clearInterval(interval);
        }
      }
    }, 400);

    intervalRef.current = interval;
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return (
    <>
      <Head>
        <title>Medicine</title>
      </Head>
      <Container>
        <div id="main-content" className="grid place-items-center">
          <Webcam
            audio={false}
            ref={webcamRef}
            aria-label={t("medicine.camera")}
            screenshotFormat="image/jpeg"
            imageSmoothing={true}
            videoConstraints={{
              facingMode: "environment",
            }}
            onLoadedMetadata={() => {
              detect();
            }}
            forceScreenshotSourceSize={true}
          />
          {lastResult && !opened && (
            <Button
              className="mt-4 block"
              onClick={() => {
                open();
                setResult(lastResult);
                setExpDate(lastExpDate);
                drugQuery.refetch();
              }}
            >
              {t("medicine.reopen")}
            </Button>
          )}
          <div className="hidden">
            {/* <QrScanner
              constraints={{ facingMode: "environment" }}
              onDecode={async (result) => {
                console.log(result);
                if (opened || drugQuery.isFetching) return;
                setResult(result);
              }}
              onError={(e) => setError(e.message + " " + e.name)}
            /> */}
          </div>
        </div>

        <Drawer.Root
          opened={opened}
          position="bottom"
          size="75%"
          onClose={() => {
            setResult("");
            close();
            setExpDate("");
            if (runningRef.current) {
              vision(); //stop vision
            }
          }}
        >
          <Drawer.Overlay />
          <Drawer.Content>
            <Drawer.Header className="flex items-center justify-center">
              <Drawer.Title className="flex-1 text-center">
                {t("medicine.drawer.title")}
              </Drawer.Title>
              <Drawer.CloseButton aria-label={t("medicine.drawer.button")} />
            </Drawer.Header>
            <Drawer.Body>
              <Container>
                {drugQuery.data && (
                  <Accordion>
                    <Accordion.Item value={t("medicine.drawer.name")}>
                      <Accordion.Control>
                        {t("medicine.drawer.name")}
                      </Accordion.Control>
                      <Accordion.Panel>{drugQuery.data?.name}</Accordion.Panel>
                    </Accordion.Item>

                    <Accordion.Item value={t("medicine.drawer.exp")}>
                      <Accordion.Control>
                        {t("medicine.drawer.exp")}
                      </Accordion.Control>
                      <Accordion.Panel aria-live="assertive">
                        {expDate || t("medicine.drawer.exp_placeholder")}
                      </Accordion.Panel>
                    </Accordion.Item>

                    <Accordion.Item value={t("medicine.drawer.concentration")}>
                      <Accordion.Control>
                        {t("medicine.drawer.concentration")}
                      </Accordion.Control>
                      <Accordion.Panel>
                        {drugQuery.data?.concentration ??
                          t("medicine.drawer.null")}
                      </Accordion.Panel>
                    </Accordion.Item>

                    <Accordion.Item value={t("medicine.drawer.indications")}>
                      <Accordion.Control>
                        {t("medicine.drawer.indications")}
                      </Accordion.Control>
                      <Accordion.Panel>
                        {drugQuery.data?.indications ??
                          t("medicine.drawer.null")}
                      </Accordion.Panel>
                    </Accordion.Item>

                    <Accordion.Item value={t("medicine.drawer.doses")}>
                      <Accordion.Control>
                        {t("medicine.drawer.doses")}
                      </Accordion.Control>
                      <Accordion.Panel>
                        {drugQuery.data?.doses ?? t("medicine.drawer.null")}
                      </Accordion.Panel>
                    </Accordion.Item>

                    <Accordion.Item value={t("medicine.drawer.dosage")}>
                      <Accordion.Control>
                        {t("medicine.drawer.dosage")}
                      </Accordion.Control>
                      <Accordion.Panel>
                        {drugQuery.data?.dosage ?? t("medicine.drawer.null")}
                      </Accordion.Panel>
                    </Accordion.Item>

                    <Accordion.Item value={t("medicine.drawer.route")}>
                      <Accordion.Control>
                        {t("medicine.drawer.route")}
                      </Accordion.Control>
                      <Accordion.Panel>
                        {drugQuery.data?.route ?? t("medicine.drawer.null")}
                      </Accordion.Panel>
                    </Accordion.Item>

                    <Accordion.Item value={t("medicine.drawer.category")}>
                      <Accordion.Control>
                        {t("medicine.drawer.category")}
                      </Accordion.Control>
                      <Accordion.Panel>
                        {drugQuery.data?.category ?? t("medicine.drawer.null")}
                      </Accordion.Panel>
                    </Accordion.Item>
                  </Accordion>
                )}
              </Container>
            </Drawer.Body>
          </Drawer.Content>
        </Drawer.Root>
      </Container>
    </>
  );
};
export default MedicinePage;

export const getServerSideProps = async ({ locale }: { locale: string }) => ({
  props: {
    ...(await serverSideTranslations(locale, ["common"], nextI18nConfig, [
      "en",
      "el",
    ])),
  },
});
