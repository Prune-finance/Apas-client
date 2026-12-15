"use client";

import Breadcrumbs from "@/ui/components/Breadcrumbs";
import { Group, Paper, Title, Text, Drawer } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { useState } from "react";

import { calculateTotalPages } from "@/lib/utils";
import Plan from "@/lib/store/plan";
import PaginationComponent from "@/ui/components/Pagination";
import PlanDrawer from "@/components/admin/pricing-plans/drawers/drawer";

import { PrimaryBtn } from "@/ui/components/Buttons";
import { usePricingPlan } from "@/lib/hooks/pricing-plan";
import dayjs from "dayjs";
import advancedFormat from "dayjs/plugin/advancedFormat";

dayjs.extend(advancedFormat);

import { SearchInput } from "@/ui/components/Inputs";
import { useDebouncedValue } from "@mantine/hooks";

import { Can } from "@/lib/hooks/privileges";
import { usePaginationReset } from "@/lib/hooks/pagination-reset";
import PricingPlansTable from "@/components/admin/pricing-plans/tables/PricingPlansTable";

export default function PricingPlans() {
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 500);
  const [active, setActive] = useState(1);
  const [limit, setLimit] = useState<string | null>("10");

  const queryParams = {
    search: debouncedSearch,
    page: active,
    limit: parseInt(limit ?? "10", 10),
  };

  const { pricingPlan, loading, meta } = usePricingPlan(queryParams);
  usePaginationReset({ queryParams, setActive });

  const { opened, data, close } = Plan();

  return (
    <main>
      <Breadcrumbs
        items={[{ title: "Pricing Plan", href: "/admin/pricing-plans" }]}
      />

      <Paper px={28} py={32} mt={16} radius="xs">
        <Title order={1} fz={24} fw={500}>
          Pricing Plans
        </Title>

        <Group justify="space-between" mt={32} mb={28}>
          <SearchInput search={search} setSearch={setSearch} />

          <Can do="pricing-plans.create">
            <PrimaryBtn
              text="Create New Plan"
              icon={IconPlus}
              link="/admin/pricing-plans/new"
            />
          </Can>
        </Group>

        <PricingPlansTable pricingPlan={pricingPlan} loading={loading} />

        <PaginationComponent
          active={active}
          setActive={setActive}
          setLimit={setLimit}
          limit={limit}
          total={calculateTotalPages(limit, meta?.total)}
        />
      </Paper>

      <Drawer
        opened={opened}
        onClose={close}
        position="right"
        title={
          <Text fz={20} fw={500} pl={20}>
            Plan Details
          </Text>
        }
        padding={0}
        closeButtonProps={{ mr: 20 }}
      >
        <PlanDrawer data={data} />
      </Drawer>
    </main>
  );
}

