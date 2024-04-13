import { ActionIcon } from "@mantine/core";
import { IconCamera } from "@tabler/icons-react";
import { i18n } from "next-i18next";

type Props = {
  setInput: React.Dispatch<React.SetStateAction<string>>;
  formRef: React.RefObject<HTMLFormElement> | null;
};
const AddPhoto = ({ setInput, formRef }: Props) => {
  const locale = i18n?.language;
  return (
    <ActionIcon
      aria-label="camera"
      onClick={() => {
        setInput(locale === "en" ? "Analyze an image" : "Ανέλυσε μια εικόνα");
        setTimeout(() => {
          formRef?.current?.requestSubmit();
        }, 100);
      }}
    >
      <IconCamera />
    </ActionIcon>
  );
};
export default AddPhoto;
