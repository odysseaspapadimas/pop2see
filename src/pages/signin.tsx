import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import nextI18nConfig from "../../next-i18next.config.mjs";
import { NextPageWithAuthAndLayout } from "./_app";
import { Card, Container, Text, Title } from "@mantine/core";
import Image from "next/image";
import SigninWithGoogle from "src/components/ui/SigninWithGoogle";
import { useRouter } from "next/router";
import Head from "next/head";

const SignInPage: NextPageWithAuthAndLayout = () => {
  const router = useRouter();

  return (
    <>
      <Head>
        <title>Sign In</title>
      </Head>
      <Container className="relative flex h-screen-header justify-center">
        <main className="absolute top-[20%]">
          <Card
            id="main-content"
            shadow="md"
            radius="md"
            py={64}
            px={44}
            className="flex flex-col items-center"
          >
            <div className="my-6">
              <Image
                src="/logo.png"
                width={50}
                height={50}
                alt="logo"
                className="mx-auto rounded-md "
              />
            </div>
            <Title order={2} my={24} className="text-center">
              Welcome
            </Title>

            <SigninWithGoogle />

            {router.query.unauthorized !== undefined && (
              <Text size="sm" className="mt-4" c="red.7">
                Unfortunately your account is not authorized
              </Text>
            )}
          </Card>
        </main>
      </Container>
    </>
  );
};
export default SignInPage;

export const getServerSideProps = async ({ locale }: { locale: string }) => ({
  props: {
    ...(await serverSideTranslations(locale, ["common"], nextI18nConfig, [
      "en",
      "el",
    ])),
  },
});

SignInPage.requireAuth = false;
