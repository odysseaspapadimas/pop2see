import {
  Header as MantineHeader,
  Burger,
  MediaQuery,
  Container,
  Modal,
  Avatar,
  Menu,
  Divider,
  Group,
  Drawer,
  type TabsValue,
  ActionIcon,
  useMantineColorScheme,
  Button,
  SegmentedControl,
  Center,
  Box,
  Switch,
  useMantineTheme,
  NativeSelect,
  Checkbox,
} from "@mantine/core";
import { ChangeEvent, useState } from "react";
import { useSession, signOut, signIn } from "next-auth/react";
import { type Session } from "next-auth";
import Link from "next/link";
import SigninWithGoogle from "./ui/SigninWithGoogle";
import { IconSun, IconMoon } from "@tabler/icons-react";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { api } from "src/utils/api";

const Header = () => {
  const [opened, setOpened] = useState(false);
  const [navOpened, setNavOpened] = useState(false);
  const [activeTab, setActiveTab] = useState<TabsValue>("sign-in"); //Tab for sign-in/up modal

  const { t } = useTranslation("common");

  const router = useRouter();

  const { data: session, update: updateSession } = useSession();

  const toggleShowBraille = api.user.toggleShowBraille.useMutation({
    onSuccess: () => updateSession(),
  });
  const toggleShowTts = api.user.toggleShowBraille.useMutation({
    onSuccess: () => updateSession(),
  });

  const handleLocaleChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const locale = e.target.value;
    router.push(router.asPath, router.asPath, { locale });
  };

  return (
    <>
      <MantineHeader height={70}>
        <Container className="grid h-full">
          <Group position="apart">
            {/* <MediaQuery
              largerThan="sm"
              styles={{ display: "none" }}
              className=""
            >
              <Burger
                opened={navOpened}
                onClick={() => setNavOpened((o) => !o)}
                size="sm"
              />
            </MediaQuery> */}
            <a href="#main-content" className="sr-only">
              {t("header.skip_to_content")}
            </a>
            <Link href="/" className="text-2xl font-bold sm:mx-0">
              {/*pt-3 -mr-4 */}
              Pop2See
              {/* <Image src="/logo.png" width={187.31} height={30} layout="fixed" /> */}
            </Link>

            <MediaQuery smallerThan="sm" styles={{ display: "none" }}>
              <div className="ml-4 mr-auto flex-1">
                {/* <NavLinks session={session} /> */}
              </div>
            </MediaQuery>

            <Group>
              <Menu
                position="bottom-end"
                withArrow
                classNames={{ item: "text-base" }}
              >
                <Menu.Target>
                  <button>
                    <Avatar
                      src={session?.user?.image}
                      alt="User Image"
                      className="rounded-sm"
                      role="presentation"
                    />
                  </button>
                </Menu.Target>
                <Menu.Dropdown className="-translate-x-[8px]">
                  <>
                    {(process.env.NODE_ENV === "development" ||
                      process.env.NEXT_PUBLIC_VERCEL_ENV === "preview") &&
                      !session && (
                        <Menu.Item onClick={() => signIn("credentials")}>
                          Preview Login
                        </Menu.Item>
                      )}
                    {session ? (
                      <>
                        <Menu.Item component={Link} href={`/`}>
                          <p className="text-lg font-semibold ">
                            {session.user.name}
                          </p>
                        </Menu.Item>
                        <Divider my="xs" aria-hidden="true" className="" />

                        {/* <Menu.Item disabled={true}>Settings</Menu.Item>

                      <Divider my="xs" labelPosition="center" /> */}
                        <Menu.Item
                          component="button"
                          onClick={() => void signOut()}
                        >
                          Sign-out
                        </Menu.Item>

                        <Divider aria-hidden="true" />

                        <Menu.Item
                          onClick={() => toggleShowTts.mutate()}
                          aria-label="Enable text to speech button"
                        >
                          <Group position="apart">
                            <span>Enable Text-to-speech</span>
                            <Checkbox
                              checked={session?.user.showTts}
                              readOnly
                            />
                          </Group>
                        </Menu.Item>
                        <Menu.Item
                          onClick={() => toggleShowBraille.mutate()}
                          aria-label="Turn on braille display"
                        >
                          <Group position="apart">
                            <span>Turn on Braille Display</span>
                            <Checkbox
                              checked={session?.user.showBraille}
                              readOnly
                            />
                          </Group>
                        </Menu.Item>
                      </>
                    ) : (
                      <>
                        <Menu.Item
                          onClick={() => {
                            setOpened(true);
                            setActiveTab("sign-in");
                          }}
                        >
                          Sign-in
                        </Menu.Item>
                        <Divider aria-hidden="true" />
                        <Menu.Item
                          onClick={() => {
                            setOpened(true);
                            setActiveTab("sign-up");
                          }}
                        >
                          Sign-up
                        </Menu.Item>
                      </>
                    )}
                    <Menu.Item role="none">
                      <ColorSwitch />
                    </Menu.Item>
                  </>
                </Menu.Dropdown>
              </Menu>

              <NativeSelect
                onChange={handleLocaleChange}
                defaultValue={router.locale}
                aria-label={t("header.select_label")}
                data={[
                  {
                    value: "en",
                    label: "EN",
                  },
                  {
                    value: "el",
                    label: "EL",
                  },
                ]}
              />
            </Group>

            <select
              onChange={handleLocaleChange}
              defaultValue={router.locale}
              className="hidden bg-transparent"
              aria-label={t("header.select_label")}
            >
              <option aria-label="english" className="bg-primary" value="en">
                EN
              </option>
              <option aria-label="greek" className="bg-primary" value="el">
                EL
              </option>
            </select>
          </Group>
        </Container>
      </MantineHeader>

      <Modal
        closeOnClickOutside={true}
        opened={opened}
        onClose={() => setOpened(false)}
      >
        <SigninWithGoogle />
      </Modal>

      <Drawer
        opened={navOpened}
        onClose={() => setNavOpened(false)}
        onClick={() => setNavOpened(false)}
        withCloseButton={false}
        withinPortal={false}
        closeOnClickOutside
        classNames={{
          inner: "paper-parent",
        }}
        styles={{
          inner: {
            width: "75%",
          },
          overlay: {
            top: "70px",
          },
        }}
      >
        {/* <NavLinks session={session} /> */}
      </Drawer>
    </>
  );
};

