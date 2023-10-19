import { Button, Container, Drawer } from "@mantine/core";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../next-i18next.config.mjs";
import Head from "next/head";
import { QrScanner } from "@yudiel/react-qr-scanner";
import { useDisclosure } from "@mantine/hooks";
import { useRef, useState } from "react";
import { api } from "src/utils/api";
import getText from "src/utils/getText";
import Webcam from "react-webcam";

const MedicinePage = () => {
  const [opened, { open, close }] = useDisclosure(false);
  const [result, setResult] = useState("");
  const [lastResult, setLastResult] = useState("");
  const [, setError] = useState("");

  const [, setRunning] = useState(false);

  const [expDate, setExpDate] = useState("");
  const runningRef = useRef(false);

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
            screenshotFormat="image/jpeg"
            imageSmoothing={true}
            videoConstraints={{
              facingMode: "environment",
              // width: width,
              // height: height,
            }}
            // onLoadedMetadata={() => {
            //   setWebcamCanvasOverlaySize();
            //   originalSize.current = [
            //     webcamRef.current!.video!.offsetWidth,
            //     webcamRef.current!.video!.offsetHeight,
            //   ] as number[];
            // }}
            forceScreenshotSourceSize={true}
          />
          {lastResult && !opened && (
            <Button
              className="mt-4 block"
              onClick={() => {
                open();
                setResult(lastResult);
                drugQuery.refetch();
              }}
            >
              Reopen Info
            </Button>
          )}
          <div className="hidden">
            <QrScanner
              constraints={{ facingMode: "environment" }}
              onDecode={async (result) => {
                console.log(result);
                if (opened || drugQuery.isFetching) return;
                setResult(result);
              }}
              onError={(e) => setError(e.message + " " + e.name)}
            />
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
                Drug Information
              </Drawer.Title>
              <Drawer.CloseButton />
            </Drawer.Header>
            <Drawer.Body>
              <Container>
                {drugQuery.data && (
                  <>
                    <p>
                      <span className="font-bold underline">Name</span>:{" "}
                      {drugQuery.data?.name}
                    </p>
                    <p>
                      <span className="font-bold underline">Concentration</span>
                      : {drugQuery.data?.concentration}
                    </p>
                    <p>
                      <span className="font-bold underline">Category</span>:{" "}
                      {drugQuery.data?.category}
                    </p>
                    <p>
                      <span className="font-bold underline">Doses</span>:{" "}
                      {drugQuery.data?.doses}
                    </p>
                    <p>
                      <span className="font-bold underline">Indications</span>:{" "}
                      {drugQuery.data?.indications}
                    </p>
                    <p>
                      <span className="font-bold underline">Dosage</span>:{" "}
                      {drugQuery.data?.dosage}
                    </p>
                    <p>
                      <span className="font-bold underline">Route</span>:{" "}
                      {drugQuery.data?.route}
                    </p>
                    <p>
                      <span className="font-bold underline">
                        Expiration Date
                      </span>
                      : {expDate || "Scan the side of the package"}
                    </p>
                  </>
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
