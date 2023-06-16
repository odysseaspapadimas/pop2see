import { ActionIcon, Center, Loader, ScrollArea } from "@mantine/core";
import { Prism } from "@mantine/prism";
import { IconVolume } from "@tabler/icons-react";
import { useSession } from "next-auth/react";
import Head from "next/head";
import Image from "next/image";
import { useRouter } from "next/router";
import { RoleType } from "prisma/generated/zod";
import { FormEvent, useEffect, useRef, useState } from "react";
import ChatInput from "src/components/ChatGPT/ChatInput";
import ChatsLayout from "src/components/ChatGPT/ChatsLayout";
import { api } from "src/utils/api";

const ChatPage = () => {
  const { data: session, update: updateSession } = useSession();

  const router = useRouter();
  const chatId = router.query.chatId as string;
  const [loadingResponse, setLoadingResponse] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const scrollToBottom = ({ behavior }: { behavior: ScrollBehavior }) =>
    viewportRef.current?.scrollTo({
      top: viewportRef.current?.scrollHeight,
      behavior,
    });

  const chat = api.chatgpt.getChat.useQuery({ chatId }, { enabled: !!chatId });

  const utils = api.useContext();

  const getAudio = api.tts.getAudio.useMutation({
    onSuccess: ({ audioUrl }) => {
      if (!audioRef.current) return;
      audioRef.current.src = audioUrl;
      audioRef.current.play();
    },
  });

  useEffect(() => {
    if (!viewportRef.current || !chatId) return;
    console.log("scroll");
    scrollToBottom({ behavior: "auto" });
  }, [viewportRef, chatId]);

  useEffect(() => {
    if (!chat.data) return;
    scrollToBottom({ behavior: "auto" });

    if (
      chat.data.messages.length === 1 &&
      chat.data.messages[0]?.role === "USER"
    ) {
      setLoadingResponse(true);
    } else if (chat.data.messages.length === 2) {
      utils.chatgpt.getChats.invalidate();
      setLoadingResponse(false);
    }
  }, [chat, utils.chatgpt.getChats]);

  const sendMessage = api.chatgpt.sendMessage.useMutation({
    onMutate: ({ message }) => {
      const optimisticMessage = {
        id: Math.random().toString(),
        content: message,
        role: "USER" as RoleType,
        createdAt: new Date(),
        updatedAt: new Date(),
        chatId,
      };

      const currentChat = utils.chatgpt.getChat.getData({ chatId });
      if (!currentChat) return;

      //add optimistic message to the chat messages
      const updatedMessages = {
        ...currentChat,
        messages: [...currentChat.messages, optimisticMessage],
      };

      utils.chatgpt.getChat.setData({ chatId }, () => updatedMessages);

      setLoadingResponse(true);
    },
    onSuccess: () => {
      setLoadingResponse(false);
      utils.chatgpt.getChat.invalidate();
      scrollToBottom({ behavior: "smooth" });
    },
  });

  const inputRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputRef.current || !inputRef.current.value) return;

    sendMessage.mutate({ message: inputRef.current.value, chatId });

    inputRef.current.value = "";
  };
  return (
    <>
      <Head>
        <title>{chat.data?.name ?? "Chat"}</title>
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
              {chat.data?.messages?.map((message) => (
                <div
                  key={message.id}
                  className={`${
                    message.role === "USER" ? "bg-blue-600" : "bg-gray-700"
                  } relative px-6 sm:px-12 py-6`}
                >
                  <div className="flex items-center space-x-4 ">
                    <Image
                      src={
                        message.role === "USER"
                          ? session?.user.image ?? "/avatar.png"
                          : "/twblogo.png"
                      }
                      alt="Role Image"
                      width={30}
                      height={30}
                      className="self-start rounded-md"
                    />
                    <div>
                      {message.role === "USER" ? (
                        <p>{message.content}</p>
                      ) : (
                        <>
                          <div className="absolute right-3 top-3">
                            <ActionIcon
                              loading={getAudio.isLoading}
                              onClick={() =>
                                getAudio.mutate({ content: message.content })
                              }
                            >
                              <IconVolume />
                            </ActionIcon>
                            <audio ref={audioRef}></audio>
                          </div>
                          {message.content.split("```").map((text, index) =>
                            index % 2 === 0 ? (
                              <p className="whitespace-pre-line" key={index}>
                                {text}
                              </p>
                            ) : (
                              <Prism
                                key={index}
                                // @ts-ignore
                                language={text.split("\n")[0]}
                                className=""
                              >
                                {text.split("\n").slice(1).join("\n")}
                              </Prism>
                            )
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {loadingResponse && (
                <Center my={8}>
                  <Loader variant="dots" size="lg" color="blue" />
                </Center>
              )}
            </ScrollArea>
          )}

          <div className="absolute bottom-0 left-0 right-0 mx-auto py-4">
            <form onSubmit={handleSubmit}>
              <ChatInput
                isLoading={sendMessage.isLoading || loadingResponse}
                inputRef={inputRef}
                handleSubmit={handleSubmit}
                session={session}
                updateSession={updateSession}
              />
            </form>
          </div>
        </div>
      </ChatsLayout>
    </>
  );
};
export default ChatPage;
