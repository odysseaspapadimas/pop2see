import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../next-i18next.config.mjs";
import Head from "next/head";
import ImageAnalysis from "src/components/ChatGPT/ImageAnalysis";
import { useTranslation } from "next-i18next";
import { Container } from "@mantine/core";

const AnalysisPage = () => {
  const { t } = useTranslation("common");
  return (
    <>
      <Head>
        <title>{t("navlinks.analysis")}</title>
      </Head>
      <Container id="main-content" my={12} className="grid place-items-center">
        <ImageAnalysis />
      </Container>
    </>
  );
};
export default AnalysisPage;

export const getServerSideProps = async ({ locale }: { locale: string }) => ({
  props: {
    ...(await serverSideTranslations(locale, ["common"], nextI18nConfig, [
      "en",
      "el",
    ])),
  },
});
