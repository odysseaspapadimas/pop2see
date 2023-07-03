import { Modal } from "@mantine/core";
import { QrScanner } from "@yudiel/react-qr-scanner";
import { ChatRequestOptions, CreateMessage, Message, nanoid } from "ai";
import { useEffect, useState } from "react";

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

  useEffect(() => {
    if (!opened) return;
    setSentResult(false);
  }, [opened]);

  return (
    <Modal opened={opened} onClose={close}>
      <QrScanner
        onDecode={async (result) => {
          if (sentResult) return;
          setSentResult(true);
          close();
          const res = await append({
            role: "user",
            content: `Drug ID: ${result}`,
            id: nanoid(),
          });
        }}
        onError={console.error}
      />
    </Modal>
  );
};
export default QRScanner;
