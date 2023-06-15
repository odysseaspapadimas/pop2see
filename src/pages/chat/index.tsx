import { Text } from "@mantine/core";
import { FormEvent, useRef } from "react";
import { api } from "src/utils/api";
import ChatsLayout from "src/components/ChatGPT/ChatsLayout";
import { useRouter } from "next/router";
import ChatInput from "src/components/ChatGPT/ChatInput";
import { useSession } from "next-auth/react";

const ChatGPT = () => {
  const utils = api.useContext();
  const router = useRouter();
  const {data: session, update: updateSession} = useSession();

  const sendMessage = api.chatgpt.sendMessage.useMutation({
    onSuccess: ({ chatId }) => {
      utils.chatgpt.getChat.invalidate({ chatId });
    },
  });

  const createChat = api.chatgpt.createChat.useMutation({
    onSuccess: ({ id }) => {
      utils.chatgpt.getChat.invalidate();
      if (!inputRef.current || !inputRef.current.value) return;

      sendMessage.mutate({ message: inputRef.current.value, chatId: id });
      router.push(`/chat/${id}`);
    },
  });

  const inputRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputRef.current || !inputRef.current.value) return;

    createChat.mutate({ message: inputRef.current.value });
  };
  return (
    <ChatsLayout>
      <div className="relative h-screen-header-chat-title md:h-screen-header flex-1 flex flex-col items-center">
        <Text size="lg" className="mt-10 sm:mt-20">
          Select a chat or enter a new message
        </Text>

        <div className="absolute bottom-0 left-0 right-0 mx-auto py-4">
          <form onSubmit={handleSubmit}>
          <ChatInput
                isLoading={sendMessage.isLoading}
                inputRef={inputRef}
                handleSubmit={handleSubmit}
                session={session}
                updateSession={updateSession}
              />
          </form>
        </div>
      </div>
    </ChatsLayout>
  );
};
export default ChatGPT;
