import { Center, Loader, ScrollArea } from "@mantine/core";
import { useRouter } from "next/router";
import { useContext, useEffect, useRef } from "react";
import { api } from "src/utils/api";
import { AiChatContext } from "./ChatsLayout";
import ChatMessage from "./ChatMessage";
import { useSession } from "next-auth/react";
import Head from "next/head";
import { useOs } from "@mantine/hooks";

const ChatMessages = () => {
  const { data: session } = useSession();
  const os = useOs();

  const router = useRouter();
  const chatId = router.query.chatId as string;

  const viewportRef = useRef<HTMLDivElement>(null);

  const chat = api.chatgpt.getChat.useQuery({ chatId }, { enabled: !!chatId });

  const { messages, isChatLoading, isLoadingResponse } =
    useContext(AiChatContext);

  const scrollToBottom = ({ behavior }: { behavior: ScrollBehavior }) =>
    viewportRef.current?.scrollTo({
      top: viewportRef.current?.scrollHeight,
      behavior,
    });

  useEffect(() => {
    console.log(messages, "messages");
  }, [messages]);

  useEffect(() => {
    if (!chat.isFetched) return;
    scrollToBottom({ behavior: "auto" });
  }, [isLoadingResponse, chat.isFetched, viewportRef, messages]);

  const fileQuery = api.kv.getAll.useQuery(
    { key: chatId },
    { enabled: !!chatId }
  );

  return (
    <>
      <Head>
        <title>{chat.data?.name ? `${chat.data.name} - Chat` : "Chat"}</title>
      </Head>
      {isChatLoading ? (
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
          {messages?.map(
            (message) =>
              message.role !== "function" &&
              !(!message.content && message.function_call) && (
                <ChatMessage
                  key={message.id}
                  message={message}
                  image={
                    chat.data?.messages.find((m) => m.id === message.id)?.image
                  }
                  imageSrc={
                    message.role === "user"
                      ? session?.user.image ?? "/avatar.png"
                      : "/logo.png"
                  }
                  isLoadingResponse={
                    isLoadingResponse &&
                    messages.at(-1)?.id === message.id &&
                    message.role === "assistant"
                  }
                  showBraille={
                    (session?.user.showBraille ?? false) &&
                    os !== "ios" &&
                    os !== "undetermined"
                  }
                  showTts={session?.user.showTts ?? false}
                  file={
                    fileQuery.data &&
                    fileQuery.data.find((file) => file.messageId === message.id)
                  }
                />
              )
          )}
        </ScrollArea>
      )}
    </>
  );
};
export default ChatMessages;
