import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { Center, Loader } from "@mantine/core";
import AuthenticationPassword from "./AuthenticationPassword";

export default function AuthGuard({ children }: { children: JSX.Element }) {
  const router = useRouter();

  const {
    data: session,
    status,
    update,
  } = useSession({
    required: process.env.NODE_ENV === "production",
    onUnauthenticated() {
      // The user is not authenticated, handle it here.
      router.push("/signin"); //add ?signin
    },
  });

  const loading = status === "loading";

  /* show loading indicator while the auth provider is still loading */
  if (loading) {
    return (
      <Center my={36}>
        <Loader size="xl" className="" variant="dots" />
      </Center>
    );
  }

  console.log(session);

  // if auth initialized with a valid user show protected page
  if (session) {
    if (!session.user.authenticated) {
      return <AuthenticationPassword updateSession={update} />;
    } else {
      return <>{children}</>;
    }
  }

  /* otherwise don't return anything, will do a redirect from useEffect */
  return null;
}
