import Head from "next/head";
import Yolo from "src/components/ObjectDetection/Yolo";
// import Tensorflow from "src/components/Tensorflow";
import Vertex from "src/components/Vertex";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../next-i18next.config.mjs";
// import Tensorflow from "src/components/ObjectDetection/Tensorflow";

const DetectionPage = () => {
  return (
    <>
      <Head>
        <title>Object Detection</title>
      </Head>
      <div id="main-content">
        {/* <Tensorflow /> */}
        {/* <Vertex /> */}
        <Yolo />
        {/* <Tensorflow /> */}
      </div>
    </>
  );
};
export default DetectionPage;

export const getServerSideProps = async ({ locale }: { locale: string }) => ({
  props: {
    ...(await serverSideTranslations(locale, ["common"], nextI18nConfig, [
      "en",
      "el",
    ])),
  },
});