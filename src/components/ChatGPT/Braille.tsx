import { ActionIcon } from "@mantine/core";
import { IconBraille } from "@tabler/icons-react";
import { useContext } from "react";
import { BluetoothContext } from "src/context/BluetoothContext";

const Braille = ({ message }: { message: string }) => {
  const { sendMessage } = useContext(BluetoothContext);

  const handleBraille = async () => {
    await sendMessage(message);
  };

  return (
    <ActionIcon onClick={handleBraille} aria-label="Send to braille display">
      <IconBraille />
    </ActionIcon>
  );
};
export default Braille;
