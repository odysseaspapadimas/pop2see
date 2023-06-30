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
import { ChatRequest, FunctionCallHandler, nanoid } from "ai";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../../next-i18next.config.mjs";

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

  const weatherQuery = api.chatgpt.getWeather.useMutation();

  const functionCallHandler: FunctionCallHandler = async (
    chatMessages,
    functionCall
  ) => {
    if (functionCall.name === "get_current_weather") {
      if (functionCall.arguments) {
        const args: { location: string; format: "celsius" | "fahrenheit" } =
          JSON.parse(functionCall.arguments);
        // You now have access to the parsed arguments here (assuming the JSON was valid)
        // If JSON is invalid, return an appropriate message to the model so that it may retry?
        if (!args.location) {
          const functionResponse: ChatRequest = {
            messages: [
              ...chatMessages,
              {
                id: nanoid(),
                name: "get_current_weather",
                role: "function" as const,
                content: JSON.stringify({
                  error: "No location provided",
                }),
              },
            ],
          };
          return functionResponse;
        } else {
          const data = await weatherQuery.mutateAsync({ location: args.location });

          console.log(data,' weatherata')
          const temp = data.main.temp;
          const weather = data.weather[0].main;

          const functionResponse: ChatRequest = {
            messages: [
              ...chatMessages,
              {
                id: nanoid(),
                name: "get_current_weather",
                role: "function" as const,
                content: JSON.stringify({
                  temp,
                  weather,
                  info: "Add an emoji matching the weather"
                }),
              },
            ],
          };
          return functionResponse;
        }
      }
      
    } else if (functionCall.name === "get_current_time") {
      const time = new Date().toLocaleTimeString();
      const functionResponse: ChatRequest = {
        messages: [
          ...chatMessages,
          {
            id: nanoid(),
            name: "get_current_time",
            role: "function" as const,
            content: JSON.stringify({ time }),
          },
        ],
        // You can also (optionally) return a list of functions here that the model can call next
        // functions
      };

      return functionResponse;
    } else if (functionCall.name === "scan_barcode") {
      console.log("scan barcode");
      const functionResponse: ChatRequest = {
        messages: [
          ...chatMessages,
          {
            id: nanoid(),
            name: "scan_barcode",
            role: "function",
            content: "",
          },
        ],
        functions: [
          {
            name: "redirect_to_qr_scanner",
            description: "Redirect to QR scanner",
            parameters: {
              type: "object",
              properties: {},
              required: [],
            },
          },
        ],
        function_call: functionCallHandler,
        // You can also (optionally) return a list of functions here that the model can call next
        // functions
      };
      return functionResponse;
    } else if (functionCall.name === "redirect_to_qr_scanner") {
      router.push("/qr");
    } else if (functionCall.name === "eval_code_in_browser") {
      if (functionCall.arguments) {
        // Parsing here does not always work since it seems that some characters in generated code aren't escaped properly.
        const parsedFunctionCallArguments: { code: string } = JSON.parse(
          functionCall.arguments
        );
        const functionResponse = {
          messages: [
            ...chatMessages,
            {
              id: nanoid(),
              name: "eval_code_in_browser",
              role: "function" as const,
              content: JSON.stringify(eval(parsedFunctionCallArguments.code)),
            },
          ],
        };
        return functionResponse;
      }
    }
  };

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
    experimental_onFunctionCall: functionCallHandler,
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
              {messages?.map(
                (message) =>
                  message.role !== "function" &&
                  !message.function_call && (
                    <ChatMessage
                      key={message.id}
                      message={message}
                      imageSrc={
                        message.role === "user"
                          ? session?.user.image ?? "/avatar.png"
                          : "/logo.png"
                      }
                      isLoadingResponse={
                        isLoading &&
                        messages.at(-1)?.id === message.id &&
                        message.role === "assistant"
                      }
                    />
                  )
              )}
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

export const getServerSideProps = async ({ locale }: { locale: string }) => ({
  props: {
    ...(await serverSideTranslations(locale, ["common"], nextI18nConfig, [
      "en",
      "el",
    ])),
  },
});
