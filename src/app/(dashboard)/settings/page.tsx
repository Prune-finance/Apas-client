"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import list from "@/components/beneficiaries/styles/list.module.scss";
import styles from "@/components/settings/styles/account.module.scss";
import BusinessForm from "@/components/settings/forms/BusinessForm";
import ProfileForm from "@/components/settings/forms/ProfileForm";
import Security from "@/components/settings/tabs/security";
import Limits from "@/components/settings/tabs/limits";

// Figma: Business 16473:190494 · My Profile 16473:191614 · Security 16473:191993 · Limits 16473:191011
const TABS = [
  { value: "business", title: "Business" },
  { value: "profile", title: "My Profile" },
  { value: "security", title: "Security" },
  { value: "limits", title: "Limits" },
] as const;

// API Keys & Webhooks (components/settings/tabs/keys) is hidden for now; the
// Pricing Plan tab was removed.

type TabValue = (typeof TABS)[number]["value"];

// the old tab names: Password and Pin are under Security now
const ALIASES: Record<string, { tab: TabValue; open?: "password" | "pin" }> = {
  password: { tab: "security", open: "password" },
  pin: { tab: "security", open: "pin" },
};

function Settings() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const raw = (searchParams.get("tab") ?? "").toLowerCase();
  const alias = ALIASES[raw];
  const tab: TabValue =
    alias?.tab ?? (TABS.some((t) => t.value === raw) ? (raw as TabValue) : "business");

  const select = (value: TabValue) => router.replace(`${pathname}?tab=${value}`, { scroll: false });

  return (
    <div className={list.page}>
      <div className={list.top}>
        <div className={list.titleBlock}>
          <h1>Account Settings</h1>
          <p>Your business details, your own account, and how Prune keeps your team safe.</p>
        </div>
      </div>

      <div className={styles.tabsBar}>
        <div className={styles.tabs} role="tablist" aria-label="Account settings">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              id={`settings-tab-${t.value}`}
              aria-selected={tab === t.value}
              aria-controls="settings-panel"
              className={styles.tab}
              onClick={() => select(t.value)}
            >
              {t.title}
            </button>
          ))}
        </div>
      </div>

      <div id="settings-panel" role="tabpanel" aria-labelledby={`settings-tab-${tab}`}>
        {tab === "business" && <BusinessForm />}
        {tab === "profile" && <ProfileForm />}
        {/* key: a new ?tab=Password / ?tab=Pin link opens its modal again */}
        {tab === "security" && <Security key={raw} open={alias?.open ?? null} />}
        {tab === "limits" && <Limits />}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense>
      <Settings />
    </Suspense>
  );
}
