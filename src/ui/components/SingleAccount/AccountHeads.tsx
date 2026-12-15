import { Text, Button, Stack, Flex, Skeleton, Group, Avatar, Switch } from "@mantine/core";
import { IconExclamationCircle, IconRosetteDiscountCheckFilled, IconShieldCheck } from "@tabler/icons-react";
import { getInitials } from "@/lib/utils";
import { Account, DefaultAccount } from "@/lib/hooks/accounts";
import styles from "./styles.module.scss";
import { useEffect, useState } from "react";
import { BadgeComponent } from "../Badge";
import { useDisclosure } from "@mantine/hooks";
import axios from "axios";
import useNotification from "@/lib/hooks/notification";
import { parseError } from "@/lib/actions/auth";
import OriginalModalComponent from "../Modal";
import { PrimaryBtn, SecondaryBtn } from "../Buttons";
import { BusinessData } from "@/lib/hooks/businesses";
import createAxiosInstance from "@/lib/axios";
import { SendMoney } from "./(tabs)/SendMoney";
import User from "@/lib/store/user";
import { useHasPermission } from "@/lib/hooks/checkPermission";
import useCurrencySwitchStore from "@/lib/store/currency-switch";
import { Can } from "@/lib/hooks/privileges";

interface IssuedAccountHeadProps {
  loading: boolean;
  account: Account | null;
  open: () => void;
  openFreeze?: () => void;
  admin?: boolean;
  payout?: boolean;
}

export const IssuedAccountHead = ({
  loading,
  account,
  open,
  openFreeze,
  admin,
}: IssuedAccountHeadProps) => {
  return (
    <Flex
      justify="space-between"
      align="center"
      className={styles.main__header} wrap="wrap" gap={12}>
      <Group gap={12} align="center">
        {!loading ? (
          <Avatar variant="filled" size="lg" color="var(--prune-primary-700)">
            {getInitials(
              `${account?.firstName ?? ""} ${account?.lastName ?? ""}`
            )}
          </Avatar>
        ) : (
          <Skeleton circle h={50} w={50} />
        )}

        <Stack gap={2}>
          {!loading ? (
            <Text fz={24} className={styles.main__header__text} m={0} p={0}>
              {account?.accountName}
            </Text>
          ) : (
            <Skeleton h={10} w={100} />
          )}

          {!loading ? (
            <Text
              fz={10}
              fw={400}
              className={styles.main__header__text}
              m={0}
              p={0}
            >
              {account?.accountNumber ?? ""}
            </Text>
          ) : (
            <Skeleton h={10} w={50} />
          )}
        </Stack>

        {!loading ? (
          <BadgeComponent status={account?.status ?? ""} active />
        ) : (
          <Skeleton w={60} h={10} />
        )}
      </Group>

      <Flex gap={10} wrap="wrap">
        {!admin ? (
          <PrimaryBtn text="Debit Account" fw={600} action={open} />
        ) : (
          <Can do="accounts.freeze">
            <SecondaryBtn
              action={() => {
                if (account?.status === "FROZEN") return open();
                openFreeze && openFreeze();
              }}
              loading={loading}
              loaderProps={{ type: "dots" }}
              text={
                account?.status === "FROZEN"
                  ? "Unfreeze Account"
                  : "Freeze Account"
              }
            />
          </Can>
        )}
      </Flex>
    </Flex>
  );
};

interface DefaultAccountHeadProps
  extends Omit<IssuedAccountHeadProps, "account"> {
  account: DefaultAccount | null;
  business: BusinessData | null;
  loadingBiz: boolean;
  revalidate?: () => void;
  currencyType?: "GBP" | "GHS" | "EUR" | "NGN" | "USD";
}

