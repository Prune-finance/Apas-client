"use client";

import { Badge, Group, Stack, TableTd, TableTr, Text } from "@mantine/core";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import { QuestionnaireAdminItem } from "@/lib/hooks/eligibility-center";
import dayjs from "dayjs";
import { BadgeComponent } from "@/ui/components/Badge";
import { useRouter } from "next/navigation";
import { STAGE } from "@/lib/utils";
import CountryFlag from "@/ui/components/CountryFlag";
import countries from "@/assets/countries.json";

/** Questionnaire profiles: business, date, country, services and stage. */
export default function QuestionnaireTable({ data, loading }: {
  data: QuestionnaireAdminItem[] | null;
  loading: boolean;
}) {
  return (
    <>
      <TableComponent
        head={tableHeaders}
        rows={<Rows data={data} />}
        loading={loading}
        columnWidths={["28%", "16%", "10%", "30%", "16%"]}
      />

      <EmptyTable
        rows={data || []}
        loading={loading}
        title="There are no profiles"
        text="When a profile is created, it will appear here."
      />
    </>
  );
}

const toCountryCode = (value: string): string => {
  if (!value) return "";
  if (value.length <= 3) return value.toUpperCase();
  const match = countries.find(
    (c) => c.name.toLowerCase() === value.toLowerCase(),
  );
  return match?.code ?? value;
};

export const statusToStage: Record<string, STAGE> = {
  IN_PROGRESS: "In Progress",
  ONBOARDING_INVITED: "Invited",
  SUBMITTED: "Submitted",
  NOT_ELIGIBLE: "REJECTED",
  QUESTIONNAIRE_COMPLETED: "Completed",
};

const tableHeaders = ["Business Name", "Date", "Country", "Services", "Stage"];

const Rows = ({ data }: { data: QuestionnaireAdminItem[] | null }) => {
  const { push } = useRouter();

  return data?.map((row) => {
    const stage = statusToStage[row.status] ?? "PROFILE";
    const countryCode = toCountryCode(row.answers?.countryCode ?? "");

    return (
      <TableTr
        key={row.reference}
        onClick={() => push(`/admin/eligibility-center/${row.reference}`)}
        style={{ cursor: "pointer" }}
      >
        <TableTd>
          <Stack gap={2}>
            <Text
              fw={500}
              fz={14}
              c="var(--prune-text-gray-700)"
              tt="capitalize"
            >
              {row.answers?.legalBusinessName ||
                row.answers?.contactName ||
                "—"}
            </Text>
            {row.contactEmail && (
              <Text fz={12} c="var(--prune-text-gray-500)">
                {row.contactEmail}
              </Text>
            )}
          </Stack>
        </TableTd>
        <TableTd>{dayjs(row.createdAt).format("Do MMMM, YYYY")}</TableTd>
        <TableTd>
          {countryCode ? (
            <Group gap={8} wrap="nowrap">
              <CountryFlag code={countryCode} size={20} />
              <Text fz={14} c="var(--prune-text-gray-700)">
                {countryCode}
              </Text>
            </Group>
          ) : (
            <Text fz={14} c="var(--prune-text-gray-400)">
              —
            </Text>
          )}
        </TableTd>
        <TableTd>
          <Group gap={4} wrap="wrap">
            {row.answers?.services?.length ? (
              row.answers.services.map((s) => (
                <Badge
                  key={s.service}
                  variant="outline"
                  radius="xl"
                  size="xs"
                  fw={500}
                  tt="none"
                  style={{
                    fontFamily: "inherit",
                    fontSize: 11,
                    color: "#3D5200",
                    borderColor: "#C6D97A",
                    backgroundColor: "#F4F8E6",
                    padding: "3px 8px",
                  }}
                >
                  {s.service
                    .replace(/_/g, " ")
                    .toLowerCase()
                    .replace(/\b\w/g, (c) => c.toUpperCase())}
                </Badge>
              ))
            ) : (
              <Text fz={12} c="var(--prune-text-gray-400)">
                —
              </Text>
            )}
          </Group>
        </TableTd>
        <TableTd>
          <BadgeComponent
            stage
            status={stage}
            w="auto"
            h={26}
            px={10}
            fw={500}
            fz={12}
          />
        </TableTd>
      </TableTr>
    );
  });
};
