"use client";

import { Dispatch, SetStateAction } from "react";
import { Avatar, Box, Group, Modal, ScrollArea, Skeleton, Stack, Text, ThemeIcon } from "@mantine/core";
import { IconArrowRight } from "@tabler/icons-react";

import CountryFlag from "@/ui/components/CountryFlag";
import { BeneficiaryAccountProps } from "@/lib/hooks/accounts";
import { getInitials } from "@/lib/utils";
import { SearchInput } from "../../Inputs";

/** The first saved beneficiaries as avatars; picking one fills the form. */
export function SavedBeneficiaryStrip({
  beneficiaries,
  loading,
  currency,
  onPick,
  onSeeMore,
}: {
  beneficiaries: BeneficiaryAccountProps[] | null | undefined;
  loading: boolean;
  currency: string;
  onPick: (b: BeneficiaryAccountProps) => void;
  onSeeMore: () => void;
}) {
  if (!beneficiaries || beneficiaries.length === 0) return null;
  return (
    <Box mt={10} mb={32}>
      <Text fz={14} fw={500} c="#97AD05">
        Beneficiary
      </Text>

      <Group mt={12} gap={24} wrap="nowrap">
        {loading ? (
          <Group align="center" gap={6}>
            {[1, 2, 3].map((item) => (
              <Skeleton h={48} w={48} radius={100} key={item} />
            ))}
          </Group>
        ) : (
          beneficiaries.slice(0, 5)?.map((data) => (
            <Stack key={data?.id} align="center" gap={6}>
              <Box pos="relative" onClick={() => onPick(data)} style={{ cursor: "pointer" }}>
                <Avatar size={48} variant="light" bg="#F2F4F7">
                  {getInitials(data?.alias)}
                </Avatar>

                <Box pos="absolute" bottom={2} right={-4}>
                  <CountryFlag code={currency} size={16} />
                </Box>
              </Box>
              <Text fz={12} c="var(--prune-text-gray-700)" lineClamp={1}>
                {data?.alias}
              </Text>
            </Stack>
          ))
        )}

        {beneficiaries.length > 6 && (
          <Stack align="center" gap={6} onClick={onSeeMore} style={{ cursor: "pointer" }}>
            <ThemeIcon size={48} radius="xl" variant="light" bg="#FBFEE6">
              <IconArrowRight color="#97AD05" />
            </ThemeIcon>
            <Text fz={12} c="#97AD05">
              See More
            </Text>
          </Stack>
        )}
      </Group>
    </Box>
  );
}

/** Every saved beneficiary for the currency, searchable; picking one fills the form. */
export function BeneficiaryPickerModal({
  opened,
  onClose,
  currency,
  usdTransferType,
  search,
  setSearch,
  beneficiaries,
  onPick,
  nameOf,
}: {
  opened: boolean;
  onClose: () => void;
  currency: string;
  /** USD: "WithinUSA" shows IBAN / BIC, otherwise routing number / account number */
  usdTransferType: string;
  search: string;
  setSearch: Dispatch<SetStateAction<string>>;
  beneficiaries: BeneficiaryAccountProps[] | null | undefined;
  onPick: (b: BeneficiaryAccountProps) => void;
  /** the name shown for each (a person's first and last name, or the company's) */
  nameOf: (b: BeneficiaryAccountProps) => string;
}) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Text fz={18} fw={600}>
          Beneficiary
        </Text>
      }
      centered
      size={500}
    >
      <Group gap={8} mb={12}>
        <CountryFlag code={currency} size={18} />
        <Text fz={14}>{currency}</Text>
      </Group>

      <SearchInput search={search} setSearch={setSearch} w={270} placeholder="Search here......" />

      <ScrollArea h={320} mt={22} scrollbarSize={0}>
        <Stack gap={12}>
          {(beneficiaries || []).map((b) => (
            <Group
              key={b?.id}
              justify="space-between"
              onClick={() => {
                onPick(b);
                onClose();
              }}
              style={{ cursor: "pointer" }}
            >
              <Group gap={16}>
                <Avatar size={36} variant="light" bg="#fbfee6" fz={12} color="#596603">
                  {getInitials(b?.alias)}
                </Avatar>
                <Stack gap={2}>
                  <Text fz={12} fw={500} c="#101828">
                    {nameOf(b)}
                  </Text>
                  <Text fz={12} c="#667085">
                    {currency === "EUR" && `${b?.accountIban} - ${b?.bankName}`}
                    {currency === "GBP" && `${b?.accountNumber ?? ""} - ${b?.bankName}`}
                    {currency === "USD" &&
                      (usdTransferType === "WithinUSA"
                        ? `${b?.accountIban} - ${b?.bankName}`
                        : `${b?.routingNumber ?? ""} - ${b?.accountNumber ?? ""}`)}
                    {currency === "GHS" &&
                      `${b?.accountNumber ?? b?.identifierValue ?? ""} - ${b?.bankName}`}
                  </Text>
                </Stack>
              </Group>
              <Text fz={12} c="#667085">
                {currency === "EUR" && (b?.swiftBic ? `BIC: ${b?.swiftBic}` : "")}
                {currency === "GBP" && (b?.sortCode ? `Sort Code: ${b?.sortCode}` : "")}
                {currency === "USD" &&
                  (usdTransferType === "WithinUSA"
                    ? b?.swiftBic
                      ? `BIC: ${b?.swiftBic}`
                      : ""
                    : b?.routingNumber
                      ? `ABA: ${b?.routingNumber}`
                      : "")}
              </Text>
            </Group>
          ))}
        </Stack>
      </ScrollArea>
    </Modal>
  );
}