export const DefaultAccountHead = ({
  loading,
  currencyType,
  account,
  open,
  payout,
  business,
  loadingBiz,
  admin,
  revalidate,
}: DefaultAccountHeadProps) => {
  const [opened, { open: openMoney, close: closeMoney }] = useDisclosure(false);
  const [openedTrust, { open: openTrust, close: closeTrust }] =
    useDisclosure(false);
  const { handleError, handleSuccess } = useNotification();
  const [processingTrust, setProcessingTrust] = useState(false);
  const isInitiator = useHasPermission("INITIATOR");
  const canSendMoney =
    useHasPermission("Transaction Initiation") || isInitiator;

  const { user } = User();

  const { setSwitchCurrency } = useCurrencySwitchStore();

  const axios = createAxiosInstance("payouts");

  const handleAccountTrust = async () => {
    if (!account) return;
    setProcessingTrust(true);
    try {
      await axios.patch(`/admin/payout/account/${account?.id}/trust`, {
        isTrusted: account?.isTrusted ? false : true,
      });
      revalidate && revalidate();
      handleSuccess(
        "Action Completed",
        `Payout account is ${account.isTrusted ? "untrusted" : "trusted"}`
      );
      closeTrust();
    } catch (error) {
      handleError("An error occurred", parseError(error));
    } finally {
      setProcessingTrust(false);
    }
  };

  useEffect(() => {
    setSwitchCurrency(currencyType ?? "EUR");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Flex
        justify="space-between"
        align="center"
        className={styles.main__header} wrap="wrap" gap={12}>
        <Group gap={12} align="center">
          {!loading ? (
            <Avatar size="lg" color="var(--prune-primary-700)" variant="filled">
              {getInitials(account?.accountName ?? "")}
            </Avatar>
          ) : (
            <Skeleton circle h={50} w={50} />
          )}

          <Stack gap={2}>
            {!loading ? (
              <Group gap={5}>
                <Text fz={24} className={styles.main__header__text} m={0} p={0}>
                  {account?.accountName}
                </Text>

                {account?.isTrusted && (
                  <IconRosetteDiscountCheckFilled
                    size={25}
                    color="var(--prune-primary-700)"
                  />
                )}
              </Group>
            ) : (
              <Skeleton h={10} w={100} />
            )}

            {!loadingBiz ? (
              <Text
                fz={10}
                fw={400}
                className={styles.main__header__text}
                m={0}
                p={0}
              >
                {business?.contactEmail ?? ""}
              </Text>
            ) : (
              <Skeleton h={10} w={50} />
            )}
          </Stack>

          {!loading ? (
            <BadgeComponent status={account?.status ?? ""} active />
          ) : (
            <Skeleton w={60} h={10} />
          )}
        </Group>

        <Flex gap={10} wrap="wrap">
          {!payout && !admin && (
            <PrimaryBtn
              text="Send Money"
              fw={600}
              action={openMoney}
              display={canSendMoney ? "block" : "none"}
              // display={user?.role === "INITIATOR" ? "block" : "none"}
            />
          )}
          {/* {!payout && <SecondaryBtn text="Freeze Account" fw={600} />} */}
          {payout && admin && (
            <Button
              onClick={openTrust}
              color="#f6f6f6"
              c="var(--prune-text-gray-700)"
              fz={12}
              fw={600}
              h={32}
              radius={4}
            >
              <Switch
                label={`${account?.isTrusted ? "Untrust" : "Trust"} this User`}
                checked={account?.isTrusted}
                onChange={(e) => {
                  openTrust();
                }}
                labelPosition="left"
                fz={12}
                size="xs"
                color="var(--prune-success-500)"
              />
            </Button>
          )}
        </Flex>
      </Flex>

      <OriginalModalComponent
        opened={openedTrust}
        close={closeTrust}
        title={`${account?.isTrusted ? "Untrust" : "Trust"} This User?`}
        text={`${
          account?.isTrusted
            ? "By untrusting this business, you're revoking their ability to automatically disburse funds from their Payout accounts."
            : "By trusting this business, you're granting them the ability to automatically disburse funds from their Payout accounts."
        }`}
        action={handleAccountTrust}
        customApproveMessage="Yes, Proceed"
        icon={
          account?.isTrusted ? (
            <IconExclamationCircle color="#C6A700" />
          ) : (
            <IconShieldCheck color="#12B76A" />
          )
        }
        processing={processingTrust}
        color={account?.isTrusted ? "#F9F6E6" : "#ECFDF3"}
      />

      {!payout && (
        <SendMoney
          opened={opened}
          closeMoney={closeMoney}
          openSendMoney={openMoney}
        />
      )}
    </>
  );
};
