import { Modal } from "@mantine/core";
import { useTranslation } from "next-i18next";
import ImageAnalysis from "./ImageAnalysis";

type Props = {
  opened: boolean;
  close: () => void;
  chatId?: string;
};

const ImageAnalysisModal = ({ opened, close, chatId }: Props) => {
  const { t } = useTranslation("common");

  return (
    <Modal
      opened={opened}
      onClose={close}
      size="auto"
      closeButtonProps={{
        "aria-label": t("analysis.close"),
      }}
    >
      <ImageAnalysis chatId={chatId} />
    </Modal>
  );
};
export default ImageAnalysisModal;
