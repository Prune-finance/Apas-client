"use client";

import Cookies from "js-cookie";

import {
  Avatar,
  Badge,
  Flex,
  Group,
  Menu,
  NavLink,
  Stack,
  Switch,
  Text,
  UnstyledButton,
} from "@mantine/core";
import Image from "next/image";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { IconBook, IconLogout, IconSettings } from "@tabler/icons-react";
import User from "@/lib/store/user";

import {
  AdminMainLinks,
  AdminOtherLinks,
  UserMainLinks,
  UserOtherLinks,
} from "@/lib/static";

import PruneLogo from "@/assets/img/logo.svg";
// import PruneTintLogo from "@/assets/img/logo-tint.png";
import styles from "./styles.module.scss";
import { useDisclosure, useIdle } from "@mantine/hooks";
import ModalComponent from "../Modal";
// import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { NotificationStore } from "@/lib/store/notification";
import {
  NotificationType,
  useAdminNotifications,
  useUserNotifications,
} from "@/lib/hooks/notifications";
import createAxiosInstance from "@/lib/axios";
import useNotification from "@/lib/hooks/notification";
import { parseError } from "@/lib/actions/auth";
import { useAdminAccess } from "@/lib/hooks/privileges";

const axios = createAxiosInstance("auth");

export default function Navbar() {
  const pathname = usePathname();
  // menu items the admin has no privilege for are hidden
  const { can, canAny } = useAdminAccess();
  const mainLinks = AdminMainLinks.filter((item) => canAny(item.privileges));
  const otherLinks = AdminOtherLinks.filter((item) => canAny(item.privileges));
  const [opened, { open, close }] = useDisclosure(false);
  const { meta, setMeta } = NotificationStore();
  const { handleError } = useNotification();

  const { meta: adminMeta, revalidate } = useAdminNotifications({
    status: "unread",
  });

  const [processing, setProcessing] = useState(false);

  const handleAdminLogout = async (redirect?: string) => {
    setProcessing(true);
    try {
      await fetch("/api/auth/admin/logout", { method: "GET" });

      // await clearSession();

      Cookies.remove("auth");
      window.location.replace(
        `/auth/admin/login${redirect ? `?redirect=${redirect}` : ""}`
      );
    } catch (error) {
      console.log(error);
    } finally {
      setProcessing(false);
    }
  };

  const idle = useIdle(1000 * 60 * 30, { initialState: false });
  useEffect(() => {
    if (idle) {
      handleAdminLogout(pathname);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idle]);

  const { accountReq, requests, payouts, transactions } = useMemo(() => {
    const accountReq = meta?.countByGroup.find(
      (m) => m.type === "ACCOUNT_REQUESTS"
    )?.count;

    const requests = meta?.countByGroup
      .filter(
        (grp) => grp.type === "DEBIT_REQUEST" || grp.type === "DEBIT_REQUETS"
      )
      .reduce((sum, item) => sum + (item.count ?? 0), 0);

    const payouts = meta?.countByGroup.find((m) => m.type === "PAYOUTS")?.count;

    const transactions = meta?.countByGroup.find(
      (m) => m.type === "TRANSACTIONS"
    )?.count;

    return {
      accountReq,
      requests,
      payouts,
      transactions,
    };
  }, [meta]);

  const Type = [
    "Transactions",
    "Payouts",
    "Requests",
    "Account Creation",
  ] as const;

  type Type = (typeof Type)[number];

  const countSwitch = (type: Type) => {
    switch (type) {
      case "Account Creation":
        return accountReq;
      case "Requests":
        return requests;
      case "Payouts":
        return payouts;
      case "Transactions":
        return transactions;
      default:
        return null;
    }
  };

  const matchType = (type: Type): NotificationType => {
    switch (type) {
      case "Transactions":
        return "TRANSACTIONS";
      case "Payouts":
        return "PAYOUTS";
      case "Requests":
        return "DEBIT_REQUEST";
      case "Account Creation":
        return "ACCOUNT_REQUESTS";
      default:
        return null;
    }
  };

  const markAllNotificationByType = async (type: NotificationType) => {
    try {
      await axios.patch(`/admin/notifications/${type}/mark-all-as-read`);
      await revalidate();

      setMeta(adminMeta);
    } catch (error) {
      handleError(
        "An error occurred while marking all notifications as read",
        parseError(error)
      );
    }
  };

  return (
    <nav className={styles.nav}>
      <div className={styles.logo__container}>
        <Image src={PruneLogo.src} width={119} height={32} alt="prune logo" unoptimized />
      </div>

      <div className={styles.menu__container}>
        {/* a section with no links the admin can open is hidden, heading too */}
        {mainLinks.length > 0 && (
        <div className={styles.container}>
          <Text fz={10} className={styles.container__header}>
            MAIN MENU
          </Text>

          {/* <div className={styles.links}> */}
          <Stack gap={12} mt={32}>
            {mainLinks.map(
              (item, index) => {
              return (
                <NavLink
                  key={index}
                  leftSection={item.icon}
                  component={Link}
                  onClick={() =>
                    can("notifications.mark-read") &&
                    countSwitch(item.text as Type) &&
                    matchType(item.text as Type)
                      ? markAllNotificationByType(matchType(item.text as Type))
                      : {}
                  }
                  label={
                    <NavLinkLabel
                      text={item.text}
                      count={
                        can("notifications.view")
                          ? countSwitch(item.text as Type)
                          : null
                      }
                      textArray={[
                        "Transactions",
                        "Payouts",
                        "Requests",
                        "Account Creation",
                      ]}
                    />
                  }
                  href={item.link}
                  active={pathname.startsWith(item.link)}
                  fz={8}
                  color="var(--prune-primary-900, #596603)"
                  styles={{ label: { fontSize: 12 } }}
                  classNames={{ root: styles.root }}
                />
              );
              }
            )}
          </Stack>
          {/* </div> */}
        </div>
        )}

        {otherLinks.length > 0 && (
        <div className={styles.container}>
          <Text fz={10} className={styles.container__header}>
            OTHERS
          </Text>

          <Stack gap={12} mt={32}>
            {otherLinks.map(
              (item, index) => {
              return (
                <NavLink
                  key={index}
                  leftSection={item.icon}
                  component={Link}
                  label={item.text}
                  href={item.link}
                  active={pathname.startsWith(item.link)}
                  fz={8}
                  color="var(--prune-primary-900, #596603)"
                  styles={{ label: { fontSize: 12 } }}
                  classNames={{ root: styles.root }}
                />
              );
              }
            )}
          </Stack>
        </div>
        )}
      </div>

      <UnstyledButton onClick={open} className={styles.nav__cta__container}>
        <Text fz={12}>Log out</Text>

        <div className={styles.nav__cta}>
          <IconLogout size={16} />
        </div>
      </UnstyledButton>

      <ModalComponent
        action={handleAdminLogout}
        processing={processing}
        opened={opened}
        close={close}
        title="Confirm Logout"
        text="All unsaved changes will be lost"
        customApproveMessage="Yes, log me out"
        icon={<IconLogout />}
        color="#fafafa"
      />
    </nav>
  );
}

export function UserNavbar() {
  const pathname = usePathname();
  const [opened, { open, close }] = useDisclosure(false);
  const { meta, setMeta } = NotificationStore();

  const { revalidate, meta: userMeta } = useUserNotifications({
    status: "unread",
  });
  const { handleError } = useNotification();

  const [processing, setProcessing] = useState(false);

  const handleUserLogout = async (redirect?: string) => {
    setProcessing(true);
    try {
      await fetch("/api/auth/logout", {
        method: "GET",
        credentials: "include",
      });

      // await clearSession();

      Cookies.remove("auth");
      window.location.replace(
        `/auth/login${redirect ? `?redirect=${redirect}` : ""}`
      );
    } catch (error) {
      console.log(error);
    } finally {
      setProcessing(false);
    }
  };

  const idle = useIdle(1000 * 60 * 30, { initialState: false });
  useEffect(() => {
    if (idle) {
      handleUserLogout(pathname);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idle]);

  const isActive = (link: string): boolean => {
    return (
      (pathname === "/" && link === "/") ||
      (pathname.startsWith(link) && link !== "/")
    );
  };

  // the user card: the person signed in, else their business
  const { user } = User();
  // fullName is what Settings → My Profile saves; the team role ("Admin") over the account type ("USER")
  const personName = user?.fullName?.trim() || [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  const userName = personName || user?.company?.name || user?.email || "Account";
  const userRole = (user?.roles?.[0] || user?.role || (personName ? user?.company?.name : "") || "")
    .toString()
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());
  const userInitials =
    userName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?";

  const { accountReq, debitReq, payouts, transactions } = useMemo(() => {
    const accountReq = meta?.countByGroup.find(
      (m) => m.type === "ACCOUNT_REQUESTS"
    )?.count;
    const debitReq = meta?.countByGroup.find(
      (m) => m.type === "DEBIT_REQUEST"
    )?.count;
    const payouts = meta?.countByGroup.find((m) => m.type === "PAYOUTS")?.count;
    const transactions = meta?.countByGroup.find(
      (m) => m.type === "TRANSACTIONS"
    )?.count;

    return {
      accountReq,
      debitReq,
      payouts,
      transactions,
    };
  }, [meta]);

  const Type = [
    "Transactions",
    "Payouts",
    "Debit Requests",
    "Account Requests",
  ] as const;

  type Type = (typeof Type)[number];

  const countSwitch = (type: Type) => {
    switch (type) {
      case "Account Requests":
        return accountReq;
      case "Debit Requests":
        return debitReq;
      case "Payouts":
        return payouts;
      case "Transactions":
        return transactions;
      default:
        return null;
    }
  };

  const matchType = (type: Type): NotificationType => {
    switch (type) {
      case "Transactions":
        return "TRANSACTIONS";
      case "Payouts":
        return "PAYOUTS";
      case "Debit Requests":
        return "DEBIT_REQUEST";
      case "Account Requests":
        return "ACCOUNT_REQUESTS";
      default:
        return null;
    }
  };

  const markAllNotificationByType = async (type: NotificationType) => {
    try {
      await axios.patch(`/notifications/${type}/mark-all-as-read`);
      await revalidate();

      setMeta(userMeta);
    } catch (error) {
      handleError(
        "An error occurred while marking all notifications as read",
        parseError(error)
      );
    }
  };

  const navLink = (item: (typeof UserMainLinks)[number]) => {
    const type = item.text as Type;
    const count = countSwitch(type);
    const active = isActive(item.link);
    return (
      <Link
        key={item.link}
        href={item.link}
        className={styles.sideLink}
        data-active={active || undefined}
        aria-current={active ? "page" : undefined}
        onClick={() => {
          if (count && matchType(type)) markAllNotificationByType(matchType(type));
        }}
      >
        <span className={styles.sideIcon}>{item.icon}</span>
        <span className={styles.sideText}>{item.text}</span>
        {!!count && <span className={styles.sideCount}>{count}</span>}
      </Link>
    );
  };

  return (
    <nav className={styles.side} aria-label="Main">
      <Link href="/" className={styles.sideLogo} aria-label="Prune dashboard">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/nav/logo.svg" width={107} height={30} alt="Prune" />
      </Link>

      <div className={styles.sideMenu}>
        <div className={styles.sideGroup}>
          <span className={styles.sideHeading}>MAIN MENU</span>
          <div className={styles.sideLinks}>{UserMainLinks.map(navLink)}</div>
        </div>
        <div className={styles.sideGroup}>
          <span className={styles.sideHeading}>OTHERS</span>
          <div className={styles.sideLinks}>{UserOtherLinks.map(navLink)}</div>
        </div>
      </div>

      <div className={styles.sideFooter}>
        <FeaturedCard />

        <div className={styles.themeRow}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/nav/theme.svg" width={24} height={24} alt="" aria-hidden="true" />
          {/* Dark mode isn't built yet: the switch is shown as in the design, off */}
          <Switch
            aria-label="Dark mode (coming soon)"
            title="Dark mode is coming soon"
            checked={false}
            readOnly
            classNames={{ track: styles.themeTrack, thumb: styles.themeThumb }}
          />
        </div>

        {/* the account menu: as wide as the card it opens from, your name and email on top */}
        <Menu
          position="top-start"
          width="target"
          offset={8}
          withinPortal
          shadow="md"
          radius={12}
          classNames={{ dropdown: styles.userMenu, item: styles.userMenuItem, divider: styles.userMenuDivider }}
        >
          <Menu.Target>
            <UnstyledButton className={styles.userCard} aria-label="Account menu">
              {/* the profile picture (Settings → My Profile); the initials until it loads, or if it can't */}
              <Avatar
                size={48}
                radius="xl"
                color="gray"
                className={styles.userAvatar}
                src={user?.avatarUrl || null}
                alt={user?.avatarUrl ? userName : undefined}
              >
                {userInitials}
              </Avatar>
              <span className={styles.userText}>
                <span className={styles.userName}>{userName}</span>
                <span className={styles.userRole}>{userRole}</span>
              </span>
            </UnstyledButton>
          </Menu.Target>
          <Menu.Dropdown>
            <div className={styles.userMenuHead}>
              <span className={styles.userMenuName}>{userName}</span>
              {user?.email && user.email !== userName && (
                <span className={styles.userMenuEmail}>
                  {/* a long email breaks before the @ first */}
                  {user.email.split("@")[0]}
                  {user.email.includes("@") && (
                    <>
                      <wbr />@{user.email.split("@").slice(1).join("@")}
                    </>
                  )}
                </span>
              )}
            </div>
            <Menu.Divider />
            <Menu.Item component={Link} href="/settings" leftSection={<IconSettings size={16} />}>
              Settings
            </Menu.Item>
            <Menu.Item
              component="a"
              href="https://docs.prunepayments.net/"
              target="_blank"
              rel="noreferrer"
              leftSection={<IconBook size={16} />}
            >
              API Documentation
            </Menu.Item>
            <Menu.Divider />
            <Menu.Item data-danger leftSection={<IconLogout size={16} />} onClick={open}>
              Log out
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </div>

      <ModalComponent
        action={handleUserLogout}
        processing={processing}
        opened={opened}
        close={close}
        title="Confirm Logout"
        text="All unsaved changes will be lost"
        customApproveMessage="Yes, log me out"
        icon={<IconLogout />}
        color="#fafafa"
      />
    </nav>
  );
}

// Figma "_NavFeaturedCard": dismissing hides it on this browser
const FEATURE_DISMISSED_KEY = "prune-nav-upgrade-dismissed";
// Where Upgrade goes, and the card's text: placeholders until the plan/upgrade flow exists
const UPGRADE_HREF = "/settings?tab=limits";
const UPGRADE_TEXT = "Upgrade your plan to unlock higher limits and more currencies.";

function FeaturedCard() {
  const [dismissed, setDismissed] = useState(true);
  // read after mount, so the server render and the first client render match
  useEffect(() => {
    setDismissed(window.localStorage.getItem(FEATURE_DISMISSED_KEY) === "1");
  }, []);
  if (dismissed) return null;
  return (
    <div className={styles.featured}>
      <span className={styles.featuredIcon} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/nav/upgrade.svg" width={24} height={24} alt="" />
      </span>
      <p className={styles.featuredText}>{UPGRADE_TEXT}</p>
      <div className={styles.featuredActions}>
        <button
          type="button"
          className={styles.dismissBtn}
          onClick={() => {
            window.localStorage.setItem(FEATURE_DISMISSED_KEY, "1");
            setDismissed(true);
          }}
        >
          Dismiss
        </button>
        <Link href={UPGRADE_HREF} className={styles.upgradeBtn}>
          Upgrade
        </Link>
      </div>
    </div>
  );
}

const NavLinkLabel = ({
  text,
  count,
  textArray,
}: {
  text: string;
  count: number | null | undefined;
  textArray: string[];
}) => {
  return count && textArray.includes(text) ? (
    <Flex fz={12} wrap="nowrap" justify="space-between">
      <Text fz={12}>{text}</Text>
      <Badge
        h={17}
        fz={10}
        variant="filled"
        radius={16}
        color="#B42318"
        c="#fff"
      >{`${count}`}</Badge>
    </Flex>
  ) : (
    text
  );
};
