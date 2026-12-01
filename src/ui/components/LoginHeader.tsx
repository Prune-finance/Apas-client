import { Text, Title } from "@mantine/core";
import styles from "@/ui/styles/auth.module.scss";

export default function LoginHeader({ isTwoFactor }: { isTwoFactor: boolean }) {
  return (
    <>
      <Title order={2} className={styles.paper__header}>
        {isTwoFactor ? "Two-Factor Authentication" : "LOG IN"}
      </Title>
      {!isTwoFactor && (
        <Text className={styles.paper__text}>
          Enter your details below to have access to your account
        </Text>
      )}
    </>
  );
}
