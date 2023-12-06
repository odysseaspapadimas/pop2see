import { Button, Container, Group, Textarea } from "@mantine/core";
import { useState } from "react";
import { api } from "src/utils/api";

const Prompt = () => {
  const [prompt, setPrompt] = useState("");

  const createPrompt = api.chatgpt.editPrompt.useMutation();
  const promptQuery = api.chatgpt.getPrompt.useQuery();

  const handleSubmit = () => {
    console.log(prompt);

    createPrompt.mutate({ prompt });
  };

  const handleReset = () => {
    createPrompt.mutate({
      prompt:
        "Whats in this image? Be descriptive. Example: The image shows a man in front of a neutral-colored wall. He has short hair, wears glasses, and is donning a pair of over-ear headphones.",
    });
  };

  return (
    <Container className="grid place-items-center">
      <Textarea
        placeholder="Enter prompt"
        defaultValue={promptQuery.data?.content}
        value={prompt}
        onChange={(e) => setPrompt(e.currentTarget.value)}
        w={300}
      />

      <Group my={8}>
        <Button onClick={handleSubmit} loading={createPrompt.isLoading}>
          Submit
        </Button>

        <Button onClick={handleReset} loading={createPrompt.isLoading}>
          Reset
        </Button>
      </Group>

      {createPrompt.isSuccess && (
        <p className="text-green-500">Prompt created</p>
      )}
    </Container>
  );
};
export default Prompt;
