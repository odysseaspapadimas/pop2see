import { Center, Loader, ScrollArea } from "@mantine/core";
import { useSession } from "next-auth/react";
import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect, useRef } from "react";
import ChatInput from "src/components/ChatGPT/ChatInput";
import ChatsLayout from "src/components/ChatGPT/ChatsLayout";
import { api } from "src/utils/api";
import { useChat } from "ai/react";
import { MessageRole } from "src/utils/openai";
import ChatMessage from "src/components/ChatGPT/ChatMessage";

const ChatPage = () => {
  const { data: session } = useSession();

  const router = useRouter();
  const chatId = router.query.chatId as string;

  const viewportRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const scrollToBottom = ({ behavior }: { behavior: ScrollBehavior }) =>
    viewportRef.current?.scrollTo({
      top: viewportRef.current?.scrollHeight,
      behavior,
    });

  const chat = api.chatgpt.getChat.useQuery({ chatId }, { enabled: !!chatId });
  const promptString = api.user.getPromptString.useQuery();

  const {
    messages,
    input,
    setInput,
    handleInputChange,
    handleSubmit: handleSubmitChat,
    reload,
    isLoading,
  } = useChat({
    id: chatId,
    initialMessages: chat.data?.messages.map((message) => ({
      content: message.content,
      role: MessageRole(message.role),
      id: message.id,
    })),
    body: {
      chatId,
      chatName: chat.data?.name,
      promptString: promptString.data,
    },
    onFinish: () => {
      utils.chatgpt.getChats.invalidate();
    },
  });

  const utils = api.useContext();

  //Scroll to bottom on chatLoad
  useEffect(() => {
    if (!viewportRef.current || !chatId) return;
    console.log("scroll");
    scrollToBottom({ behavior: "auto" });
  }, [viewportRef, chatId]);

  //Scroll to bottom on chat update
  useEffect(() => {
    if (!chat.data) return;
    scrollToBottom({ behavior: "auto" });

    if (
      chat.data.messages.length === 1 &&
      chat.data.messages[0]?.role === "USER"
    ) {
    } else if (chat.data.messages.length === 2) {
      utils.chatgpt.getChats.invalidate();
    }
  }, [chat, utils.chatgpt.getChats, messages]);

  //effect to send first message
  useEffect(() => {
    if (
      messages.length === 1 &&
      messages[0] &&
      messages[0].role === "user" &&
      !isLoading
    ) {
      reload();
    }
  }, [messages, isLoading, reload]);

  return (
    <>
      <Head>
        <title>{chat.data ? `${chat.data.name} - Chat` : "Chat"}</title>
      </Head>
      <ChatsLayout>
        <div className="relative flex h-screen-header-chat-title w-full flex-1 flex-col items-center md:h-screen-header">
          {chat.isLoading ? (
            <Center className="h-full">
              <Loader variant="dots" size="lg" color="blue" />
            </Center>
          ) : (
            <ScrollArea
              type="auto"
              viewportRef={viewportRef}
              style={{ marginBottom: 100 }}
              className="w-full"
            >
              {messages?.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  imageSrc={
                    message.role === "user"
                      ? session?.user.image ?? "/avatar.png"
                      : "/logo.png"
                  }
                  isLoadingResponse={isLoading && messages.at(-1)?.id === message.id && message.role === "assistant"}
                />
              ))}
            </ScrollArea>
          )}

          <div className="absolute bottom-0 left-0 right-0 mx-auto py-4">
            <form ref={formRef} onSubmit={handleSubmitChat}>
              <ChatInput
                isLoading={isLoading}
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
export default ChatPage;
