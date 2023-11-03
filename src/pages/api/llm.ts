import { client } from "@gradio/client";

export default async function handler() {
  const response_0 = await fetch(
    "https://raw.githubusercontent.com/gradio-app/gradio/main/test/test_files/bus.png"
  );
  const exampleImage = await response_0.blob();

  const app = await client("https://ydshieh-kosmos-2.hf.space/", {});
  const result = await app.predict(4, [
    exampleImage, // blob in 'Test Image' Image component
    "Brief", // string  in 'Description Type' Radio component
  ]);

  //@ts-ignore TEMPORARY
  console.log(result.data);

  return result;
}
