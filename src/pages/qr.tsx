import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import QRCodeReader from "src/components/QRCodeReader";
import nextI18nConfig from "../../next-i18next.config.mjs";

const qr = () => {
  return <QRCodeReader />;
};
export default qr;

export const getServerSideProps = async ({ locale }: { locale: string }) => ({
  props: {
    ...(await serverSideTranslations(locale, ["common"], nextI18nConfig, [
      "en",
      "el",
    ])),
  },
});
