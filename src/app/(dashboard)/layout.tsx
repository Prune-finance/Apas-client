"use client";
import {
  AppShell,
  AppShellHeader,
  AppShellNavbar,
  AppShellMain,
  Container,
} from "@mantine/core";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { UserHeader } from "@/ui/components/Header";
import { UserNavbar } from "@/ui/components/Navbar";
import { NavStore } from "@/lib/store/nav";

import styles from "@/ui/styles/layout.module.scss";

const GREY_PAGES = new Set(["/", "/beneficiaries", "/roles", "/settings"]);
// a beneficiary's own page (/beneficiaries/<id>) is grey too
const isGrey = (path: string) => GREY_PAGES.has(path) || path.startsWith("/beneficiaries/");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { opened, toggle, close } = NavStore();
  const pathname = usePathname();

  // on phones and tablets the menu slides over the page; close it once a link is picked
  useEffect(() => {
    close();
  }, [pathname, close]);

  return (
    <AppShell
      layout="alt"
      // a page with its own phone top bar (Send Money) shows the header only while the menu is open
      mod={{ "nav-open": opened }}
      header={{ height: 56 }}
      navbar={{
        // Figma sidebar: 248px; below 62em (tablets, phones) it's a slide-over menu
        width: 248,
        breakpoint: "md",
        collapsed: { mobile: !opened },
      }}
      padding="xl"
      classNames={{
        // the dashboard and beneficiaries sit on grey (Figma Content Container); other pages stay white
        main: isGrey(pathname) ? `${styles.user__main} ${styles.user__mainGrey}` : styles.user__main,
        navbar: styles.navbar,
        header: styles.user__header,
      }}
    >
      <AppShellHeader withBorder={false}>
        <UserHeader navOpened={opened} onToggleNav={toggle} />
      </AppShellHeader>

      <AppShellNavbar p={0} withBorder={false}>
        <UserNavbar />
      </AppShellNavbar>

      <AppShellMain>
        <Container p={0} fluid style={{ zIndex: 0 }}>
          {children}
        </Container>
      </AppShellMain>
    </AppShell>
  );
}
