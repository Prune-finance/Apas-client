import { DefaultAccount } from "@/lib/hooks/accounts";
import { formatNumber } from "@/lib/utils";
import { inter } from "@/ui/fonts";
import {
  Box,
  Divider,
  Flex,
  Group,
  Modal,
  Paper,
  PinInput,
  Stack,
  Text,
} from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import React, { Dispatch, SetStateAction, useState } from "react";
import { PrimaryBtn } from "../Buttons";
import FileDisplay from "../DocumentViewer";
import { useDisclosure } from "@mantine/hooks";
import useDebtorStore from "@/lib/store/debtor";
import useCurrencySwitchStore from "@/lib/store/currency-switch";

interface PreviewStateProps {
  requestForm?: any;
  companyRequestForm?: any;
  sectionState: string;
  account: DefaultAccount | null;
  closePreview: () => void;
  sendMoneyRequest: (code: string) => Promise<string | undefined>;
  processing: boolean;
}

function PreviewState({
  requestForm,
  account,
  sectionState,
  closePreview,
  sendMoneyRequest,
  companyRequestForm,
  processing,
}: PreviewStateProps) {
  const { debtorRequestForm } = useDebtorStore();
  const [opened, { open, close }] = useDisclosure(false);
  const [fileUrl, setFileUrl] = useState<string>("");
  const { switchCurrency } = useCurrencySwitchStore();
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");

  const submitTransfer = async (event: React.FormEvent) => {
    event.preventDefault();
    if (processing) return;
    if (!/^\d{6}$/.test(code)) {
      setCodeError("Enter the 6-digit authentication code");
      return;
    }
    setCodeError("");
    const error = await sendMoneyRequest(code);
    console.log("sendMoneyRequest error:", error);
    if (error) {
      setCodeError(error);
    } else {
      setCode("");
    }
  };

  const beneficiaryDetails = {
    "First Name": requestForm?.firstName,
    "Last Name": requestForm?.lastName,
    ...(switchCurrency === "GBP"
      ? {
          "Account Number": requestForm?.destinationAccountNumber,
          "Sort Code": requestForm?.destinationSortCode,
        }
      : switchCurrency === "GHS"
      ? {
          [requestForm?.gshTransferType === "MobileMoney"
            ? "Phone Number"
            : "Account Number"]:
            requestForm?.gshTransferType === "MobileMoney"
              ? requestForm?.phoneNumber
              : requestForm?.accountNumber,
        }
      : switchCurrency === "USD"
      ? {
          ...(requestForm?.destinationIBAN && {
              IBAN: requestForm?.destinationIBAN
          }),
          ...(requestForm?.destinationBIC && {
              BIC: requestForm?.destinationBIC
          }),
          ...(requestForm?.accountNumber && {
              "Account Number": requestForm?.accountNumber
          })
        }
      : {
          IBAN: requestForm?.destinationIBAN,
          BIC: requestForm?.destinationBIC,
        }),
    Bank: requestForm?.destinationBank ?? "N/A",
    "Bank Address": requestForm?.bankAddress ?? "N/A",
    Country: requestForm?.destinationCountry ?? "N/A",
    "Supporting document": requestForm?.invoice ? (
      <Text
        fz={12}
        fw={600}
        style={{ cursor: "pointer" }}
        td="underline"
        onClick={() => {
          setFileUrl(requestForm?.invoice);
          open();
        }}
      >
        View
      </Text>
    ) : (
      "N/A"
    ),
    // Amount: requestForm?.amount,
    narration: requestForm?.narration,
  };

  const companyRequestFormDetails = {
    "Company Name": companyRequestForm?.companyName,

    ...(switchCurrency === "GBP"
      ? {
          "Account Number": companyRequestForm?.destinationAccountNumber,
          "Sort Code": companyRequestForm?.destinationSortCode,
        }
      : switchCurrency === "GHS"
      ? {
          [companyRequestForm?.gshTransferType === "MobileMoney"
            ? "Phone Number"
            : "Account Number"]:
            companyRequestForm?.gshTransferType === "MobileMoney"
              ? companyRequestForm?.phoneNumber
              : companyRequestForm?.accountNumber,
        }
      : switchCurrency === "USD"
      ? {
          ...(companyRequestForm?.destinationIBAN && {
              IBAN: companyRequestForm?.destinationIBAN
          }),
          ...(companyRequestForm?.destinationBIC && {
              BIC: companyRequestForm?.destinationBIC
          }),
          ...(companyRequestForm?.accountNumber && {
              "Account Number": companyRequestForm?.accountNumber
          })
        }
      :
      {
          IBAN: companyRequestForm?.destinationIBAN,
          BIC: companyRequestForm?.destinationBIC,
        }),
    Bank: companyRequestForm?.destinationBank,
    "Bank Address": companyRequestForm?.bankAddress,
    // amount: companyRequestForm?.amount,
    "Supporting document": companyRequestForm?.invoice ? (
      <Text
        fz={12}
        fw={600}
        style={{ cursor: "pointer" }}
        td="underline"
        onClick={() => {
          setFileUrl(companyRequestForm?.invoice);
          open();
        }}
      >
        View
      </Text>
    ) : (
      "N/A"
    ),
    narration: companyRequestForm?.narration,
  };

  const selfDebtorDetails = {
    fullName: debtorRequestForm?.fullName,
    address: debtorRequestForm?.address,
    country: debtorRequestForm?.country,
    postCode: debtorRequestForm?.postCode,
    state: debtorRequestForm?.state,
    city: debtorRequestForm?.city,
    ...(debtorRequestForm?.location === "self" ||
    debtorRequestForm.location === "company"
      ? {
          website: debtorRequestForm?.website,
          "Business Reg No": debtorRequestForm?.businessRegNo,
        }
      : {
          "ID Type": debtorRequestForm?.idType,
          "ID Number": debtorRequestForm?.idNumber,
        }),
  };

  return (
    <>
      <Paper px={0} pt={0} pb={10}>
        <Flex
          gap={10}
          align="center"
          justify="space-between"
          w="100%"
          style={{ borderBottom: "1px solid #f9f9f9" }}
        >
          <Flex px={30} align="center" justify="space-between" w="100%" py={10}>
            <Text fz={24} fw={600} c="#1d2939">
              Preview Details
            </Text>

            <Flex
              align="flex-start"
              justify="flex-start"
              w={32}
              h={32}
              style={{ borderRadius: "100%", cursor: "pointer" }}
            >
              <IconX color="#344054" size={16} onClick={processing ? undefined : closePreview} />
            </Flex>
          </Flex>
        </Flex>
        <Box style={{ borderRadius: "4px" }} mt={10} px={30}>
          <Flex
            align="flex-start"
            justify="flex-start"
            direction="column"
            h={"100%"}
          >
            <Text fz={14} fw={500} c="#667085" mb={0}>
              Amount
            </Text>
            <Text fz={32} fw={600} c="#97ad05" mt={0}>
              {sectionState === "Individual"
                ? formatNumber(
                    requestForm?.amount ?? 0,
                    true,
                    switchCurrency ?? "EUR"
                  )
                : formatNumber(
                    companyRequestForm?.amount ?? 0,
                    true,
                    switchCurrency ?? "EUR"
                  )}
            </Text>
          </Flex>

          <Divider my={20} />

          {sectionState === "Individual" ? (
            <Stack gap={24}>
              <Text fz={14} fw={600}>
                Beneficiary Details
              </Text>
              {Object.entries(beneficiaryDetails).map(([key, value]: [string, any]) => (
                <Group justify="space-between" key={key}>
                  <Text fz={12} c="var(--prune-text-gray-500)" tt="capitalize">
                    {key}:
                  </Text>

                  <Text
                    fz={12}
                    c="var(--prune-text-gray-700)"
                    fw={600}
                    tt="capitalize"
                  >
                    {value}
                  </Text>
                </Group>
              ))}

              {debtorRequestForm?.location === "self" ||
              debtorRequestForm?.location === "individual" ||
              debtorRequestForm?.location === "company" ? (
                <>
                  <Text fz={14} fw={600}>
                    Ultimate Debtor Details
                  </Text>

                  {Object.entries(selfDebtorDetails).map(([key, value]) => (
                    <Group justify="space-between" key={key}>
                      <Text
                        fz={12}
                        c="var(--prune-text-gray-500)"
                        tt="capitalize"
                      >
                        {key}:
                      </Text>

                      <Text
                        fz={12}
                        c="var(--prune-text-gray-700)"
                        fw={600}
                        tt="capitalize"
                      >
                        {value}
                      </Text>
                    </Group>
                  ))}
                </>
              ) : null}
            </Stack>
          ) : (
            <Stack gap={24}>
              {Object.entries(companyRequestFormDetails).map(([key, value]: [string, any]) => (
                <Group justify="space-between" key={key}>
                  <Text fz={12} c="var(--prune-text-gray-500)" tt="capitalize">
                    {key}:
                  </Text>

                  <Text
                    fz={12}
                    c="var(--prune-text-gray-700)"
                    fw={600}
                    tt="capitalize"
                  >
                    {value}
                  </Text>
                </Group>
              ))}

              {debtorRequestForm?.location === "self" ||
              debtorRequestForm?.location === "individual" ||
              debtorRequestForm?.location === "company" ? (
                <>
                  <Text fz={14} fw={600}>
                    Ultimate Debtor Details
                  </Text>

                  {Object.entries(selfDebtorDetails).map(([key, value]) => (
                    <Group justify="space-between" key={key}>
                      <Text
                        fz={12}
                        c="var(--prune-text-gray-500)"
                        tt="capitalize"
                      >
                        {key}:
                      </Text>

                      <Text
                        fz={12}
                        c="var(--prune-text-gray-700)"
                        fw={600}
                        tt="capitalize"
                      >
                        {value}
                      </Text>
                    </Group>
                  ))}
                </>
              ) : null}
            </Stack>
          )}
          <Divider my={20} />

          <Box component="form" onSubmit={submitTransfer}>
            <Stack gap={8}>
              <Text size="sm" fw={600}>Two-factor authentication</Text>
              <Text size="sm">
                Enter a fresh six-digit code from your authenticator app to
                authorize this transfer.
              </Text>
              <PinInput
                aria-label="Authentication code"
                oneTimeCode
                type="number"
                length={6}
                value={code}
                onChange={(value) => { setCode(value); setCodeError(""); }}
                error={!!codeError}
                disabled={processing}
              />
              {codeError && <Text size="xs" c="red" role="alert">{codeError}</Text>}
            </Stack>
            <PrimaryBtn
              type="submit"
              loading={processing}
              disabled={processing || !/^\d{6}$/.test(code)}
              text="Authorize & Send Money"
              fw={600}
              w={"100%"}
              h={40}
              mt={16}
            />
          </Box>
        </Box>
      </Paper>

      <Modal
        opened={opened}
        onClose={close}
        size={800}
        centered
        title={
          <Text fz={14} fw={500}>
            Document Preview
          </Text>
        }
      >
        <Box>
          <FileDisplay fileUrl={fileUrl} />
        </Box>
      </Modal>
    </>
  );
}

export default PreviewState;
