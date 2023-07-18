import { Card, Text } from "@mantine/core";
import ChatsLayout from "src/components/ChatGPT/ChatsLayout";
import Head from "next/head";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../../next-i18next.config.mjs";
import { ReactElement, createContext, useContext, useState } from "react";
import { NextPageWithAuthAndLayout } from "../_app";
import ExamplePrompt from "src/components/ChatGPT/ExamplePrompt";

export const ChatLayoutContext = createContext<{
  input: string;
  setInput: React.Dispatch<React.SetStateAction<string>>;
}>({ input: "", setInput: () => {} });

const ChatGPT: NextPageWithAuthAndLayout = ({}) => {
  const { t } = useTranslation("common");

  const { setInput } = useContext(ChatLayoutContext);

  return (
    <>
      <Head>
        <title>Chat</title>
      </Head>
      <Text size="lg" className="mt-10 sm:mt-20">
        {t("chat.heading")}
      </Text>

      <Text size="" className="mt-4 mb-2">
        {t("chat.examples")}
      </Text>
      <div className="flex flex-col space-y-4">
        <ExamplePrompt setInput={setInput} prompt="Scan a barcode" />
        <ExamplePrompt setInput={setInput} prompt="How's the weather?" />
        <ExamplePrompt setInput={setInput} prompt="What can you do?" />
      </div>
    </>
  );
};
export default ChatGPT;

ChatGPT.getLayout = function GetLayout(page: ReactElement) {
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
