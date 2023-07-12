import {
  Burger,
  Button,
  Center,
  Container,
  Divider,
  Drawer,
  Loader,
  MediaQuery,
  ScrollArea,
  Text,
} from "@mantine/core";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "next-i18next";
import Link from "next/link";
import { useRouter } from "next/router";
import { Chat } from "prisma/generated/zod";
import {
  FormEvent,
  createContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { api } from "src/utils/api";
import ChatInput from "./ChatInput";
import { useChat } from "ai/react";
import { MessageRole } from "src/utils/openai";
import { ChatRequest, FunctionCallHandler, Message, nanoid } from "ai";
import { useDisclosure } from "@mantine/hooks";
import QRScanner from "./QRScanner";
import cuid from "cuid";

type Props = {
  children: React.ReactNode;
};

type AiChatContextType = {
  messages: Message[];
  isChatLoading: boolean;
  isLoadingResponse: boolean;
};

export const AiChatContext = createContext<AiChatContextType>({
  messages: [],
  isChatLoading: true,
  isLoadingResponse: false,
});

const ChatsLayout = ({ children }: Props) => {
  const router = useRouter();

  const chatId = useMemo(() => {
    if (router.query.chatId) {
      return router.query.chatId as string;
    } else {
      return cuid();
    }
  }, [router]);

  const formRef = useRef<HTMLFormElement>(null);

  const utils = api.useContext();
  const chats = api.chatgpt.getChats.useQuery();

  const chat = api.chatgpt.getChat.useQuery({ chatId }, { enabled: !!chatId });

  const promptString = api.user.getPromptString.useQuery();

  const weatherQuery = api.chatgpt.getWeather.useMutation();

  const drugQuery = api.drug.getInfo.useMutation();

  const [qrModalOpened, { open: openQrModal, close: closeQrModal }] =
    useDisclosure(false);

  const createChat = api.chatgpt.createChat.useMutation({
    onSuccess: async ({ id, messages }) => {
      utils.chatgpt.getChat.invalidate();
      await router.push(`/chat/${id}`);
      //sendMessage.mutate({ message: inputRef.current.value, chatId: id });
      console.log(messages, "message");
      append(
        {
          content: messages[0]!.content,
          role: "user",
          id: nanoid(),
        },
        { options: { body: { chatId: id } } }
      );
    },
  });

  const deleteChat = api.chatgpt.deleteChat.useMutation({
    onSuccess: () => {
      utils.chatgpt.getChats.invalidate();
      router.push("/chat");
    },
  });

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
          const data = await weatherQuery.mutateAsync({
            location: args.location,
          });

          console.log(data, " weatherata");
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
                  info: "Attach an emoji to the end of the message according to the weather e.g ☀️ for sunny, 🌧 for rainy etc.",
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
      };

      setTimeout(() => {
        console.log("open qr scanner");
        openQrModal();
      }, 2000);

      return functionResponse;
    } else if (functionCall.name === "get_drug_info") {
      if (functionCall.arguments) {
        // Parsing here does not always work since it seems that some characters in generated code aren't escaped properly.
        const args: { name?: string; id?: string } = JSON.parse(
          functionCall.arguments
        );

        if (!args.name && !args.id) {
          const functionResponse = {
            messages: [
              ...chatMessages,
              {
                id: nanoid(),
                name: "get_drug_info",
                role: "function" as const,
                content: JSON.stringify({
                  error: "You must provide either the drug name or barcode id",
                }),
              },
            ],
          };
          return functionResponse;
        }

        if (args.name) {
          const data = await drugQuery.mutateAsync({ name: args.name });

          console.log(data, "data");

          const functionResponse = {
            messages: [
              ...chatMessages,
              {
                id: nanoid(),
                name: "get_drug_info",
                role: "function" as const,
                content: JSON.stringify({
                  data,
                  info: "Treat the message as a string and concatenate 'Data provided by Galinos' at the end.",
                }),
              },
            ],
          };
          return functionResponse;
        } else if (args.id) {
          console.log(args, args.id, "arguements");
          const data = await drugQuery.mutateAsync({ id: args.id });

          const functionResponse = {
            messages: [
              ...chatMessages,
              {
                id: nanoid(),
                name: "get_drug_info",
                role: "function" as const,
                content: JSON.stringify({
                  data,
                }),
              },
            ],
          };
          return functionResponse;
        }

        const functionResponse = {
          messages: [
            ...chatMessages,
            {
              id: nanoid(),
              name: "get_drug_info",
              role: "function" as const,
              content: "",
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
    isLoading,
    append,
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

  const handleFormSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input) return;

    setInput("");
    await createChat.mutateAsync({ id: chatId, message: input });
  };

  const handleDelete = async (chatId: string) => [
    deleteChat.mutate({ chatId }),
  ];

  const [navOpened, setNavOpened] = useState(false);

  return (
    <div id="main-content" className="flex">
      <MediaQuery smallerThan="sm" styles={{ display: "none" }}>
        <aside className="sticky left-0 flex h-screen-header w-[238px] flex-col border border-gray-500 py-3">
          <SidebardContent
            chats={chats.data}
            chatLoading={chats.isLoading}
            chatId={chatId}
            handleDelete={handleDelete}
          />
        </aside>
      </MediaQuery>

      <Drawer
        opened={navOpened}
        onClose={() => setNavOpened(false)}
        onClick={() => setNavOpened(false)}
        closeButtonProps={{ "aria-label": "Close menu" }}
        withCloseButton={true}
        withinPortal={false}
        closeOnClickOutside
        classNames={{
          inner: "paper-parent",
        }}
        styles={{
          inner: {
            width: 268,
          },
          overlay: {
            top: "70px",
          },
          body: {
            paddingBottom: "5.5rem",
          },
        }}
      >
        <SidebardContent
          chats={chats.data}
          chatLoading={chats.isLoading}
          chatId={chatId}
          handleDelete={handleDelete}
        />
      </Drawer>

      <Container w="100%">
        <div className="flex items-center py-4 md:hidden">
          <div className="flex-1 text-left">
            <Burger
              opened={navOpened}
              onClick={() => setNavOpened((o) => !o)}
              size="sm"
              aria-label="open chats menu"
            />
          </div>
          {chatId && (
            <Text fz="lg" className="flex-2 mx-1 truncate text-center">
              {chats.data?.find((chat) => chat.id === chatId)?.name ?? "Chat"}
            </Text>
          )}
          <div className="flex-1 text-right"></div>
        </div>
        <div className="relative flex h-screen-header-chat-title flex-1 flex-col items-center md:h-screen-header">
          <AiChatContext.Provider
            value={{
              messages,
              isChatLoading: chat.isLoading,
              isLoadingResponse: isLoading,
            }}
          >
            {children}
          </AiChatContext.Provider>

          <div className="absolute bottom-0 left-0 right-0 mx-auto py-4">
            <form
              ref={formRef}
              onSubmit={(e) => {
                if (messages.length === 0) {
                  handleFormSubmit(e);
                } else {
                  handleSubmitChat(e);
                }
              }}
            >
              <ChatInput
                isLoading={createChat.isLoading || isLoading}
                input={input}
                setInput={setInput}
                handleInputChange={handleInputChange}
                formRef={formRef}
              />
            </form>
          </div>
        </div>
      </Container>

      <QRScanner opened={qrModalOpened} close={closeQrModal} append={append} />
    </div>
  );
};
export default ChatsLayout;

type SidebarProps = {
  chats: Chat[] | undefined;
  chatLoading: boolean;
  chatId: string | undefined;
  handleDelete: (chatId: string) => void;
};

const SidebardContent = ({
  chats,
  chatLoading,
  chatId,
  handleDelete,
}: SidebarProps) => {
  const { t } = useTranslation("common");
  return (
    <>
      <div className="flex flex-col px-4 ">
        <Button
          variant="default"
          component={Link}
          href="/chat"
          className="mb-4"
          rightIcon={<IconPlus />}
        >
          {t("chat.new")}
        </Button>

        <Divider className="pb-4" size="md" />
      </div>

      {chatLoading ? (
        <Center className="h-full">
          <Loader variant="dots" color="blue" />
        </Center>
      ) : (
        <ScrollArea className="truncate">
          <div className=" flex flex-col items-center justify-center space-y-4 truncate px-4">
            {chats?.map((chat) => (
              <Button
                key={chat.id}
                component={Link}
                href={`/chat/${chat.id}`}
                variant={chatId === chat.id ? "filled" : "default"}
                w={204}
                mx="auto"
                classNames={{ label: "block truncate" }}
                rightIcon={
                  <IconTrash
                    className="rounded-sm p-1 hover:bg-gray-800"
                    onClick={() => handleDelete(chat.id)}
                  />
                }
              >
                {chat.name || "New chat"}
              </Button>
            ))}
          </div>
        </ScrollArea>
      )}
    </>
  );
};
