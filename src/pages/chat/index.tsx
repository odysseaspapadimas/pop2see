import { Card, Text } from "@mantine/core";
import ChatsLayout from "src/components/ChatGPT/ChatsLayout";
import Head from "next/head";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../../next-i18next.config.mjs";
import {
  ReactElement,
  createContext,
  useContext,
  useRef,
  useState,
} from "react";
import { NextPageWithAuthAndLayout } from "../_app";
import ExamplePrompt from "src/components/ChatGPT/ExamplePrompt";

export const ChatLayoutContext = createContext<{
  input: string;
  setInput: React.Dispatch<React.SetStateAction<string>>;
  formRef: React.RefObject<HTMLFormElement> | null;
}>({ input: "", setInput: () => {}, formRef: null });

const ChatGPT: NextPageWithAuthAndLayout = ({}) => {
  const { t } = useTranslation("common");

  const { setInput, formRef } = useContext(ChatLayoutContext);

  const handleSelect = (prompt: string) => {
    console.log("hi");
    setInput(prompt);
    setTimeout(() => {
      formRef?.current?.requestSubmit();
    }, 100);
  };

  return (
    <>
      <Head>
        <title>Chat</title>
      </Head>
      <Text size="lg" className="mt-10 sm:mt-20">
        {t("chat.heading")}
      </Text>

      <Text size="" className="mb-2 mt-4">
        {t("chat.examples.title")}
      </Text>
      <div className="flex flex-col space-y-4">
        <ExamplePrompt handleSelect={handleSelect} prompt={t("chat.examples.buttons.scan")} />
        <ExamplePrompt
          handleSelect={handleSelect}
          prompt={t("chat.examples.buttons.weather")}
        />
        <ExamplePrompt handleSelect={handleSelect} prompt={t("chat.examples.buttons.capabilities")} />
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
