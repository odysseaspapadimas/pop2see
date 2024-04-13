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
import { i18n, useTranslation } from "next-i18next";
import Link from "next/link";
import { useRouter } from "next/router";
import { Chat } from "prisma/generated/zod";
import {
  FormEvent,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api } from "src/utils/api";
import ChatInput from "./ChatInput";
import { useChat } from "ai/react";
import { ChatRequest, FunctionCallHandler, Message, nanoid } from "ai";
import { useDisclosure } from "@mantine/hooks";
import QRScanner from "./QRScanner";
import cuid from "cuid";
import { ChatLayoutContext } from "src/pages/chat";
import Vision from "./Vision";
import { getBase64 } from "src/lib/utils";
import { MessageRole } from "src/utils/prismaRoles";
import ImageAnalysisModal from "./ImageAnalysisModal";

const TIMEOUT_DURATION = 3000;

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
  const { input, setInput, formRef } = useContext(ChatLayoutContext);

  const chatId = useMemo(() => {
    if (router.query.chatId) {
      return router.query.chatId as string;
    } else {
      return cuid();
    }
  }, [router]);

  const utils = api.useContext();
  const chats = api.chatgpt.getChats.useQuery();

  const chat = api.chatgpt.getChat.useQuery({ chatId }, { enabled: !!chatId });

  const promptString = api.user.getPromptString.useQuery();

  const [qrModalOpened, { open: openQrModal, close: closeQrModal }] =
    useDisclosure(false);

  const [visionOpened, { open: openVision, close: closeVision }] =
    useDisclosure(false);

  const [analysisOpened, { open: openAnalysis, close: closeAnalysis }] =
    useDisclosure(false);

  const [file, setFile] = useState<File | null>(null);

  const createChat = api.chatgpt.createChat.useMutation({
    onMutate: async ({ id, message, messageId }) => {
      router.push(`/chat/${id}`);

      if (file) {
        const base64File = await getBase64(file);
        await kvSet.mutateAsync({
          key: id,
          value: base64File,
          name: file.name,
          messageId: messageId,
        });
      }

      append(
        {
          id: messageId,
          content: message,
          role: "user",
        },
        {
          options: { body: { chatId: id } },
        }
      );
    },
    onSuccess: async ({}) => {
      utils.chatgpt.getChats.invalidate();
    },
  });

  // const createChatWithImage = api.chatgpt.createChat.useMutation({
  //   onMutate: async ({ id }) => {
  //     router.push(`/chat/${id}`);
  //   },
  //   onSuccess: async ({ id }, { image }) => {
  //     utils.chatgpt.getChats.invalidate();
  //     utils.chatgpt.getChat.invalidate({ chatId: id }).then(() => {
  //       append(
  //         {
  //           content: `Whats in this image? Be descriptive. Example: The image shows a man in front of a neutral-colored wall. He has short hair, wears glasses, and is donning a pair of over-ear headphones. Respond in the language based on this locale: ${
  //             i18n?.language ?? "en"
  //           }.`,
  //           role: "user",
  //           //@ts-ignore
  //           image: image,
  //         },
  //         { data: { image: image! } }
  //       );
  //     });
  //   },
  // });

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
    console.log(functionCall, "function call");
    if (functionCall.name === "get_current_time") {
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
      };

      return functionResponse;
    } else if (functionCall.name === "scan_barcode") {
      const functionResponse: ChatRequest = {
        messages: [
          ...chatMessages,
          {
            id: nanoid(),
            name: "scan_barcode",
            role: "function" as const,
            content: "",
          },
        ],
      };

      const timer = setTimeout(() => {
        console.log("open qr scanner");
        openQrModal();
        clearTimeout(timer);
      }, TIMEOUT_DURATION);

      return functionResponse;
    } else if (functionCall.name === "get_drug_expiration_date") {
      const functionResponse: ChatRequest = {
        messages: [
          ...chatMessages,
          {
            id: nanoid(),
            name: "get_drug_expiration_date",
            role: "function" as const,
            content: "",
          },
        ],
      };

      const timer = setTimeout(() => {
        console.log("open vision");
        openVision();
        clearTimeout(timer);
      }, TIMEOUT_DURATION);

      return functionResponse;
    } else if (functionCall.name === "call_number") {
      if (functionCall.arguments) {
        const args: { number: string } = JSON.parse(functionCall.arguments);
        const functionResponse: ChatRequest = {
          messages: [
            ...chatMessages,
            {
              id: nanoid(),
              name: "call_number",
              role: "function" as const,
              content: `Calling ${args.number}`,
            },
          ],
        };

        const synth = window.speechSynthesis;
        const utterance = new SpeechSynthesisUtterance("Redirecting to phone");
        synth.speak(utterance);

        //open phone app
        setTimeout(() => {
          open(`tel:${args.number}`);
        }, TIMEOUT_DURATION);

        return functionResponse;
      }
    } else if (functionCall.name === "maps_directions") {
      if (functionCall.arguments) {
        const args: { location: string } = JSON.parse(functionCall.arguments);

        const functionResponse: ChatRequest = {
          messages: [
            ...chatMessages,
            {
              id: nanoid(),
              name: "maps_directions",
              role: "function" as const,
              content: "",
            },
          ],
        };

        console.log("run function");

        setTimeout(() => {
          open(`geo:?q=${args.location}`);
        }, TIMEOUT_DURATION);

        return functionResponse;
      }
    } else if (functionCall.name === "get_image_analysis") {
      const functionResponse: ChatRequest = {
        messages: [
          ...chatMessages,
          {
            id: nanoid(),
            name: "get_image_analysis",
            role: "function" as const,
            content: "",
          },
        ],
      };

      const timer = setTimeout(() => {
        console.log(chat, "chat");
        openAnalysis();
        clearTimeout(timer);
      }, TIMEOUT_DURATION);

      return functionResponse;
    }
  };

  const {
    messages,
    // input: chatInput,
    // setInput: setChatInput,
    handleInputChange,
    // handleSubmit: handleSubmitChats,
    isLoading,
    append,
    setMessages,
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
    onResponse: () => {
      utils.kv.getAll.invalidate({ key: chatId });
    },
    onFinish: () => {
      utils.chatgpt.getChats.invalidate();
    },
    experimental_onFunctionCall: functionCallHandler,
    sendExtraMessageFields: true,
  });

  useEffect(() => {
    if (!setMessages) return;

    setMessages(
      chat.data?.messages.map((message) => ({
        content: message.content,
        role: MessageRole(message.role),
        id: message.id,
      })) ?? []
    );
  }, [chat.data?.messages, setMessages]);

  const kvSet = api.kv.set.useMutation();

  const handleFormSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input) return;
    const nanoId = nanoid();
    await createChat.mutateAsync({
      id: chatId,
      message: input,
      messageId: nanoId,
    });
  };

  const handleSubmitChat = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input) return;

    const nanoId = nanoid();

    if (file) {
      const base64File = await getBase64(file);
      await kvSet.mutateAsync({
        key: chatId,
        value: base64File,
        name: file.name,
        messageId: nanoId,
      });
    }

    append(
      {
        id: nanoId,
        content: input,
        role: "user",
      },
      {
        options: { body: { chatId } },
      }
    );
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

      {/* {navOpened && (
        <Overlay
          color="#000"
          opacity={0.5}
          top={70}
          className="transition-all duration-200 ease-in-out"
        />
      )}

      <div
        ref={drawerRef}
        className="fixed left-0 top-[70px] z-[999] flex h-screen-header w-[268px] flex-col bg-[#1A1B1E] p-4 transition-all duration-200 ease-in-out"
        style={{
          transform: navOpened ? "translateX(0)" : "translateX(-100%)",
        }}
      >
        <CloseButton
          iconSize={20}
          aria-label="Close menu"
          onClick={() => setNavOpened(false)}
          className="mb-4 mt-2 self-end"
        />

        <SidebardContent
          chats={chats.data}
          chatLoading={chats.isLoading}
          chatId={chatId}
          handleDelete={handleDelete}
          setNavOpened={setNavOpened}
        />
      </div> */}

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

                setInput("");
                setFile(null);
              }}
            >
              <ChatInput
                isLoading={createChat.isLoading || isLoading}
                input={input}
                setInput={setInput}
                handleInputChange={handleInputChange}
                formRef={formRef}
                file={file}
                setFile={setFile}
              />
            </form>
          </div>
        </div>
      </Container>

      <QRScanner opened={qrModalOpened} close={closeQrModal} append={append} />

      <Vision opened={visionOpened} close={closeVision} append={append} />

      <ImageAnalysisModal
        opened={analysisOpened}
        close={closeAnalysis}
        chatId={chatId}
      />
    </div>
  );
};
export default ChatsLayout;

type SidebarProps = {
  chats: Chat[] | undefined;
  chatLoading: boolean;
  chatId: string | undefined;
  handleDelete: (chatId: string) => void;
  setNavOpened?: React.Dispatch<React.SetStateAction<boolean>>;
};

const SidebardContent = ({
  chats,
  chatLoading,
  chatId,
  handleDelete,
  setNavOpened,
}: SidebarProps) => {
  const { t } = useTranslation("common");
  return (
    <>
      <div className="flex flex-col px-4 ">
        <Button
          variant="default"
          component={Link}
          onClick={() => setNavOpened && setNavOpened(false)}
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
                onClick={() => setNavOpened && setNavOpened(false)}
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
