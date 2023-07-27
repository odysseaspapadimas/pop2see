import { ActionIcon } from "@mantine/core";
import { IconCirclePlus } from "@tabler/icons-react";
import { useRef } from "react";

type Props = {
  setFile: React.Dispatch<React.SetStateAction<File | null>>;
};
const AddFile = ({ setFile }: Props) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  return (
    <ActionIcon onClick={() => fileInputRef.current?.click()}>
      <input
        type="file"
        ref={fileInputRef}
        accept="application/pdf"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
          } else {
            console.log('weird...')
          }
        }}
        className="hidden"
      />
      <IconCirclePlus />
    </ActionIcon>
  );
};
export default AddFile;
