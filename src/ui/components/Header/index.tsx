"use client";

import {
  Burger,
  Divider,
  TextInput,
  Text,
  Indicator,
  Avatar,
  Stack,
  Popover,
  PopoverTarget,
  PopoverDropdown,
  Group,
  Paper,
  Box,
  Center,
  Loader,
  Switch,
  Tooltip,
  Button,
  Menu,
  UnstyledButton,
} from "@mantine/core";
import {
  IconSearch,
  IconBell,
  IconChecks,
  IconAt,
  IconChevronDown,
  IconGift,
  IconHeadset,
  IconLogout,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react";
import ModalComponent from "../Modal";
import RewardsModal from "./RewardsModal";

// Where "Support" in the business menu goes: a placeholder until there's a support page
const SUPPORT_HREF = "https://docs.prunepayments.net/";
import localFont from "next/font/local";
import { Fragment, useEffect, useState } from "react";
import Cookies from "js-cookie";

import AdminAvatar from "@/assets/img/avatar.png";
import styles from "./styles.module.scss";
import User from "@/lib/store/user";
import { checkToken, clearSession } from "@/lib/actions/checkToken";
import axios from "axios";
import Link from "next/link";
import { getInitials } from "@/lib/utils";
import { NotificationRow } from "../NotificationRow";
import { PrimaryBtn, SecondaryBtn } from "../Buttons";
import {
  useAdminNotifications,
  useUserNotifications,
} from "@/lib/hooks/notifications";
import io from "socket.io-client";

import useNotification from "@/lib/hooks/notification";
import { parseError } from "@/lib/actions/auth";
import EmptyTable from "../EmptyTable";
import { NotificationStore } from "@/lib/store/notification";
import { usePathname, useRouter } from "next/navigation";
import { useUserBusinessServices } from "@/lib/hooks/businesses";
import NoticeBanner from "../NoticeBanner";
import { switzer } from "@/ui/fonts";

import { Can } from "@/lib/hooks/privileges";
import BusinessLogo from "@/lib/store/business-logo";
import { fetchBusinessSettings } from "@/lib/api/settings";
export default function Header({
  navOpened = false,
  onToggleNav,
}: {
  navOpened?: boolean;
  onToggleNav?: () => void;
} = {}) {
  const { user, setUser } = User();
  const [opened, setOpened] = useState(false);
  const [processing, setProcessing] = useState(false);
  const { setMeta } = NotificationStore();

  const _stage =
    typeof window !== "undefined"
      ? window.localStorage.getItem("stage")
      : "TEST";
  const [stage, setStage] = useState(_stage ?? "TEST");

  const { loading, notifications, meta, revalidate } = useAdminNotifications({
    status: "unread",
    limit: 4,
  });

  useEffect(() => {
    setMeta(meta);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifications]);

  const { handleInfoForNotification, handleSuccess, handleError } =
    useNotification();

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_AUTH_BASE_URL);

    socket.on(`admin-channel`, (data) => {
      // console.log("I ran here");
      revalidate(4);

      handleInfoForNotification(data.title, data.description);
    });

    return () => {
      socket.disconnect();
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markAllNotificationAsRead = async () => {
    setProcessing(true);
    try {
      await axios.patch(
        `${process.env.NEXT_PUBLIC_SERVER_URL}/admin/notifications/mark-all-as-read`,
        {},
        { headers: { Authorization: `Bearer ${Cookies.get("auth")}` } }
      );

      handleSuccess(
        "Mark All Notifications",
        "All notifications marked as read successfully"
      );
      revalidate();
    } catch (error) {
      handleError(
        "An error occurred while marking all notifications as read",
        parseError(error)
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleSetUser = async () => {
    const { user, success } = await checkToken(true);
    if (success) {
      setUser(user);
    }
  };

  useEffect(() => {
    if (!user) {
      handleSetUser();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const searchIcon = <IconSearch style={{ width: 20, height: 20 }} />;
  return (
    <header className={styles.header}>
      {onToggleNav && (
        <Burger
          opened={navOpened}
          onClick={onToggleNav}
          hiddenFrom="sm"
          size="sm"
          aria-label="Toggle menu"
        />
      )}

      <div className={`${styles.search} ${styles.admin__search} ${switzer.className}`}>
        <TextInput
          placeholder="Search here for businesses, payments, accounts, etc"
          leftSectionPointerEvents="none"
          leftSection={searchIcon}
          classNames={{ wrapper: styles.search__input, input: styles.input }}
        />
      </div>

      <Switch
        color="var(--prune-primary-700)"
        c="var(--prune-primary-700)"
        fz={14}
        fw={500}
        labelPosition="left"
        checked={stage === "LIVE"}
        size="xs"
        tt="capitalize"
        label={`${(stage ?? "test").toLowerCase()} Mode`}
        styles={{
          label: {
            fontSize: 14,
            fontWeight: 500,
            color: "var(--prune-primary-700)",
            whiteSpace: "nowrap",
          },
          thumb: { borderColor: "var(--prune-primary-700)" },
        }}
        onChange={(event) => {
          const newStage = event.currentTarget.checked ? "LIVE" : "TEST";

          setStage(newStage);
          localStorage.setItem("stage", newStage);
          window.location.reload();
        }}
      />

      <div className={styles.notification}>
        <Divider orientation="vertical" h={26} />

        <Can do="notifications.view">
          <Popover
            width={456}
            position="bottom"
            withArrow
            shadow="md"
            styles={{
              dropdown: { padding: 0, maxWidth: "calc(100vw - 32px)" },
            }}
            opened={opened}
            onChange={setOpened}
          >
            <PopoverTarget>
              <Indicator
                inline
                processing={!!meta?.total}
                color={!!meta?.total ? "red" : "transparent"}
                size={15}
                onClick={() => setOpened((o) => !o)}
              >
                <IconBell color="#475467" stroke={1.5} />
              </Indicator>
            </PopoverTarget>
  
            <PopoverDropdown>
              <Group gap={8} mt={20} px={28}>
                <Text fz={14} fw={600} c="var(--prune-text-gray-700)">
                  Notifications
                </Text>
  
                <Avatar
                  color="var(--prune-primary-600)"
                  radius="50%"
                  variant="filled"
                  size={25}
                  styles={{
                    placeholder: { color: "var(--prune-text-gray-800)" },
                  }}
                >
                  {`${meta?.total ?? 0}`}
                </Avatar>
              </Group>
              <Divider color="var(--prune-text-gray-100)" mt={20} />
  
              {loading ? (
                <Center h={215}>
                  <Loader size={50} color="var(--prune-primary-600)" />
                </Center>
              ) : (
                <Fragment>
                  {notifications.length > 0 ? (
                    <Fragment>
                      {notifications.map((notification, index, arr) => (
                        <Box px={28} key={index}>
                          <NotificationRow
                            {...notification}
                            lastRow={arr.length - 1 === index}
                            revalidate={revalidate}
                          />
                        </Box>
                      ))}
                    </Fragment>
                  ) : (
                    <Box mb={20} mt={-40}>
                      <EmptyTable
                        rows={notifications}
                        title="No unread notification yet"
                        text="When there is an unread notification, it will appear here"
                        loading={loading}
                      />
                    </Box>
                  )}
                </Fragment>
              )}
  
              <Paper py={15} bg="#f9f9f9">
                <Group px={28} justify="space-between" gap={24} wrap="nowrap">
                  <Can do="notifications.mark-read">
                    <SecondaryBtn
                      text="Mark all as read"
                      icon={IconChecks}
                      fullWidth
                      action={() => {
                        markAllNotificationAsRead();
                        // setOpened(false)
                      }}
                      loading={processing}
                    />
                  </Can>
  
                  <PrimaryBtn
                    text="View All Notifications"
                    fullWidth
                    link="/admin/notifications"
                    action={() => setOpened(false)}
                  />
                </Group>
              </Paper>
            </PopoverDropdown>
          </Popover>
        </Can>
        <Divider orientation="vertical" h={26} />
      </div>

      <div className={styles.profile}>
        <Avatar size="md" src={AdminAvatar.src} alt="admin avatar" />
        <Text
          fz={14}
          fw={600}
          className={styles.profile__text}
          component={Link}
          href={"/admin/settings"}
        >
          {user?.firstName} {user?.lastName}
        </Text>
      </div>
    </header>
  );
}

export function UserHeader({
  navOpened = false,
  onToggleNav,
}: {
  navOpened?: boolean;
  onToggleNav?: () => void;
} = {}) {
  const { user, setUser } = User();
  const [opened, setOpened] = useState(false);
  const [processing, setProcessing] = useState(false);
  const { setMeta } = NotificationStore();

  const _stage =
    typeof window !== "undefined"
      ? window.localStorage.getItem("stage")
      : "TEST";
  const [stage, setStage] = useState(_stage ?? "TEST");

  const { loading, notifications, meta, revalidate } = useUserNotifications({
    status: "unread",
    limit: 4,
  });
  const { services } = useUserBusinessServices();
  const liveModeService = services.find(
    (s) => s.serviceIdentifier === "LIVE_MODE_SERVICE"
  )?.active;

  useEffect(() => {
    setMeta(meta);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifications]);

  const { handleInfoForNotification, handleSuccess, handleError, handleInfo } =
    useNotification();

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_AUTH_BASE_URL);

    socket.on(`company-${user?.companyId}`, (data) => {
      // console.log("I ran here");
      revalidate(4);

      handleInfoForNotification(data.title, data.description);
    });

    return () => {
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markAllNotificationAsRead = async () => {
    setProcessing(true);
    try {
      await axios.patch(
        `${process.env.NEXT_PUBLIC_SERVER_URL}/notifications/mark-all-as-read`,
        {},
        { headers: { Authorization: `Bearer ${Cookies.get("auth")}` } }
      );

      handleSuccess(
        "Mark All Notifications",
        "All notifications marked as read successfully"
      );
      revalidate();
    } catch (error) {
      handleError(
        "An error occurred while marking all notifications as read",
        parseError(error)
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleSetUser = async () => {
    const { user, success } = await checkToken();
    if (success) {
      setUser(user);
    }
  };

  // fetch /auth/me once per visit: the stored copy may be missing newer
  // fields (tier, privileges) or be out of date after a role change
  useEffect(() => {
    handleSetUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The business, not the person signed in (Figma TOP Nav Bar 16007:180797)
  const businessName = user?.company?.name || user?.businessName || "Your business";
  const company = (user?.company ?? {}) as Record<string, unknown>;
  // Loyalty isn't in the API yet: the chip shows once the business record carries it
  const loyalty = typeof company.loyaltyTier === "string" ? company.loyaltyTier : null;
  // /auth/me → tier: { key: "TIER_1", name: "Tier 1" }
  const tier = user?.tier?.name?.trim() || (user?.tier?.key ? user.tier.key.replace(/_/g, " ").replace(/^\w+/, (w) => w[0] + w.slice(1).toLowerCase()) : null);
  const canInvite = !!user?.privileges?.includes("team.manage");

  // The company logo (GET /v2/settings/business), once per visit; Settings →
  // Business updates it straight away when a logo is uploaded or removed
  const { logoUrl, known: logoKnown, setLogo } = BusinessLogo();
  useEffect(() => {
    if (logoKnown || !user) return;
    let cancelled = false;
    fetchBusinessSettings()
      .then((b) => !cancelled && setLogo(b.logoUrl ?? null))
      .catch(() => {}); // no logo: the initials stay
    return () => {
      cancelled = true;
    };
  }, [logoKnown, user, setLogo]);
  const [logoFailed, setLogoFailed] = useState(false);
  useEffect(() => setLogoFailed(false), [logoUrl]);
  const avatar =
    logoUrl && !logoFailed ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt="" className={styles.businessLogo} onError={() => setLogoFailed(true)} />
    ) : (
      getInitials(businessName) || "B"
    );

  const [menuOpened, setMenuOpened] = useState(false);
  const [rewardsOpened, setRewardsOpened] = useState(false);
  const rewardsEarned = typeof company.rewardsEarned === "string" ? company.rewardsEarned : null;
  const benefits = Array.isArray(company.benefits)
    ? (company.benefits as unknown[]).filter((b): b is string => typeof b === "string")
    : [];
  const [logoutOpened, setLogoutOpened] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const logout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "GET", credentials: "include" });
      Cookies.remove("auth");
      window.location.replace("/auth/login");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <header className={styles.bizHeader}>
        {onToggleNav && (
          <Burger
            opened={navOpened}
            onClick={onToggleNav}
            hiddenFrom="md"
            size="sm"
            aria-label={navOpened ? "Close menu" : "Open menu"}
          />
        )}

        <label className={`${styles.bizSearch} ${switzer.className}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/header/search.svg" width={20} height={20} alt="" aria-hidden="true" />
          <input type="search" placeholder="Search here for payments, accounts, etc" aria-label="Search" />
        </label>

        <div className={styles.bizRight}>
          <Switch
            color="var(--prune-primary-700)"
            checked={stage === "LIVE"}
            size="xs"
            labelPosition="left"
            label={`${(stage ?? "test").toLowerCase()} mode`}
            classNames={{ label: styles.modeLabel }}
            onChange={(event) => {
              if (!liveModeService && event.currentTarget.checked) {
                handleInfo(
                  "Contact Admin",
                  "You cannot toggle to LIVE mode because your Live Mode Service is not enabled. Please contact admin to enable it."
                );
                event.preventDefault();
                event.stopPropagation();
                return;
              }
              const newStage = event.currentTarget.checked ? "LIVE" : "TEST";
              setStage(newStage);
              localStorage.setItem("stage", newStage);
              window.location.reload();
            }}
          />

          <Popover
            width={456}
            position="bottom-end"
            withArrow
            shadow="md"
            styles={{ dropdown: { padding: 0, maxWidth: "calc(100vw - 16px)" } }}
            opened={opened}
            onChange={setOpened}
          >
            <PopoverTarget>
              <UnstyledButton
                className={styles.bell}
                onClick={() => setOpened((o) => !o)}
                aria-label={meta?.total ? `Notifications, ${meta.total} unread` : "Notifications"}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/header/bell.svg" width={20} height={20} alt="" aria-hidden="true" />
                {!!meta?.total && <span className={styles.bellDot} aria-hidden="true" />}
              </UnstyledButton>
            </PopoverTarget>

            <PopoverDropdown>
              <Group gap={8} mt={20} px={28}>
                <Text fz={14} fw={600} c="var(--prune-text-gray-700)">
                  Notifications
                </Text>

                <Avatar
                  color="var(--prune-primary-600)"
                  radius="50%"
                  variant="filled"
                  size={25}
                  styles={{
                    placeholder: { color: "var(--prune-text-gray-800)" },
                  }}
                >
                  {`${meta?.total ?? 0}`}
                </Avatar>
              </Group>
              <Divider color="var(--prune-text-gray-100)" mt={20} />

              {loading ? (
                <Center h={215}>
                  <Loader size={50} color="var(--prune-primary-600)" />
                </Center>
              ) : (
                <Fragment>
                  {notifications.length > 0 ? (
                    <Fragment>
                      {notifications.map((notification, index, arr) => (
                        <Box px={28} key={index}>
                          <NotificationRow
                            {...notification}
                            lastRow={arr.length - 1 === index}
                            revalidate={revalidate}
                            business
                          />
                        </Box>
                      ))}
                    </Fragment>
                  ) : (
                    <Box mb={20} mt={-40}>
                      <EmptyTable
                        rows={notifications}
                        title="No unread notification yet"
                        text="When there is an unread notification, it will appear here"
                        loading={loading}
                      />
                    </Box>
                  )}
                </Fragment>
              )}

              <Paper py={15} bg="#f9f9f9">
                <Group px={28} justify="space-between" gap={24} wrap="nowrap">
                  <SecondaryBtn
                    text="Mark all as read"
                    icon={IconChecks}
                    fullWidth
                    action={() => {
                      markAllNotificationAsRead();
                      // setOpened(false);
                    }}
                    loading={processing}
                  />

                  <PrimaryBtn
                    text="View All Notifications"
                    fullWidth
                    link="/notifications"
                    action={() => setOpened(false)}
                  />
                </Group>
              </Paper>
            </PopoverDropdown>
          </Popover>

          {loyalty && (
            <UnstyledButton className={styles.loyalty} onClick={() => setRewardsOpened(true)}>
              <span className={styles.loyaltyPill}>
                <span className={styles.loyaltyMedal} aria-hidden="true">🥈</span>
                {loyalty} Loyalty
              </span>
            </UnstyledButton>
          )}

          <Menu
            opened={menuOpened}
            onChange={setMenuOpened}
            position="bottom-end"
            width={320}
            radius={8}
            shadow="md"
            withinPortal
            classNames={{ dropdown: styles.bizMenu, item: styles.bizMenuItem, divider: styles.bizMenuDivider }}
          >
            <Menu.Target>
              <UnstyledButton className={styles.business} aria-label={`${businessName} menu`}>
                <span className={styles.businessAvatar} aria-hidden="true">
                  {avatar}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/header/crown.svg" width={22} height={20} alt="" className={styles.crown} />
                </span>
                <span className={styles.businessText}>
                  <span className={styles.businessName}>{businessName}</span>
                  {tier && <span className={styles.tierBadge}>🥇{tier}</span>}
                </span>
                <IconChevronDown size={24} stroke={1.5} color="#344054" className={styles.businessChevron} />
              </UnstyledButton>
            </Menu.Target>

            <Menu.Dropdown>
              <div className={styles.bizMenuHead}>
                <span className={styles.businessAvatar} aria-hidden="true">
                  {avatar}
                </span>
                {/* the logo is uploaded on Settings → Business */}
                <Link href="/settings?tab=business" className={styles.logoBtn} onClick={() => setMenuOpened(false)}>
                  Change business logo
                </Link>
              </div>
              <Menu.Divider />
              <Menu.Item component={Link} href="/settings" leftSection={<IconSettings size={20} stroke={1.5} />}>
                Account settings
              </Menu.Item>
              <Menu.Divider />
              <Menu.Item component={Link} href="/roles" leftSection={<IconUsers size={20} stroke={1.5} />}>
                Team members
              </Menu.Item>
              {canInvite && (
                <Menu.Item component={Link} href="/roles?invite=1" leftSection={<IconAt size={20} stroke={1.5} />}>
                  Invite Member
                </Menu.Item>
              )}
              {loyalty && (
                <>
                  <Menu.Divider />
                  <Menu.Item leftSection={<IconGift size={20} stroke={1.5} />} onClick={() => setRewardsOpened(true)}>
                    Rewards
                  </Menu.Item>
                </>
              )}
              <Menu.Divider />
              <Menu.Item
                component="a"
                href={SUPPORT_HREF}
                target="_blank"
                rel="noreferrer"
                leftSection={<IconHeadset size={20} stroke={1.5} />}
              >
                Support
              </Menu.Item>
              <Menu.Divider />
              <Menu.Item
                className={styles.signOut}
                leftSection={<IconLogout size={20} stroke={1.5} />}
                onClick={() => setLogoutOpened(true)}
              >
                Sign Out
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </div>
      </header>

      {loyalty && (
        <RewardsModal
          opened={rewardsOpened}
          onClose={() => setRewardsOpened(false)}
          tier={loyalty}
          rewardsEarned={rewardsEarned}
          benefits={benefits}
        />
      )}

      <ModalComponent
        action={logout}
        processing={loggingOut}
        opened={logoutOpened}
        close={() => setLogoutOpened(false)}
        title="Confirm Logout"
        text="All unsaved changes will be lost"
        customApproveMessage="Yes, log me out"
        icon={<IconLogout />}
        color="#fafafa"
      />
    </>
  );
}
