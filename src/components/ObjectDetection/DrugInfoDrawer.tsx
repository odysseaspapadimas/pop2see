import { Container, Drawer } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { QrScanner } from "@yudiel/react-qr-scanner";
import { RefObject, useState } from "react";
import { api } from "src/utils/api";

type Props = {
  canvasRef: RefObject<HTMLCanvasElement>;
  vision: () => Promise<void>;
  running: boolean;
  expDate: string;
  setExpDate: React.Dispatch<React.SetStateAction<string>>;
};

const DrugInfoDrawer = ({
  canvasRef,
  vision,
  running,
  expDate,
  setExpDate,
}: Props) => {
  const [opened, { open, close }] = useDisclosure(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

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
          if (!running) {
            vision();
          }
        }
      },
    }
  );

  return (
    <>
      <div className="hidden">
        <QrScanner
          constraints={{ facingMode: "environment" }}
          containerStyle={{
            width: canvasRef.current?.width,
            height: canvasRef.current?.height,
          }}
          onDecode={async (result) => {
            console.log(result);
            if (opened || drugQuery.isFetching) return;
            setResult(result);
          }}
          onError={(e) => setError(e.message + " " + e.name)}
        />
      </div>
      <p>{error}</p>
      <Drawer
        opened={opened}
        position="bottom"
        size="75%"
        title="Drug Information"
        classNames={{
          header: "flex justify-center items-center",
          title: "flex-1 text-center",
        }}
        onClose={() => {
          setResult("");
          close();
          console.log(running, "running");
          setExpDate("");
          if (running) {
            vision(); //stop vision
          }
        }}
      >
        <Container>
          {drugQuery.data && (
            <>
              <p>
                <span className="underline">Name</span>: {drugQuery.data?.name}
              </p>
              <p>
                <span className="underline">Concentration</span>:{" "}
                {drugQuery.data?.concentration}
              </p>
              <p>
                <span className="underline">Category</span>:{" "}
                {drugQuery.data?.category}
              </p>
              <p>
                <span className="underline">Doses</span>:{" "}
                {drugQuery.data?.doses}
              </p>
              <p>
                <span className="underline">Indications</span>:{" "}
                {drugQuery.data?.indications}
              </p>
              <p>
                <span className="underline">Dosage</span>:{" "}
                {drugQuery.data?.dosage}
              </p>
              <p>
                <span className="underline">Route</span>:{" "}
                {drugQuery.data?.route}
              </p>
              <p>
                <span className="underline">Expiration Date</span>:{" "}
                {expDate || "Scan the side of the package"}
              </p>
            </>
          )}
        </Container>
      </Drawer>
    </>
  );
};
export default DrugInfoDrawer;
