import { Button, Checkbox, Menu, Overlay, Textarea } from "@mantine/core";
import { IconDotsVertical } from "@tabler/icons-react";
import { IconSend } from "@tabler/icons-react";
import { PromptOptionsSchema } from "prisma/generated/zod";
import { api } from "src/utils/api";
import RecordAudio from "./RecordAudio";
import { useTranslation } from "next-i18next";
import { Dropzone, FileWithPath, PDF_MIME_TYPE } from "@mantine/dropzone";
import AddFile from "./AddFile";
import { useEffect, useRef, useState } from "react";
import { IconFileText } from "@tabler/icons-react";
import { IconX } from "@tabler/icons-react";
import { kv } from "@vercel/kv";
import AddPhoto from "./AddPhoto";

type ChatInputProps = {
  isLoading: boolean;
  input: string;
  setInput: React.Dispatch<React.SetStateAction<string>>;
  handleInputChange: (e: any) => void;
  formRef: React.RefObject<HTMLFormElement> | null;
  file: File | null;
  setFile: React.Dispatch<React.SetStateAction<File | null>>;
};

const ChatInput = ({
  isLoading,
  input,
  setInput,
  handleInputChange,
  formRef,
  file,
  setFile,
}: ChatInputProps) => {
  const { t } = useTranslation("common");
  const openRef = useRef<() => void>(null);

  return (
    <div className="">
      {/* <Dropzone
        onDrop={(files) => setFile(files[0]!)}
        onReject={(files) => console.log("rejected files", files)}
        openRef={openRef}
        maxSize={3 * 1024 ** 2}
        maxFiles={1}
        accept={PDF_MIME_TYPE}
        activateOnClick={false}
        className="hidden"
        sx={() => ({
          padding: 0,
          background: "unset",
          border: "unset",
          position: "absolute",
          display: "hidden",
        })}
        classNames={{ inner: "h-full w-full z-50 hidden" }}
      >
        <Dropzone.Accept>
          <div className="relative z-50 h-full w-full">
            <p className="absolute top-1/2 mx-auto">Upload File</p>
            <Overlay opacity={0.4} zIndex={1} />
          </div>
        </Dropzone.Accept>
      </Dropzone> */}

      <Textarea
        disabled={isLoading}
        value={input}
        onChange={(e) => {
          setInput(e.currentTarget.value);
          handleInputChange(e);
        }}
        placeholder={t("chat.input.placeholder")}
        autoComplete="off"
        size="lg"
        autosize
        maxRows={input ? 5 : 1}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            // handleSubmit(e);
            formRef?.current?.requestSubmit();
          }
        }}
        rightSection={
          <TextAreaRightSection
            setInput={setInput}
            setFile={setFile}
            formRef={formRef}
          />
        }
        rightSectionWidth={166}
      />
    </div>
  );
};
export default ChatInput;

type RightSectionProps = {
  setInput: React.Dispatch<React.SetStateAction<string>>;
  setFile: React.Dispatch<React.SetStateAction<File | null>>;
  formRef: React.RefObject<HTMLFormElement> | null;
};

const TextAreaRightSection = ({
  setInput,
  setFile,
  formRef,
}: RightSectionProps) => {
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

  const { t } = useTranslation("common");

  return (
    <div className="mx-4 flex items-center space-x-4">
      <button aria-label={t("chat.input.placeholder")}>
        <IconSend className="cursor-pointer" />
      </button>

      <AddPhoto setInput={setInput} formRef={formRef} />
      <RecordAudio setInput={setInput} />
      {/* Temporary disabled 
      <AddFile setFile={setFile} /> */}

      <Menu position="top-end" offset={24} withinPortal withArrow>
        <Menu.Target>
          <button aria-label="chat options menu" type="button">
            <IconDotsVertical className="cursor-pointer" />
          </button>
        </Menu.Target>

        <Menu.Dropdown px={8} pb={16}>
          <Menu.Label mb={6}>
            {t("chat.input.options.prompts_label")}
          </Menu.Label>

          <Checkbox.Group
            value={getPromptOptions.data || []}
            onChange={handleChange}
            className="flex flex-col space-y-6"
          >
            <Checkbox value="BRIEF" label={t("chat.input.options.brief")} />
            <Checkbox
              value="DYSLEXIA"
              label={t("chat.input.options.dyslexia")}
            />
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
