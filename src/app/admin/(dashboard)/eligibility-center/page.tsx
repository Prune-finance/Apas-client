"use client";

import { Suspense, useState } from "react";
import styles from "@/ui/styles/accounts.module.scss";
import classes from "@/components/admin/eligibility-center/styles/style.module.scss";
import { Box, Flex, Grid, GridCol, Skeleton, TabsPanel, Text, Title } from "@mantine/core";
import {
  IconUsersGroup,
  IconCircleCheck,
  IconClock,
} from "@tabler/icons-react";

import { SearchInput } from "@/ui/components/Inputs";
import { SecondaryBtn } from "@/ui/components/Buttons";
import Filter from "@/ui/components/Filter";
import { switzer } from "@/ui/fonts";
import { useQuestionnairesAdmin, useQuestionnairesStats } from "@/lib/hooks/eligibility-center";

import { useRouter, useSearchParams } from "next/navigation";
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { calculateTotalPages } from "@/lib/utils";
import { FilterSchema, FilterType, FilterValues, Tab } from "@/lib/schema";
import { useForm, zodResolver } from "@mantine/form";
import PaginationComponent from "@/ui/components/Pagination";

import { IconListTree } from "@tabler/icons-react";
import { SelectBox, TextBox } from "@/ui/components/Inputs";
import OnboardedBusinesses from "@/components/admin/businesses/tabs/Onboarded";
import TabsComponent from "@/ui/components/Tabs";
import { PrimaryBtn } from "@/ui/components/Buttons";

import { Can } from "@/lib/hooks/privileges";
import QuestionnaireTable, { statusToStage } from "@/components/admin/eligibility-center/tables/QuestionnaireTable";

// Shown to the admin as readable labels; the enum `value` is what goes to the API
const toLabel = (value: string) =>
  value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());

// Labels that differ from the plain enum wording (matches the "Invited" stage badge)
const STATUS_LABELS: Record<string, string> = {
  ONBOARDING_INVITED: "Invited",
};

const STATUS_OPTIONS = Object.keys(statusToStage).map((value) => ({
  value,
  label: STATUS_LABELS[value] ?? toLabel(value),
}));

const SERVICE_OPTIONS = [
  "VIRTUAL_ACCOUNTS",
  "OPERATIONS_ACCOUNT",
  "PAYOUT",
  "ACCOUNT_LOOKUP",
  "REMITTANCE",
].map((value) => ({ value, label: toLabel(value) }));

function EligibilityCenter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "questionnaire";

  const handleTabChange = (value: string | null) => {
    if (!value) return;
    router.push(`/admin/eligibility-center?tab=${value}`);
  };

  const { stats, loading: statsLoading } = useQuestionnairesStats();

  const InfoCards = [
    {
      title: "Total leads",
      num: stats?.totalLeads,
      icon: IconUsersGroup,
      iconBg: "#D1FAE5",
      iconColor: "#059669",
    },
    {
      title: "Total approved",
      num: stats?.approved,
      icon: IconCircleCheck,
      iconBg: "#D1FAE5",
      iconColor: "#059669",
    },
    {
      title: "Pending",
      num: stats?.pending,
      icon: IconClock,
      iconBg: "#FEF3C7",
      iconColor: "#D97706",
    },
  ];

  return (
    <Box px={20}>
      <Flex justify="space-between" align="flex-start">
        <Box>
          <Title order={2} fw={700}>
            Eligibility Center
          </Title>
          <Text fz={14} c="var(--prune-text-gray-500)" mt={4}>
            View and manage all eligibility profiles on the platform.
          </Text>
        </Box>
        <Can do="eligibility-center.create">
          <PrimaryBtn
            text="Add New Profile"
            link="/admin/eligibility-center/new/business/new"
            fw={600}
            fz={14}
          />
        </Can>
      </Flex>

      {/* Stat cards */}
      <Grid align="stretch" mt={32} mb={24}>
        {InfoCards.map((d, i) => (
          <GridCol span={{ base: 12, xs: 6, md: 4 }} key={i}>
            <Box className={classes.stat__card}>
              <Flex align="flex-start" justify="space-between">
                <div
                  className={classes.icon__wrap}
                  style={{ backgroundColor: d.iconBg }}
                >
                  <d.icon size={20} color={d.iconColor} stroke={1.8} />
                </div>
              </Flex>

              <Box mt={16}>
                <Text fz={13} fw={400} c="var(--prune-text-gray-500)">
                  {d.title}
                </Text>
                {statsLoading ? (
                  <Skeleton w={60} h={32} mt={4} />
                ) : (
                  <Text
                    fz={30}
                    fw={600}
                    c="var(--prune-text-gray-800)"
                    lh={1.2}
                    mt={4}
                  >
                    {d.num ?? 0}
                  </Text>
                )}
              </Box>
            </Box>
          </GridCol>
        ))}
      </Grid>

      {/* Tabs */}
      <Box className={classes.compact__inputs}>
        <TabsComponent
          tabs={eligibilityTabs}
          mt={32}
          value={currentTab}
          onChange={handleTabChange}
        >
          <TabsPanel value="questionnaire">
            <QuestionnaireTab />
          </TabsPanel>

          <TabsPanel value="onboarding">
            {currentTab === "onboarding" && (
              <OnboardedBusinesses
                hideOverview
                filterStretch
                hideStatusFilter
                status="ONBOARDING"
                getDetailHref={(id) =>
                  `/admin/eligibility-center/${id}/business`
                }
              />
            )}
          </TabsPanel>
        </TabsComponent>
      </Box>
    </Box>
  );
}

