import Head from "next/head";
import Tensorflow from "src/components/Tensorflow";

const DetectionPage = () => {
  return (
    <>
      <Head>
        <title>Object Detection</title>
      </Head>
      <div id="main-content">
        <Tensorflow />
      </div>
    </>
  );
};
export default DetectionPage;
