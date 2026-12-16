"use client";

import { Text, TableTr, TableTd, Menu, MenuTarget, UnstyledButton, MenuDropdown, MenuItem, rem } from "@mantine/core";
import { IconCopy, IconDotsVertical, IconEdit } from "@tabler/icons-react";
import { TableComponent } from "@/ui/components/Table";
import { formatNumber } from "@/lib/utils";
import Plan from "@/lib/store/plan";
import EmptyTable from "@/ui/components/EmptyTable";
import { PricingPlan } from "@/lib/hooks/pricing-plan";
import dayjs from "dayjs";
import Link from "next/link";
import { useAdminAccess } from "@/lib/hooks/privileges";
import advancedFormat from "dayjs/plugin/advancedFormat";

dayjs.extend(advancedFormat);

/** Pricing plans, with an edit / duplicate menu per plan. */
export default function PricingPlansTable({ pricingPlan, loading }: {
  pricingPlan: PricingPlan[];
  loading: boolean;
}) {
  return (
    <>
      <TableComponent
        head={tableHeaders}
        rows={<RowComponent plans={pricingPlan} />}
        loading={loading}
      />

      <EmptyTable
        rows={pricingPlan}
        loading={loading}
        title="There are no pricing plans"
        text="When a pricing plan is created, it will appear here."
      />
    </>
  );
}

const tableHeaders = [
  "Plan Name",
  "Cycle",
  "Amount",
  "Date Created",
  "Description",
  // "Features",
  "Action",
];

const RowComponent = ({ plans }: { plans: PricingPlan[] }) => {
  const { open, setData } = Plan();

  return plans.map((plan) => (
    <TableTr
      key={plan.id}
      onClick={() => {
        setData(plan);
        open();
      }}
      style={{ cursor: "pointer" }}
    >
      <TableTd>{plan.name}</TableTd>
      <TableTd>{plan.cycle}</TableTd>
      <TableTd>{formatNumber(plan.cost, true, "EUR")}</TableTd>
      <TableTd>{dayjs(plan.createdAt).format("Do MMM, YYYY")}</TableTd>
      <TableTd>
        <Text fz={12} lineClamp={1}>
          {plan.description ? plan.description : "-"}
        </Text>
      </TableTd>
      {/* <TableTd>
          {plan.features.length ? plan.features.join(", ") : "-"}
        </TableTd> */}
      <TableTd onClick={(e) => e.stopPropagation()}>
        <MenuComponent id={plan.id.toString()} />
      </TableTd>
    </TableTr>
  ));
};

const MenuComponent = ({ id }: { id: string }) => {
  const { can } = useAdminAccess();
  // edit needs pricing-plans.edit; duplicating creates a plan
  const menuItems = {
    ...(can("pricing-plans.edit") && {
      edit: <IconEdit style={{ width: rem(14), height: rem(14) }} />,
    }),
    ...(can("pricing-plans.create") && {
      duplicate: <IconCopy style={{ width: rem(14), height: rem(14) }} />,
    }),
  };

  if (!Object.keys(menuItems).length) return null;

  return (
    <Menu shadow="md" width={150}>
      <MenuTarget>
        <UnstyledButton>
          <IconDotsVertical size={17} />
        </UnstyledButton>
      </MenuTarget>

      <MenuDropdown>
        {Object.entries(menuItems).map(([key, item]) => (
          <MenuItem
            key={key}
            component={Link}
            href={`/admin/pricing-plans/${id}/${key}`}
            fz={10}
            c="#667085"
            tt="capitalize"
            leftSection={item}
          >
            {key}
          </MenuItem>
        ))}
      </MenuDropdown>
    </Menu>
  );
};
