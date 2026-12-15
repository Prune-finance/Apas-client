import { Paper, Text, Stack, Flex, Skeleton, Badge, SimpleGrid, ThemeIcon } from "@mantine/core";
import { IconCircleFilled, IconReload } from "@tabler/icons-react";
import dayjs from "dayjs";
import advancedFormat from "dayjs/plugin/advancedFormat";
import { formatNumber } from "@/lib/utils";
import { Account, DefaultAccount } from "@/lib/hooks/accounts";
import type { Meta } from "./SingleAccountBody";
import styles from "./styles.module.scss";
import { useState } from "react";
import axios from "axios";
import useNotification from "@/lib/hooks/notification";
import { parseError } from "@/lib/actions/auth";
import { PrimaryBtn } from "../Buttons";
import { BusinessData } from "@/lib/hooks/businesses";
import createAxiosInstance from "@/lib/axios";

dayjs.extend(advancedFormat);

interface AccountInfoProps {
  loading: boolean;
  loadingTrx: boolean;
  account: Account | DefaultAccount | null;
  payout?: boolean;
  main?: boolean;
  trxMeta: Meta | null;
  isUser?: boolean;
  revalidate?: () => Promise<void>;
  business: BusinessData | null;
  currencyType?: string;
}

export const AccountInfo = ({
  loading,
  loadingTrx,
  account,
  payout,
  main,
  trxMeta,
  isUser,
  revalidate,
  business,
  currencyType,
}: AccountInfoProps) => {
  const [processing, setProcessing] = useState(false);
  const { handleError } = useNotification();
  const axios = createAxiosInstance("accounts");
  const _info = {
    "Date Created": dayjs(account?.createdAt).format("Do MMMM, YYYY"),
    "Last Activity": dayjs(business?.lastLogIn ?? business?.lastLogin).format(
      "Do MMMM, YYYY"
    ),
    "No. of Transaction": trxMeta?.total ?? 0,
    Currency: currencyType ?? "EUR",
  };

  const accountType = payout
    ? "Payout Account"
    : main
    ? "Main Account"
    : "Issued Account";

  /**
   * @description - Reload the account balance for business only
   * @returns {Promise<void>} - A promise that resolves to void
   */

  const handleReload = async (): Promise<void> => {
    setProcessing(true);
    try {
      await axios.get(
        currencyType
          ? `/accounts/${
              account?.accountNumber ?? account?.walletId
            }/balance/dashboard?currency=${currencyType}`
          : `/accounts/${account?.accountNumber}/balance/dashboard`
      );
      revalidate && (await revalidate());
    } catch (error) {
      handleError("An error occurred", parseError(error));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <SimpleGrid cols={{ base: 1, md: 2 }}>
      <Paper
        withBorder
        p={16}
        radius={4}
        styles={{ root: { border: "1px solid #eef0f2" } }}
      >
        <Flex justify="space-between" wrap="wrap" gap={12}>
          <Stack gap={8}>
            <Text fz={12} fw={400} c="var(--prune-text-gray-400)">
              Account Balance
            </Text>

            {!loading || !loadingTrx ? (
              <Text fz={24} fw={600} c="var(--prune-text-gray-800)" mt={8}>
                {formatNumber(
                  account?.accountBalance ?? 0,
                  true,
                  currencyType ?? "EUR"
                )}
              </Text>
            ) : (
              <Skeleton w={100} h={30} />
            )}

            {!loading && isUser && (
              <PrimaryBtn
                text="Refresh Balance"
                color="var(--prune-primary-600)"
                c="var(--prune-primary-900)"
                loading={processing}
                action={handleReload}
                variant="light"
                fz={12}
                fw={600}
                radius="xl"
                leftSection={
                  <ThemeIcon
                    variant="transparent"
                    color="var(--prune-primary-700)"
                    size={20}
                  >
                    <IconReload stroke={2} />
                  </ThemeIcon>
                }
                td="underline"
              />
            )}
          </Stack>

          <Stack gap={2}>
            <Text fz={12} fw={400} c="var(--prune-text-gray-400)">
              Account Type
            </Text>
            {!loading || !loadingTrx ? (
              <Badge
                variant="light"
                color="var(--prune-primary-600)"
                c="var(--prune-text-gray-800)"
                // p="6px 8px"
                // py={18}
                px={8}
                h={30}
                leftSection={
                  <ThemeIcon
                    variant="transparent"
                    color="var(--prune-primary-700)"
                    size={16}
                  >
                    <IconCircleFilled />
                  </ThemeIcon>
                }
                fw={600}
                fz={12}
                tt="capitalize"
              >
                {/* {payout
                  ? "Payout Account"
                  : getUserType(
                      account?.type as "USER" | "CORPORATE"
                    ).toLowerCase()} */}
                {accountType}
              </Badge>
            ) : (
              <Skeleton w={100} h={10} />
            )}
          </Stack>
        </Flex>
      </Paper>

      <SimpleGrid cols={{ base: 1, md: 2 }}>
        {Object.entries(_info).map(([key, value]) => (
          <Paper
            key={key}
            withBorder
            p={12}
            radius={4}
            styles={{ root: { border: "1px solid #eef0f2" } }}
          >
            <Stack gap={2}>
              <Text fz={12} fw={400} c="var(--prune-text-gray-400)">
                {key}
              </Text>
              {!loading || !loadingTrx ? (
                <Text fz={14} fw={600} c="var(--prune-text-gray-800)">
                  {value}
                </Text>
              ) : (
                <Skeleton w={100} h={10} />
              )}
            </Stack>
          </Paper>
        ))}
      </SimpleGrid>
    </SimpleGrid>
  );
};
