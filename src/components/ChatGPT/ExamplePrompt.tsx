import { Card, Text } from "@mantine/core";

type Props = {
  setInput: React.Dispatch<React.SetStateAction<string>>;
  prompt: string;
};
const ExamplePrompt = ({ setInput, prompt }: Props) => {
  return (
    <button onClick={() => setInput(prompt)} aria-label={prompt}>
      <Card
        w={275}
        sx={(theme) => ({
          backgroundColor:
            theme.colorScheme === "light" ? theme.colors.blue[0] : theme.colors.dark[6],
          ":hover": {
            backgroundColor:
              theme.colorScheme === "dark"
                ? theme.colors.blue[7]
                : theme.colors.blue[2],
          },
        })}
      >
        <Text>{prompt}→</Text>
      </Card>
    </button>
  );
};
export default ExamplePrompt;