export default Header;

const NavLinks = ({ session }: { session: Session | null }) => (
  <div className="flex flex-col items-center space-y-4 text-xl sm:text-base md:flex-row md:space-x-4 md:space-y-0">
    <Link href="/">
      <span className="whitespace-nowrap font-semibold text-gray-300 hover:text-white">
        Nav 1
      </span>
    </Link>
    <Link href="/">
      <span className="whitespace-nowrap font-semibold text-gray-300 hover:text-white">
        Nav 2
      </span>
    </Link>

    {session && (
      <Link href="/calendar">
        <span className="whitespace-nowrap font-semibold text-gray-300 hover:text-white">
          Calendar
        </span>
      </Link>
    )}
  </div>
);

const Notifications = ({ num }: { num: number }) => (
  <div className="ml-6 grid h-5 w-5 place-items-center rounded-full bg-primary text-xs font-medium">
    {num}
  </div>
);

const ColorSwitch = () => {
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  const theme = useMantineTheme();

  return (
    <Group position="center">
      <SegmentedControl
        value={colorScheme}
        onChange={(value: "light" | "dark") => toggleColorScheme(value)}
        data={[
          {
            value: "light",
            label: (
              <Center>
                <IconSun size="1rem" stroke={1.5} />
                <Box ml={10}>Light</Box>
              </Center>
            ),
          },
          {
            value: "dark",
            label: (
              <Center>
                <IconMoon size="1rem" stroke={1.5} />
                <Box ml={10}>Dark</Box>
              </Center>
            ),
          },
        ]}
      />
    </Group>
  );
};
