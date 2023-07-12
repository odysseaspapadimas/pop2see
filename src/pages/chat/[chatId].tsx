import ChatsLayout from "src/components/ChatGPT/ChatsLayout";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../../next-i18next.config.mjs";
import ChatMessages from "src/components/ChatGPT/ChatMessages";

const ChatPage = () => {
  return (
      <ChatsLayout>
        <ChatMessages />
      </ChatsLayout>
  );
};
export default ChatPage;

export const getServerSideProps = async ({ locale }: { locale: string }) => ({
  props: {
    ...(await serverSideTranslations(locale, ["common"], nextI18nConfig, [
      "en",
      "el",
    ])),
  },
});
