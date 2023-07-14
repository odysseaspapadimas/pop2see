/* eslint-disable @typescript-eslint/no-empty-function */
import { createContext, useState } from "react";

type BluetoothContextType = {
  device: BluetoothDevice | undefined;
  characteristic: BluetoothRemoteGATTCharacteristic | undefined;
  server: BluetoothRemoteGATTServer | undefined;
  service: BluetoothRemoteGATTService | undefined;
  connectToDevice: () => Promise<void>;
  sendMessage: (message: string) => Promise<void>;
  onDisconnected: (event: Event) => void;
};

export const BluetoothContext = createContext<BluetoothContextType>({
  device: undefined,
  server: undefined,
  service: undefined,
  characteristic: undefined,
  connectToDevice: async () => {},
  sendMessage: async () => {},
  onDisconnected: () => {},
});

export const BluetoothProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [device, setDevice] = useState<BluetoothDevice | undefined>(undefined);
  const [characteristic, setCharacteristic] = useState<
    BluetoothRemoteGATTCharacteristic | undefined
  >(undefined);
  const [server, setServer] = useState<BluetoothRemoteGATTServer | undefined>(
    undefined
  );
  const [service, setService] = useState<
    BluetoothRemoteGATTService | undefined
  >(undefined);

  const connectToDevice = async () => {
    const device = await navigator.bluetooth.requestDevice({
      optionalServices: ["6e400001-b5a3-f393-e0a9-e50e24dcca9e"],
      acceptAllDevices: true,
    });
    setDevice(device);
    const server = await device.gatt?.connect();
    setServer(server);
    const service = await server?.getPrimaryService(
      "6e400001-b5a3-f393-e0a9-e50e24dcca9e"
    );
    setService(service);
    const characteristic = await service?.getCharacteristic(
      "6e400002-b5a3-f393-e0a9-e50e24dcca9e"
    );
    setCharacteristic(characteristic);
    device.addEventListener("gattserverdisconnected", onDisconnected);
  };

  const onDisconnected = (event: Event) => {
    console.log(event, "event");
    setDevice(undefined);
  };

  const sendMessage = async (message: string) => {
    if (!device) {
      await connectToDevice();
    }

    const bits = 20;

    const encodedMessage = new TextEncoder().encode(message);

    for (let i = 0; i < encodedMessage.length; i += bits) {
      const chunk = encodedMessage.slice(i, i + bits);
      await characteristic?.writeValueWithoutResponse(chunk);
    }
    const EOM = new TextEncoder().encode("--EOM");
    await characteristic?.writeValueWithoutResponse(EOM);
  };

  return (
    <BluetoothContext.Provider
      value={{
        device,
        server,
        service,
        characteristic,
        connectToDevice,
        sendMessage,
        onDisconnected,
      }}
    >
      {children}
    </BluetoothContext.Provider>
  );
};
