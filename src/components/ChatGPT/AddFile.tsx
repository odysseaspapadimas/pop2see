import { ActionIcon } from "@mantine/core";
import { IconCirclePlus } from "@tabler/icons-react";

type Props = {
  openRef: React.RefObject<() => void>;
};
const AddFile = ({ openRef }: Props) => {
  return (
    <ActionIcon onClick={() => openRef.current && openRef.current()}>
      <IconCirclePlus />
    </ActionIcon>
  );
};
export default AddFile;
