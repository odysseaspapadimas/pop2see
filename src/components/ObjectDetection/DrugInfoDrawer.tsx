import { Container, Drawer } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { QrScanner } from "@yudiel/react-qr-scanner";
import { useState } from "react";
import { api } from "src/utils/api";

const DrugInfoDrawer = () => {
    const [opened, { open, close }] = useDisclosure(false);
    const [result, setResult] = useState("");
  
    const drugQuery = api.drug.getInfoQuery.useQuery(
      { id: result },
      {
        enabled: !!result,
        onSuccess: (data) => {
          if (data) {
            open();
          }
        },
      }
    );
  
    return (
      <>
        <div className="hidden">
          <QrScanner
            onDecode={async (result) => {
              if (opened || drugQuery.isFetching) return;
              setResult(result);
            }}
            onError={console.error}
          />
        </div>
        <Drawer
          opened={opened}
          position="bottom"
          size="75%"
          title="Drug Information"
          classNames={{
            header: "flex justify-center items-center",
            title: "flex-1 text-center",
          }}
          onClose={() => {
            setResult("");
            close();
          }}
        >
          <Container>
            {drugQuery.data && (
              <>
                <p>Name: {drugQuery.data?.name}</p>
                <p>Dose: {drugQuery.data?.doses}</p>
                <p>Dosage: {drugQuery.data?.dosage}</p>
              </>
            )}
          </Container>
        </Drawer>
      </>
    );
}
export default DrugInfoDrawer