import { Button, Container, Input, Textarea } from "@mantine/core";
import { useState } from "react";
import { api } from "src/utils/api";

const Prompt = () => {
  const [prompt, setPrompt] = useState("");

  const createPrompt = api.chatgpt.editPrompt.useMutation();

  const handleSubmit = () => {
    console.log(prompt);

    createPrompt.mutate({ prompt });
  };
  return (
    <Container className="grid place-items-center">
      <Textarea
        placeholder="Enter prompt"
        value={prompt}
        onChange={(e) => setPrompt(e.currentTarget.value)}
        w={300}
      />

      <Button onClick={handleSubmit} loading={createPrompt.isLoading}>
        Submit
      </Button>

      {createPrompt.isSuccess && (
        <p className="text-green-500">Prompt created</p>
      )}
    </Container>
  );
};
export default Prompt;
