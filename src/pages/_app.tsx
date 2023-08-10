import NextApp, { AppContext, type AppProps } from "next/app";
import { SessionProvider } from "next-auth/react";

import { api } from "src/utils/api";
import { appWithTranslation } from "next-i18next";
import nextI18nConfig from "../../next-i18next.config.mjs";

import "src/styles/globals.css";
import Header from "src/components/Header";
import { useHotkeys, useLocalStorage } from "@mantine/hooks";
import {
  type ColorScheme,
  ColorSchemeProvider,
  MantineProvider,
  createEmotionCache,
} from "@mantine/core";
import { Poppins } from "next/font/google";
import AuthGuard from "src/helpers/AuthGuard";
import { NextPage } from "next";
import { ReactElement, useRef, useState } from "react";
import { ChatLayoutContext } from "./chat";
import Head from "next/head";

const poppins = Poppins({
  weight: ["400", "500", "600", "700", "800", "900"],
  subsets: ["latin"],
});

export type NextPageWithAuthAndLayout<P = {}, IP = P> = NextPage<P, IP> & {
  requireAuth?: boolean;
  getLayout?: (page: ReactElement) => React.ReactNode;
};

type AppPropsWithAuthAndLayout = AppProps & {
  Component: NextPageWithAuthAndLayout;
};

export const myCache = createEmotionCache({ key: "mantine" });

const MyApp = ({
  Component,
  pageProps: { session, ...pageProps },
}: AppPropsWithAuthAndLayout) => {
  const [colorScheme, setColorScheme] = useLocalStorage<ColorScheme>({
    key: "mantine-color-scheme",
    defaultValue: "dark",
    getInitialValueInEffect: true,
  });

  const toggleColorScheme = (value?: ColorScheme) =>
    setColorScheme(value || (colorScheme === "dark" ? "light" : "dark"));

  useHotkeys([["mod+J", () => toggleColorScheme()]]);

  const [input, setInput] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const getLayout = Component.getLayout ?? ((page) => page);

  return (
    <MantineProvider
      emotionCache={myCache}
      withGlobalStyles
      withNormalizeCSS
      theme={{
        fontFamily: poppins.style.fontFamily,
        colors: {
          dark: [
            "#FFFFFF",
            "#A6A7AB",
            "#909296",
            "#5C5F66",
            "#373A40",
            "#2C2E33",
            "#25262B",
            "#1A1B1E",
            "#141517",
            "#101113",
          ],
          light: [
            "#ffffff",
            "#e6e6e6",
            "#cccccc",
            "#b3b3b3",
            "#999999",
            "#808080",
            "#666666",
            "#4c4c4c",
            "#333333",
            "#191919",
          ],
        },
        primaryColor: "blue",
        /** Put your mantine theme override here */
        colorScheme: colorScheme,
      }}
    >
      <ColorSchemeProvider
        colorScheme={colorScheme}
        toggleColorScheme={toggleColorScheme}
      >
        <SessionProvider session={session}>
          <Head>
            <meta
              name="viewport"
              content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
            />
          </Head>
          <Header />

          <ChatLayoutContext.Provider value={{ input, setInput, formRef }}>
            {/* If component doesn't have requireAuth property set to false then requireAuth */}
            {Component.requireAuth !== false ? (
              <AuthGuard>
                <>{getLayout(<Component {...pageProps} />)}</>
              </AuthGuard>
            ) : (
              Component.requireAuth === false && (
                <>{getLayout(<Component {...pageProps} />)}</>
              )
            )}
          </ChatLayoutContext.Provider>
        </SessionProvider>
      </ColorSchemeProvider>
    </MantineProvider>
  );
};

const I18nApp = appWithTranslation(MyApp, nextI18nConfig);
const TRPCApp = api.withTRPC(I18nApp);

export default TRPCApp;

MyApp.getInitialProps = async (appContext: AppContext) => {
  const appProps = await NextApp.getInitialProps(appContext);
  return {
    ...appProps,
    colorScheme: localStorage.getItem("mantine-color-scheme") || "dark",
  };
};
