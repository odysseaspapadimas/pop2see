const getText = async (imageData: string) => {
  const res = await fetch("https://vision.googleapis.com/v1/images:annotate", {
    method: "POST",
    headers: {
      "x-goog-api-key": process.env.NEXT_PUBLIC_VISION_API_KEY!,
      "Content-Type": "application/json; charset=utf-8",
    },
    body: JSON.stringify({
      requests: [
        {
          image: {
            content: imageData,
          },
          features: [
            {
              type: "TEXT_DETECTION",
            },
          ],
        },
      ],
    }),
  });

  const data = await res.json();
  console.log(data, "data");
  return data;
};

export default getText;
