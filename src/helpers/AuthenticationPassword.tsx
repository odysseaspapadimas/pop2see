import { Button, Center, PasswordInput } from "@mantine/core";
import { useTranslation } from "next-i18next";
import { FormEvent, useRef } from "react";
import { api } from "src/utils/api";
import { SessionUpdate } from "src/server/auth";

type Props = {
  updateSession: SessionUpdate;
};

const AuthenticationPassword = ({ updateSession }: Props) => {
  const { t } = useTranslation("common");
  const inputRef = useRef<HTMLInputElement>(null);

  const authenticate = api.user.authenticate.useMutation({
    onError: (error) => {
      console.error(error);
    },
    onSuccess: () => {
      updateSession();
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!inputRef.current?.value) return;
    authenticate.mutate({ password: inputRef.current?.value });
  };

  return (
    <Center my={36}>
      <form
        id="main-content"
        onSubmit={handleSubmit}
        className="flex flex-col items-center justify-center"
      >
        <PasswordInput
          ref={inputRef}
          miw={200}
          label={t("auth.password")}
          error={authenticate.isError ? t("auth.error") : null}
          errorProps={{ role: "alert" }}
        />

        <Button loading={authenticate.isLoading} className="mt-4" type="submit">
          {t("auth.button")}
        </Button>
      </form>
    </Center>
  );
};
export default AuthenticationPassword;
