import ChatsLayout from "src/components/ChatGPT/ChatsLayout";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../../next-i18next.config.mjs";
import ChatMessages from "src/components/ChatGPT/ChatMessages";
import { BluetoothProvider } from "src/context/BluetoothContext";
import { ReactElement, useState } from "react";
import { ChatLayoutContext } from ".";

const ChatPage = () => {
  return (
    <BluetoothProvider>
      <ChatMessages />
    </BluetoothProvider>
  );
};
export default ChatPage;

ChatPage.getLayout = function GetLayout(page: ReactElement) {
  return <ChatsLayout>{page}</ChatsLayout>;
};

export const getServerSideProps = async ({ locale }: { locale: string }) => ({
  props: {
    ...(await serverSideTranslations(locale, ["common"], nextI18nConfig, [
      "en",
      "el",
    ])),
  },
});
