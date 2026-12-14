"use client";

import "@/ui/styles/globals.scss";

import { AppShell, Box, Container, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import Header from "@/components/onboarding/layout/Header";

export default function QuestionnaireLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [opened, { toggle }] = useDisclosure();

  return (
    <AppShell header={{ height: 56 }} bg="#fff">
      <AppShell.Header>
        <Header />
      </AppShell.Header>
      <AppShell.Main pb="lg">
        <Container size={1200} mt={{ base: 16, sm: 40 }} px={{ base: 16, sm: "md" }}>
          {children}
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
