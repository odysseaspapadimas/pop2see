import { Text } from "@mantine/core";
import { FormEvent, useRef } from "react";
import { api } from "src/utils/api";
import ChatsLayout from "src/components/ChatGPT/ChatsLayout";
import { useRouter } from "next/router";
import ChatInput from "src/components/ChatGPT/ChatInput";
import { useChat } from "ai/react";
import Head from "next/head";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../../next-i18next.config.mjs";

const ChatGPT = () => {
  const utils = api.useContext();
  const router = useRouter();

  const {t} = useTranslation("common");

  const promptString = api.user.getPromptString.useQuery();

  const { input, setInput, handleInputChange } = useChat({
    body: {
      promptString: promptString.data,
    },
  });

  const formRef = useRef<HTMLFormElement>(null);

  const createChat = api.chatgpt.createChat.useMutation({
    onSuccess: async ({ id }) => {
      utils.chatgpt.getChat.invalidate();
      //sendMessage.mutate({ message: inputRef.current.value, chatId: id });
      router.push(`/chat/${id}`);
    },
  });

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input) return;

    createChat.mutate({ message: input });
    setInput("");
  };
  return (
    <>
      <Head>
        <title>Chat</title>
      </Head>
      <ChatsLayout>
        <div className="relative flex h-screen-header-chat-title flex-1 flex-col items-center md:h-screen-header">
          <Text size="lg" className="mt-10 sm:mt-20">
            {t("chat.heading")}
          </Text>

          <div className="absolute bottom-0 left-0 right-0 mx-auto py-4">
            <form ref={formRef} onSubmit={handleFormSubmit}>
              <ChatInput
                isLoading={createChat.isLoading}
                input={input}
                setInput={setInput}
                handleInputChange={handleInputChange}
                formRef={formRef}
              />
            </form>
          </div>
        </div>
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
