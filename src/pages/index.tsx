import { Button, Card } from "@mantine/core";
import { IconMessageCircle, IconScan, IconScanEye } from "@tabler/icons-react";
import { type NextPage } from "next";
import Head from "next/head";
import Link from "next/link";

const Home: NextPage = () => {
  return (
    <>
      <Head>
        <title>Pop2See</title>
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <main id="main-content" aria-label="Navigation links" className="flex flex-col w-full justify-center items-center space-y-4 sm:space-y-0 sm:space-x-8 sm:flex-row p-4">
        <Card aria-label="Chat"  shadow="sm" radius="md" withBorder w={250} >
          <div aria-hidden="true" className="flex items-center justify-center pb-3 pt-2">
            <IconMessageCircle size={32} />
          </div>

          <Button component={Link} href="/chat" fullWidth>
            Go to Chat
          </Button>
        </Card>

        <Card aria-label="QR Scanner" shadow="sm" radius="md" withBorder w={250} >
          <div aria-hidden="true" className="flex items-center justify-center pb-3 pt-2">
            <IconScan size={32} />
          </div>

          <Button component={Link} href="/qr" fullWidth>
            Go to QR Scanner
          </Button>
        </Card>
        <Card aria-label="Object Detection" shadow="sm" radius="md" withBorder w={250} >
          <div aria-hidden="true" className="flex items-center justify-center pb-3 pt-2">
            <IconScanEye size={32} />
          </div>

          <Button component={Link} href="/detection" fullWidth className="whitespace-pre-line">
            Go to Object Detection
          </Button>
        </Card>
      </main>
    </>
  );
};

export default Home;
