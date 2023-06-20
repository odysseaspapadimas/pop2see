import { useRef, useState } from "react";
import { QrScanner } from "@yudiel/react-qr-scanner";
import { api } from "src/utils/api";
import { ActionIcon } from "@mantine/core";
import { IconVolume } from "@tabler/icons-react";

const QRCodeReader = () => {
  const [data, setData] = useState("Scan something!");
  const [animate, setAnimate] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);

  const getAudio = api.tts.getAudio.useMutation({
    onSuccess: ({ audioUrl }) => {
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
    <div>
      <div className="mx-auto sm:w-3/4 md:w-2/6">
        <QrScanner
        onResult={(res) => console.log(res, 'res')}
          onDecode={animate ? undefined : handleDecode}
          onError={(error) => console.log(error?.message)}
        />
      </div>

      <div className="flex justify-center items-center flex-wrap mt-4">
        <p
          className={`${
            animate ? "" : ""
          } p-2 text-center text-3xl font-semibold whitespace-pre-line break-all`}
        >
          {data}
        </p>

        <div className="">
          <ActionIcon
            loading={getAudio.isLoading}
            onClick={() => getAudio.mutate({ content: data })}
          >
            <IconVolume />
          </ActionIcon>
          <audio ref={audioRef}></audio>
        </div>
      </div>
    </div>
  );
};
export default QRCodeReader;
