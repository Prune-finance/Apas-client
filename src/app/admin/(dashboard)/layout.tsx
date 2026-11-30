"use client";
import {
  AppShell,
  AppShellHeader,
  AppShellNavbar,
  AppShellMain,
  Container,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { AdminPageGuard } from "@/lib/hooks/privileges";
import { refreshAdminMe } from "@/lib/hooks/adminRoles";
import { ADMIN_ACCESS_CHANGED_EVENT } from "@/lib/axios";

import Header from "@/ui/components/Header";
import Navbar from "@/ui/components/Navbar";

import styles from "@/ui/styles/layout.module.scss";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [opened, { toggle, close }] = useDisclosure();
  const pathname = usePathname();

  // on phones the menu slides over the page; close it once a link is picked
  useEffect(() => {
    close();
  }, [pathname, close]);

  // keep the stored /admin/me (role + privileges) current, not just as it
  // was at login
  useEffect(() => {
    refreshAdminMe();
  }, []);

  // a 403 "You don't have the privilege" means access was removed: refetch
  // /admin/me (at most every few seconds) so the action disappears
  useEffect(() => {
    let last = 0;
    const onChanged = () => {
      if (Date.now() - last < 3000) return;
      last = Date.now();
      refreshAdminMe();
    };
    window.addEventListener(ADMIN_ACCESS_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(ADMIN_ACCESS_CHANGED_EVENT, onChanged);
  }, []);

  return (
    <AppShell
      layout="alt"
      header={{ height: 56 }}
      navbar={{
        width: 250,
        breakpoint: "sm",
        collapsed: { mobile: !opened },
      }}
      padding="xl"
      classNames={{ main: styles.main }}
      className={styles.admin__shell}
    >
      <AppShellHeader withBorder={false} className={styles.admin__header}>
        <Header navOpened={opened} onToggleNav={toggle} />
      </AppShellHeader>

      <AppShellNavbar p="md" className={styles.admin__navbar}>
        <Navbar />
      </AppShellNavbar>

      <AppShellMain>
        <Container p={0} fluid>
          {/* pages the admin has no privilege for show "no access" */}
          <AdminPageGuard>{children}</AdminPageGuard>
        </Container>
      </AppShellMain>
    </AppShell>
  );
}