function QuestionnaireTab() {
  const [active, setActive] = useState(1);
  const [limit, setLimit] = useState<string | null>("10");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 1000);
  const [opened, { toggle }] = useDisclosure(false);
  const [appliedFilters, setAppliedFilters] =
    useState<FilterType>(FilterValues);

  const form = useForm<FilterType>({
    initialValues: FilterValues,
    validate: zodResolver(FilterSchema),
  });

  // The questionnaire API expects dateFrom/dateTo as DD-MM-YYYY (e.g. 18-09-2026)
  const toLocalDateStr = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${day}-${m}-${y}`;
  };

  const activeFilterCount = [
    appliedFilters.country,
    appliedFilters.type,
    appliedFilters.status,
    appliedFilters.createdAt?.[0],
  ].filter(Boolean).length;

  const queryParams = {
    search: debouncedSearch,
    countryCode: appliedFilters.country ?? "",
    service: appliedFilters.type ?? "",
    status: appliedFilters.status ?? "",
    dateFrom: appliedFilters.createdAt?.[0]
      ? toLocalDateStr(appliedFilters.createdAt[0])
      : "",
    dateTo: appliedFilters.createdAt?.[1]
      ? toLocalDateStr(appliedFilters.createdAt[1])
      : "",
    sortBy: "date",
    sortOrder: "desc",
    page: active,
    limit: parseInt(limit ?? "10", 10),
  };

  const { data, meta, loading } = useQuestionnairesAdmin(queryParams);

  return (
    <>
      <Flex
        className={`${styles.container__search__filter} ${switzer.className}`}
        justify="space-between"
        align="center"
        wrap="wrap"
        gap={12}
        mt={24}
      >
        <SearchInput search={search} setSearch={setSearch} />

        <SecondaryBtn
          text="Filter"
          action={toggle}
          icon={IconListTree}
          indicator={activeFilterCount}
          fw={600}
          fz={12}
        />
      </Flex>

      <Filter<FilterType>
        opened={opened}
        toggle={toggle}
        form={form}
        noDate={false}
        customStatusOption={STATUS_OPTIONS}
        stretch
        onApply={(values) => {
          setAppliedFilters(values);
          setActive(1);
        }}
        onClear={() => {
          setAppliedFilters(FilterValues);
          form.reset();
          setActive(1);
        }}
      >
        <TextBox
          placeholder="Country Code (e.g. NG)"
          {...form.getInputProps("country")}
        />
        <SelectBox
          placeholder="Service"
          {...form.getInputProps("type")}
          data={SERVICE_OPTIONS}
        />
      </Filter>

      <QuestionnaireTable data={data} loading={loading} />

      <PaginationComponent
        active={active}
        setActive={setActive}
        setLimit={setLimit}
        limit={limit}
        total={calculateTotalPages(limit, meta?.total)}
      />
    </>
  );
}

const eligibilityTabs: Tab[] = [
  { title: "Questionnaire", value: "questionnaire" },
  { title: "Onboarding", value: "onboarding" },
];

export default function EligibilityCenterSus() {
  return (
    <Suspense>
      <EligibilityCenter />
    </Suspense>
  );
}

