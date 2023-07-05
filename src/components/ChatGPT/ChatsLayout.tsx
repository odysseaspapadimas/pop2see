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
import { useState } from "react";
import { api } from "src/utils/api";

type Props = {
  children: React.ReactNode;
};

const ChatsLayout = ({ children }: Props) => {
  const router = useRouter();

  const utils = api.useContext();
  const chats = api.chatgpt.getChats.useQuery();

  const deleteChat = api.chatgpt.deleteChat.useMutation({
    onSuccess: () => {
      router.push("/chat");
      utils.chatgpt.getChats.invalidate();
    },
  });

  const chatId = router.query.chatId as string | undefined;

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
        {children}
      </Container>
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
