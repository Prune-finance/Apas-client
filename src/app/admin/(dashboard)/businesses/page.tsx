"use client";

import { Tab } from "@/lib/schema";
import TabsComponent from "@/ui/components/Tabs";
import { Box, Flex, Text, TabsPanel, Title } from "@mantine/core";
import { Suspense } from "react";
import OnboardedBusinesses from "@/components/admin/businesses/tabs/Onboarded";
// import OnboardingBusinesses from "@/components/admin/businesses/tabs/Onboarding";
import ApiActiveBusinesses from "@/components/admin/businesses/tabs/ApiActive";
import AccountActiveBusinesses from "@/components/admin/businesses/tabs/AccountActive";
import { useRouter, useSearchParams } from "next/navigation";

function Businesses() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "onboarded";

  const handleTabChange = (value: string | null) => {
    if (!value) return;
    router.push(`/admin/businesses?tab=${value}`);
  };

  return (
    <Box px={20}>
      <Flex justify="space-between" align="flex-start">
        <Box>
          <Title order={2} fw={700}>Businesses</Title>
          <Text fz={14} c="var(--prune-text-gray-500)" mt={4}>
            View and manage all businesses on the platform.
          </Text>
        </Box>
      </Flex>

      <TabsComponent
        tabs={tabs}
        mt={32}
        value={currentTab}
        onChange={handleTabChange}
      >
        {[
          OnboardedBusinesses,
          // OnboardingBusinesses,
          ApiActiveBusinesses,
          AccountActiveBusinesses,
        ].map((Component, index) => (
          <TabsPanel value={tabs[index].value} key={index}>
            {currentTab === tabs[index].value && <Component />}
          </TabsPanel>
        ))}
      </TabsComponent>
    </Box>
  );
}

export default function BusinessesSuspense() {
  return (
    <Suspense>
      <Businesses />
    </Suspense>
  );
}

const tabs: Tab[] = [
  { title: "Onboarded", value: "onboarded" },
  // { title: "Onboarding", value: "onboarding" },
  { title: "API Active", value: "api" },
  { title: "Account Active", value: "account" },
];
