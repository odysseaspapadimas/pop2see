import { Card, Text } from "@mantine/core";

type Props = {
  handleSelect: (prompt: string) => void;
  prompt: string;
};
const ExamplePrompt = ({ handleSelect, prompt }: Props) => {
  return (
    <button onClick={() => handleSelect(prompt)} aria-label={prompt}>
      <Card
        w={300}
        sx={(theme) => ({
          backgroundColor:
            theme.colorScheme === "light"
              ? theme.colors.blue[0]
              : theme.colors.dark[6],
          ":hover": {
            backgroundColor:
              theme.colorScheme === "dark"
                ? theme.colors.blue[7]
                : theme.colors.blue[2],
          },
        })}
      >
        <Text>
          {prompt} <span aria-hidden="true">→</span>
        </Text>
      </Card>
    </button>
  );
};
export default ExamplePrompt;
