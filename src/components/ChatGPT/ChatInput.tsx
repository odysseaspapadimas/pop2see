import { Checkbox, Menu, Textarea } from "@mantine/core";
import { IconDotsVertical } from "@tabler/icons-react";
import { IconSend } from "@tabler/icons-react";
import { PromptOptionsSchema } from "prisma/generated/zod";
import { api } from "src/utils/api";
import RecordAudio from "./RecordAudio";
import { useTranslation } from "next-i18next";

type ChatInputProps = {
  isLoading: boolean;
  input: string;
  setInput: React.Dispatch<React.SetStateAction<string>>;
  handleInputChange: (e: any) => void;
  formRef: React.RefObject<HTMLFormElement>;
};

const ChatInput = ({
  isLoading,
  input,
  setInput,
  handleInputChange,
  formRef,
}: ChatInputProps) => {
  const {t} = useTranslation("common");
  return (
    <Textarea
      disabled={isLoading}
      value={input}
      onChange={handleInputChange}
      placeholder={t("chat.input.placeholder")}
      autoComplete="off"
      size="lg"
      autosize
      maxRows={5}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          // handleSubmit(e);
          formRef.current?.requestSubmit();
        }
      }}
      rightSection={
        <TextAreaRightSection setInput={setInput} formRef={formRef} />
      }
      rightSectionWidth={125}
    />
  );
};
export default ChatInput;

type RightSectionProps = {
  setInput: React.Dispatch<React.SetStateAction<string>>;
  formRef: React.RefObject<HTMLFormElement>;
};

const TextAreaRightSection = ({ setInput, formRef }: RightSectionProps) => {
  const utils = api.useContext();

  const getPromptOptions = api.user.getPromptOptions.useQuery();

  const updatePromptOptions = api.user.updatePromptOptions.useMutation({
    onMutate: ({ promptOptions }) => {
      utils.user.getPromptOptions.setData(undefined, () => promptOptions);
    },
    onSuccess: () => {
      getPromptOptions.refetch();
    },
  });

  const handleChange = (values: string[]) => {
    updatePromptOptions.mutate({
      promptOptions: PromptOptionsSchema.array().parse(values),
    });
  };

  const {t} = useTranslation("common");

  return (
    <div className="mx-4 flex items-center space-x-4">
      <RecordAudio setInput={setInput} />

      <button
        aria-label={t("chat.input.placeholder")}
        onClick={() => formRef.current?.requestSubmit()}
      >
        <IconSend className="cursor-pointer" />
      </button>

      <Menu position="top-end" offset={24} withinPortal withArrow>
        <Menu.Target>
          <button aria-label="chat options menu">
            <IconDotsVertical className="cursor-pointer" />
          </button>
        </Menu.Target>

        <Menu.Dropdown px={8} pb={16}>
          <Menu.Label mb={6}>{t("chat.input.options.prompts_label")}</Menu.Label>

          <Checkbox.Group
            value={getPromptOptions.data || []}
            onChange={handleChange}
            className="flex flex-col space-y-6"
          >
            <Checkbox value="BRIEF" label={t("chat.input.options.brief")}  />
            <Checkbox value="DYSLEXIA" label={t("chat.input.options.dyslexia")} />
            <Checkbox
              value="DISTRACTIBILITY"
              label={t("chat.input.options.distractability")}
            />
          </Checkbox.Group>
        </Menu.Dropdown>
      </Menu>
    </div>
  );
};
