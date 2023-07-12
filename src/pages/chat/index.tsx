import { Text } from "@mantine/core";
import ChatsLayout from "src/components/ChatGPT/ChatsLayout";
import Head from "next/head";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../../next-i18next.config.mjs";

const ChatGPT = () => {
  const { t } = useTranslation("common");

  return (
    <>
      <Head>
        <title>Chat</title>
      </Head>
      <ChatsLayout>
        <Text size="lg" className="mt-10 sm:mt-20">
          {t("chat.heading")}
        </Text>
      </ChatsLayout>
    </>
  );
};
export default ChatGPT;

export const getServerSideProps = async ({ locale }: { locale: string }) => ({
  props: {
    ...(await serverSideTranslations(locale, ["common"], nextI18nConfig, [
      "en",
      "el",
    ])),
  },
});
