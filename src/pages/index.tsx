import { Button, Card } from "@mantine/core";
import {
  IconAnalyze,
  IconMessageCircle,
  IconPill,
  IconScanEye,
} from "@tabler/icons-react";
import { type NextPage } from "next";
import Head from "next/head";
import Link from "next/link";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../next-i18next.config.mjs";
import { useTranslation } from "next-i18next";

const Home: NextPage = () => {
  const { t } = useTranslation("common");

  return (
    <>
      <Head>
        <title>Pop2See</title>
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <main
        id="main-content"
        aria-label="Navigation links"
        className="flex w-full flex-col items-center justify-center space-y-4 p-4 sm:flex-row sm:space-x-8 sm:space-y-0"
      >
        <Card
          aria-label={t("navlinks.chat")}
          shadow="sm"
          radius="md"
          withBorder
          w={250}
        >
          <div
            aria-hidden="true"
            className="flex items-center justify-center pb-3 pt-2"
          >
            <IconMessageCircle size={32} />
          </div>

          <Button component={Link} href="/chat" fullWidth>
            {t("navlinks.chat")}
          </Button>
        </Card>
        <Card
          aria-label={t("navlinks.medicine")}
          shadow="sm"
          radius="md"
          withBorder
          w={250}
        >
          <div
            aria-hidden="true"
            className="flex items-center justify-center pb-3 pt-2"
          >
            <IconPill size={32} />
          </div>

          <Button
            component={Link}
            href="/medicine"
            fullWidth
            className="whitespace-pre-line"
          >
            {t("navlinks.medicine")}
          </Button>
        </Card>
        <Card
          aria-label={t("navlinks.analysis")}
          shadow="sm"
          radius="md"
          withBorder
          w={250}
        >
          <div
            aria-hidden="true"
            className="flex items-center justify-center pb-3 pt-2"
          >
            <IconAnalyze size={32} />
          </div>

          <Button
            component={Link}
            href="/analysis"
            fullWidth
            className="whitespace-pre-line"
          >
            {t("navlinks.analysis")}
          </Button>
        </Card>
        <Card
          aria-label={t("navlinks.detection")}
          shadow="sm"
          radius="md"
          withBorder
          w={250}
        >
          <div
            aria-hidden="true"
            className="flex items-center justify-center pb-3 pt-2"
          >
            <IconScanEye size={32} />
          </div>

          <Button
            component={Link}
            href="/detection"
            fullWidth
            className="whitespace-pre-line"
          >
            {t("navlinks.detection")}
          </Button>
        </Card>
      </main>
    </>
  );
};

export default Home;

export const getServerSideProps = async ({ locale }: { locale: string }) => ({
  props: {
    ...(await serverSideTranslations(locale, ["common"], nextI18nConfig, [
      "en",
      "el",
    ])),
  },
});
