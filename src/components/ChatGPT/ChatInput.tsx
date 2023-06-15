import { Checkbox, Menu, Textarea } from "@mantine/core";
import { IconDotsVertical } from "@tabler/icons-react";
import { IconSend } from "@tabler/icons-react";
import { Session } from "next-auth";
import { PromptOptionsSchema } from "prisma/generated/zod";
import { FormEventHandler, KeyboardEvent } from "react";
import { SessionUpdate } from "src/server/auth";
import { api } from "src/utils/api";
import RecordAudio from './RecordAudio';

type ChatInputProps = {
  isLoading: boolean;
  inputRef: React.RefObject<HTMLTextAreaElement>;
  handleSubmit: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
  session: Session | null;
  updateSession: SessionUpdate;
};

const ChatInput = ({
  isLoading,
  inputRef,
  handleSubmit,
  session,
  updateSession,
}: ChatInputProps) => {
  return (
    <Textarea
      disabled={isLoading}
      ref={inputRef}
      placeholder="Send a message."
      autoComplete="off"
      size="lg"
      autosize
      maxRows={5}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          handleSubmit(e);
        }
      }}
      rightSection={
        <TextAreaRightSection
          handleSubmit={handleSubmit}
          session={session}
          updateSession={updateSession}
          inputRef={inputRef}
        />
      }
      rightSectionWidth={125}
    />
  );
};
export default ChatInput;

type RightSectionProps = {
  handleSubmit: FormEventHandler;
  session: Session | null;
  updateSession: SessionUpdate;
  inputRef: React.RefObject<HTMLTextAreaElement>;
};

const TextAreaRightSection = ({
  handleSubmit,
  session,
  updateSession,
  inputRef
}: RightSectionProps) => {
  const updatePromptOptions = api.user.updatePromptOptions.useMutation({
    onSuccess: () => {
      updateSession();
    },
  });

  const handleChange = (values: string[]) => {
    updatePromptOptions.mutate({
      promptOptions: PromptOptionsSchema.array().parse(values),
    });
  };

  return (
    <div className="mx-4 flex items-center space-x-4">
      <RecordAudio inputRef={inputRef} />

      <IconSend className="cursor-pointer" onClick={handleSubmit} />

      <Menu position="top-end" offset={24} withinPortal withArrow>
        <Menu.Target>
          <IconDotsVertical className="cursor-pointer" />
        </Menu.Target>

        <Menu.Dropdown px={8} pb={16}>
          <Menu.Label mb={6}>Prompt Options</Menu.Label>

          {session ? (
            <Checkbox.Group
              value={session.user.promptOptions || []}
              onChange={handleChange}
              className="flex flex-col space-y-6"
            >
              <Checkbox value="BRIEF" label="Brief answers" />
              <Checkbox value="DYSLEXIA" label="Dyslexia-Friendly Answers" />
              <Checkbox
                value="DISTRACTIBILITY"
                label="Distractibility-Friendly Answers"
              />
            </Checkbox.Group>
          ) : (
            <div></div>
          )}
        </Menu.Dropdown>
      </Menu>
    </div>
  );
};
