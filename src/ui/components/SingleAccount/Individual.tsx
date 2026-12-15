"use client";

import { Dispatch, forwardRef, SetStateAction, useEffect, useMemo, useState } from "react";

import styles from "./sendMoney.module.scss";

import { Flex, Text, Box, TabsPanel, ScrollArea, Skeleton } from "@mantine/core";
import { TextInput, Select } from "@mantine/core";
import { useForm, zodResolver } from "@mantine/form";
import { PrimaryBtn } from "../Buttons";
import {
  BeneficiaryAccountProps,
  DefaultAccount,
  useSendMoneyBeneficiary,
  useUserListOfBanks,
  validateAccount,
  validateAccountGBP,
} from "@/lib/hooks/accounts";
// import { countries } from "@/lib/static";

import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { sendMoneyIndividualValidate } from "@/lib/schema";
import { removeWhitespace } from "@/lib/utils";
import countries from "@/assets/countries.json";
import TransactionProcessingTimes from "./TransactionProcessingTimes";
import useCurrencySwitchStore from "@/lib/store/currency-switch";
import TransactionProcessTimeGBP from "./TransactionProcessTimeGBP";

import SelectTypeOfTransfer from "@/components/accounts/SelectTypeOfTransfer";
import useTransferCurrencySwitchStore from "@/lib/store/transfer-currency-type";
import USDSelectTypeOfTransfer from "@/components/accounts/USDSelectTypeOfTransfer";
import USDuseTransferCurrencySwitchStore from "@/lib/store/usd-transfer-currency-type";

import SaveBeneficiaryToggle from "./SaveBeneficiaryToggle";
import { sendMoneyIndividualRequest } from "./forms/individualRequest";
import {
  AmountField,
  BICField,
  DropzoneOptional,
  IBANAccountNumberField,
  NameFields,
  NarrationField,
} from "./forms/IndividualFields";
import { OnBehalfChoice, ValidationBadge } from "./forms/TransferExtras";
import { BeneficiaryPickerModal, SavedBeneficiaryStrip } from "./forms/BeneficiaryPicker";
interface IndividualProps {
  account: DefaultAccount | null;
  close: () => void;
  openPreview: () => void;
  setRequestForm: any;
  setSectionState: any;
  validated: boolean | null;
  setValidated: Dispatch<SetStateAction<boolean | null>>;
  showBadge: boolean;
  setShowBadge: Dispatch<SetStateAction<boolean>>;
  openDebtor: () => void;
  paymentType: string;
  setPaymentType: Dispatch<SetStateAction<string>>;
}

export { sendMoneyIndividualRequest } from "./forms/individualRequest";

const Individual = forwardRef<HTMLDivElement, IndividualProps>(
  function Individual(
    {
      account,
      close,
      openPreview,
      setRequestForm,
      setSectionState,
      validated,
      setValidated,
      setShowBadge,
      showBadge,
      openDebtor,
      paymentType,
      setPaymentType,
    },
    ref
  ) {
    const { banks, loading } = useUserListOfBanks();
    const [switchStatus, setSwitchStatus] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [disableBank, setDisableBank] = useState(false);
    const [disableAddress, setDisableAddress] = useState(false);
    const [disableCountry, setDisableCountry] = useState(false);
    const { switchCurrency } = useCurrencySwitchStore();
    const [search, setSearch] = useState("");
    const {
      transferCurrency: switchCurrencyOutsideUS,
      setTransferCurrency: setSwitchCurrencyOutsideUS,
    } = USDuseTransferCurrencySwitchStore();
    const { transferCurrency, setTransferCurrency } =
      useTransferCurrencySwitchStore();
    const [
      beneficiaryModalOpened,
      { open: openBeneficiaryModal, close: closeBeneficiaryModal },
    ] = useDisclosure(false);

    const form = useForm({
      initialValues: {
        ...sendMoneyIndividualRequest,
      },
      validate: zodResolver(sendMoneyIndividualValidate),
    });
    console.log(form.values);

    const { beneficiaryAccount, loading: beneficiaryAccountLoading } =
      useSendMoneyBeneficiary(search, switchCurrency, "INDIVIDUAL");

    useEffect(() => {
      form.setFieldValue("currency", switchCurrency);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [switchCurrency]);

    useEffect(() => {
      if (form.values.currency === "GHS") {
        form.setFieldValue("gshTransferType", transferCurrency);
      } else {
        form.setFieldValue("gshTransferType", "");
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [transferCurrency, form.values.currency]);

    useEffect(() => {
      if (form.values.currency === "USD") {
        form.setFieldValue("usdTransferType", switchCurrencyOutsideUS);
      } else {
        form.setFieldValue("usdTransferType", "");
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [switchCurrencyOutsideUS, form.values.currency]);

    const [{ bic, iban }] = useDebouncedValue(
      { iban: form.values.destinationIBAN, bic: form.values.destinationBIC },
      2000
    );

    const [{ accountNumber, sortCode }] = useDebouncedValue(
      {
        accountNumber: form.values.destinationAccountNumber,
        sortCode: form.values.destinationSortCode,
      },
      2000
    );

    const handleIbanValidation = async () => {
      setProcessing(true);
      setValidated(null);
      setDisableAddress(false);
      setDisableBank(false);
      setDisableCountry(false);
      setShowBadge(true);
      try {
        const data = await validateAccount({
          iban: removeWhitespace(iban ?? accountNumber),
          bic: removeWhitespace(bic ?? sortCode),
        });

        if (data) {
          form.setValues({
            bankAddress: data.address || data.city,
            destinationBank: data.bankName,
            destinationCountry: data.country,
          });

          setValidated(true);
          if (data.address || data.city) setDisableAddress(true);
          if (data.bankName) setDisableBank(true);
          if (data.country) setDisableCountry(true);
        } else {
          setValidated(false);
          if (ref && typeof ref !== "function" && ref.current) {
            ref.current.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }
        }
      } finally {
        setProcessing(false);
      }
    };

    const handleIbanValidationGBP = async () => {
      setProcessing(true);
      setValidated(null);
      setDisableAddress(false);
      setDisableBank(false);
      setDisableCountry(false);
      setShowBadge(true);

      try {
        const data = await validateAccountGBP({
          accountNumber: removeWhitespace(accountNumber),
          sortCode: removeWhitespace(sortCode),
        });

        if (data) {
          form.setValues({
            bankAddress: data.bankAddress || data.city,
            destinationBank: data.bankName,
            // destinationCountry: data.bankTown,
          });

          setValidated(true);
          if (data.bankAddress || data.city) setDisableAddress(true);
          if (data.bankName) setDisableBank(true);
          // if (data.bankTown) setDisableCountry(true);
        } else {
          setValidated(false);
          if (ref && typeof ref !== "function" && ref.current) {
            ref.current.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }
        }
      } finally {
        setProcessing(false);
      }
    };

    useEffect(() => {
      if (iban && bic) {
        handleIbanValidation();
      }

      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bic, iban]);

    useEffect(() => {
      if (accountNumber && sortCode) {
        handleIbanValidationGBP();
      }

      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [accountNumber, sortCode]);

    useEffect(() => {
      if (form.values.currency === "USD" ) {
        if (form.values.accountNumber || iban) {
          form.setFieldError("destinationIBAN", undefined);
          form.setFieldError("accountNumber", undefined);
        }
      }
    }, [form.values.accountNumber, iban]);

    const handleDebtorState = () => {
      // const { hasErrors } = form.validate();
      // if (hasErrors) return;

      const result = sendMoneyIndividualValidate.safeParse(form.values);

      if (!result.success) {
        const errors = result.error.flatten().fieldErrors;
        Object.entries(errors).forEach(([field, messages]) => {
          if (messages?.[0]) {
            console.log(messages);
            form.setFieldError(field, messages[0]);
          }
        });
        return;
      }

      if (!account?.accountBalance || account?.accountBalance === 0)
        return form.setFieldError(
          "amount",
          `Insufficient funds: The amount entered exceeds your balance`
        );

      if (
        account?.accountBalance &&
        account?.accountBalance < Number(form.values.amount)
      )
        return form.setFieldError(
          "amount",
          `Insufficient funds: The amount entered exceeds your balance`
        );
      // close();
      setRequestForm(form.values);
      setSectionState("Individual");
      openDebtor();
    };

    useEffect(() => {
      if (form.values.destinationCountry == null) {
        form.setValues({
          destinationCountry: "",
        });
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.values.destinationCountry, validated, ref]);

    const memorizedData = useMemo(() => {
      if (!banks || !Array.isArray(banks)) return [];
      const seen = new Set<string>();
      return banks
        .filter((item) => transferCurrency === item?.payoutType)
        .reduce<{ label: string; value: string }[]>((acc, item) => {
          const name = item?.bankName || "";
          if (name && !seen.has(name)) {
            seen.add(name);
            acc.push({ label: name, value: name });
          }
          return acc;
        }, []);
    }, [banks, transferCurrency]);

    useEffect(() => {
      if (form.values.destinationCountry == null) {
        form.setValues({
          destinationCountry: "",
        });
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.values.destinationCountry, validated, ref]);

    useEffect(() => {
      if (switchStatus) {
        form.setFieldValue("destinationBIC", "");
        form.setFieldValue("destinationIBAN", "");
        form.setFieldValue("accountNumber", "");
        form.setFieldValue("routingNumber", "");
        setSwitchStatus(false);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [switchCurrencyOutsideUS]);

    useEffect(() => {
      if (switchStatus) {
        if (switchCurrency === "GHS") {
          form.setFieldValue("destinationBank", null as any);
        } else {
          form.setFieldValue("destinationBank", "");
        }
        form.setFieldValue("beneficiaryBankCode", "");
        form.setFieldValue("accountNumber", "");
        form.setFieldValue("phoneNumber", "");
        setSwitchStatus(false);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [transferCurrency]);

    useEffect(() => {
      form.setFieldValue("currency", switchCurrency);
      setValidated(null);
      setShowBadge(false);
      setDisableBank(false);
      setDisableAddress(false);
      setDisableCountry(false);

      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [switchCurrency]);

    const handlePopulateForm = (data: BeneficiaryAccountProps) => {
      setProcessing(false);
      setValidated(null);
      setDisableAddress(false);
      setDisableBank(false);
      setDisableCountry(false);
      setShowBadge(false);
      form.setFieldValue("firstName", data.firstName || "");
      form.setFieldValue("lastName", data.lastName || "");
      form.setFieldValue("destinationBank", data.bankName || "");

      if (switchCurrency === "EUR") {
        form.setFieldValue("destinationIBAN", data.accountIban || "");
        form.setFieldValue("destinationBIC", data.swiftBic || "");
      } else if (switchCurrency === "GBP") {
        form.setFieldValue(
          "destinationAccountNumber",
          data.accountNumber || ""
        );
        form.setFieldValue("destinationSortCode", data.sortCode || "");
      } else if (switchCurrency === "USD") {
        if (data?.accountIban && data?.swiftBic) {
          setSwitchCurrencyOutsideUS("WithinUSA");
          form.setFieldValue("destinationIBAN", data.accountIban || "");
          form.setFieldValue("destinationBIC", data.swiftBic || "");
        } else {
          setSwitchCurrencyOutsideUS("OutsideUSA");
          form.setFieldValue("routingNumber", data.routingNumber || "");
          form.setFieldValue("accountNumber", data.accountNumber || "");
        }
      } else if (switchCurrency === "GHS") {
        const operator = (data.mobileOperator || "").toLowerCase();
        const isBank =
          operator.includes("bank") ||
          (!!data.bankName && !data.mobileOperator);

        if (isBank) {
          setTransferCurrency("BankTransfer");
          const bankName = data.bankName || data.mobileOperator || "";
          const acct = data.accountNumber || data.identifierValue || "";
          if (!bankName || !acct) {
            form.setFieldValue("destinationBank", null as any);
            form.setFieldValue("accountNumber", "");
            form.setFieldValue("beneficiaryBankCode", "");
            form.setFieldValue("phoneNumber", "");
            return;
          }
          form.setFieldValue("destinationBank", bankName);
          form.setFieldValue("accountNumber", acct);
          let code = "";
          if (banks && Array.isArray(banks)) {
            const selectedBank = banks.find(
              (bank) =>
                bank.bankName === bankName && bank.payoutType === "BankTransfer"
            );
            if (selectedBank) {
              code = selectedBank.bankCode;
            }
          }
          form.setFieldValue("beneficiaryBankCode", code);
          form.setFieldValue("phoneNumber", "");
        } else {
          setTransferCurrency("MobileMoney");
          const providerName = data?.mobileOperator || "";
          const wallet = data.walletId || "";
          if (!providerName || !wallet) {
            form.setFieldValue("destinationBank", null as any);
            form.setFieldValue("phoneNumber", "");
            form.setFieldValue("beneficiaryBankCode", "");
            form.setFieldValue("accountNumber", "");
            return;
          }
          form.setFieldValue("destinationBank", providerName);
          form.setFieldValue("phoneNumber", wallet);
          let code = "";
          if (banks && Array.isArray(banks)) {
            const selectedProvider = banks.find(
              (bank) =>
                bank.bankName === providerName &&
                bank.payoutType === "MobileMoney"
            );
            if (selectedProvider) {
              code = selectedProvider.bankCode;
            }
          }
          form.setFieldValue("beneficiaryBankCode", code);
          form.setFieldValue("accountNumber", "");
        }
      }
    };

    return (
      <>
        <TabsPanel value="To Individual">
          <Box mt={20}>
            <ScrollArea
              h={validated ? "calc(100dvh - 500px)" : "100%"}
              scrollbarSize={3}
            >
              <SavedBeneficiaryStrip
                beneficiaries={beneficiaryAccount}
                loading={beneficiaryAccountLoading}
                currency={switchCurrency}
                onPick={handlePopulateForm}
                onSeeMore={openBeneficiaryModal}
              />

              {switchCurrency === "GHS" ? (
                <>
                  <SelectTypeOfTransfer setSwitchStatus={setSwitchStatus} />

                  {loading ? (
                    <Skeleton h={50} w={"100%"} />
                  ) : (
                    <Flex gap={20} wrap="wrap">
                      <Select
                        searchable
                        label={
                          <Text fz={14} c="#667085">
                            {transferCurrency === "BankTransfer"
                              ? "Bank"
                              : "Provider"}
                            <span style={{ color: "red" }}>*</span>
                          </Text>
                        }
                        classNames={{
                          input: styles.input,
                          label: styles.label,
                        }}
                        flex={1}
                        data={memorizedData}
                        placeholder={
                          transferCurrency === "BankTransfer"
                            ? "Select Bank"
                            : "Select Provider"
                        }
                        {...form.getInputProps("destinationBank")}
                        value={form.values.destinationBank || null}
                        onChange={(value) => {
                          if (!value) {
                            form.setFieldValue("destinationBank", null as any);
                            form.setFieldValue("beneficiaryBankCode", "");
                            form.setFieldValue("accountNumber", "");
                            form.setFieldValue("phoneNumber", "");
                            return;
                          }
                          form.setFieldValue("destinationBank", value);
                          let code = "";
                          if (banks && Array.isArray(banks)) {
                            const selectedBank = banks.find(
                              (bank) =>
                                bank.bankName === value &&
                                transferCurrency === bank.payoutType
                            );
                            if (selectedBank) {
                              code = selectedBank.bankCode;
                            }
                          }
                          form.setFieldValue("beneficiaryBankCode", code);
                          form.setFieldValue("accountNumber", "");
                          form.setFieldValue("phoneNumber", "");
                        }}
                        errorProps={{ fz: 12 }}
                      />
                    </Flex>
                  )}

                  <Flex gap={20} mt={24}>
                    {transferCurrency === "BankTransfer" ? (
                      <TextInput
                        classNames={{
                          input: styles.input,
                          label: styles.label,
                        }}
                        flex={1}
                        size="lg"
                        type="number"
                        minLength={10}
                        maxLength={16}
                        label={
                          <Text fz={14} c="#667085">
                            Account Number{" "}
                            <span style={{ color: "red" }}>*</span>
                          </Text>
                        }
                        placeholder="Enter account number"
                        {...form.getInputProps("accountNumber")}
                        errorProps={{ fz: 12 }}
                      />
                    ) : (
                      <TextInput
                        type="number"
                        minLength={10}
                        maxLength={13}
                        classNames={{
                          input: styles.input,
                          label: styles.label,
                        }}
                        flex={1}
                        size="lg"
                        label={
                          <Text fz={14} c="#667085">
                            Phone Number <span style={{ color: "red" }}>*</span>
                          </Text>
                        }
                        placeholder="Enter phone number (e.g. 233XXXXXXXXX)"
                        {...form.getInputProps("phoneNumber")}
                        errorProps={{ fz: 12 }}
                      />
                    )}
                  </Flex>

                  <NameFields mt={24} form={form} />

                  <AmountField form={form} account={account} />

                  <DropzoneOptional form={form} />

                  <NarrationField form={form} />
                </>
              ) : switchCurrency === "USD" ? (
                <>
                  <USDSelectTypeOfTransfer setSwitchStatus={setSwitchStatus} />

                  <NameFields mt={24} form={form} />

                  {switchCurrencyOutsideUS === "WithinUSA" ? (
                    <>
                      <BICField form={form} />

                      <IBANAccountNumberField form={form} />

                      {(processing || validated) && showBadge && (
                        <ValidationBadge
                          processing={processing}
                          validated={validated}
                          my={switchCurrency === "USD" ? 0 : 32}
                          mt={20}
                        />
                      )}
                    </>
                  ) : (
                    <>
                      <Flex align="center" mt={24} gap={20}>
                        <TextInput
                          classNames={{
                            input: styles.input,
                            label: styles.label,
                          }}
                          flex={1}
                          size="lg"
                          type="number"
                          minLength={10}
                          maxLength={16}
                          label={
                            <Text fz={14} c="#667085">
                              Routing Number (ABA){" "}
                              <span style={{ color: "red" }}>*</span>
                            </Text>
                          }
                          placeholder="Enter routing number"
                          {...form.getInputProps("routingNumber")}
                          errorProps={{ fz: 12 }}
                        />
                      </Flex>
                      <Flex align="center" mt={24} gap={20}>
                        <TextInput
                          classNames={{
                            input: styles.input,
                            label: styles.label,
                          }}
                          flex={1}
                          size="lg"
                          type="number"
                          minLength={10}
                          maxLength={16}
                          label={
                            <Text fz={14} c="#667085">
                              Account Number{" "}
                            </Text>
                          }
                          placeholder="Enter account number"
                          {...form.getInputProps("accountNumber")}
                          errorProps={{ fz: 12 }}
                        />
                        <TextInput
                          classNames={{
                            input: styles.input,
                            label: styles.label,
                          }}
                          flex={1}
                          size="lg"
                          label={
                            <Text fz={14} c="#667085">
                              IBAN
                            </Text>
                          }
                          placeholder="Enter IBAN"
                          {...form.getInputProps("destinationIBAN")}
                          errorProps={{ fz: 12 }}
                        />
                      </Flex>
                    </>
                  )}

                  <Flex gap={20} mt={24}>
                    <TextInput
                      placeholder="Enter Bank Name"
                      classNames={{
                        input: styles.input,
                        label: styles.label,
                      }}
                      flex={1}
                      size="lg"
                      label={
                        <Text fz={14} c="#667085">
                          Bank <span style={{ color: "red" }}>*</span>
                        </Text>
                      }
                      disabled={disableBank}
                      {...form.getInputProps("destinationBank")}
                      errorProps={{ fz: 12 }}
                    />
                  </Flex>

                  <Flex gap={20} mt={24}>
                    <TextInput
                      classNames={{
                        input: styles.input,
                        label: styles.label,
                      }}
                      flex={1}
                      size="lg"
                      label={
                        <Text fz={14} c="#667085">
                          Bank Address
                        </Text>
                      }
                      placeholder="Bank Address"
                      disabled={disableAddress}
                      {...form.getInputProps("bankAddress")}
                      errorProps={{ fz: 12 }}
                    />
                  </Flex>

                  <AmountField form={form} account={account} />

                  <Flex gap={20} mt={24}>
                    <Select
                      searchable
                      placeholder="Select Country"
                      classNames={{
                        input: styles.input,
                        label: styles.label,
                      }}
                      flex={1}
                      label={
                        <Text fz={14} c="#667086">
                          Country <span style={{ color: "red" }}>*</span>
                        </Text>
                      }
                      data={Array.from(new Set(countries.map((c) => c?.name).filter(Boolean) as string[]))}
                      disabled={disableCountry}
                      {...form.getInputProps("destinationCountry")}
                    />
                  </Flex>

                  <DropzoneOptional form={form} />

                  <NarrationField form={form} />
                </>
              ) : (
                <>
                  <NameFields form={form} />

                  <Flex gap={20} mt={24} direction={"column"}>
                    {switchCurrency === "EUR" ? (
                      <Flex direction="column" style={{ flex: 1 }} gap={20}>
                        <TextInput
                          classNames={{
                            input: styles.input,
                            label: styles.label,
                          }}
                          flex={1}
                          size="lg"
                          label={
                            <Text fz={14} c="#667085">
                              IBAN <span style={{ color: "red" }}>*</span>
                            </Text>
                          }
                          placeholder="Enter IBAN"
                          {...form.getInputProps("destinationIBAN")}
                          errorProps={{ fz: 12 }}
                        />
                        <TextInput
                          classNames={{
                            input: styles.input,
                            label: styles.label,
                          }}
                          flex={1}
                          size="lg"
                          label={
                            <Text fz={14} c="#667085">
                              BIC <span style={{ color: "red" }}>*</span>
                            </Text>
                          }
                          placeholder="Enter BIC"
                          {...form.getInputProps("destinationBIC")}
                          errorProps={{ fz: 12 }}
                        />
                      </Flex>
                    ) : (
                      <>
                        <TextInput
                          type="number"
                          classNames={{
                            input: styles.input,
                            label: styles.label,
                          }}
                          flex={1}
                          size="lg"
                          label={
                            <Text fz={14} c="#667085">
                              Account Number{" "}
                              <span style={{ color: "red" }}>*</span>
                            </Text>
                          }
                          placeholder="Enter Account Number"
                          {...form.getInputProps("destinationAccountNumber")}
                          onKeyDown={(e) => {
                            if (["ArrowUp", "ArrowDown", "-"].includes(e.key)) {
                              e.preventDefault();
                            }
                            const isDigit = /^\d$/.test(e.key);
                            const currentLength =
                              form.values.destinationAccountNumber.length;
                            if (isDigit && currentLength >= 8) {
                              e.preventDefault();
                              return;
                            }
                          }}
                          onWheel={(event) => event.currentTarget.blur()}
                          errorProps={{ fz: 12 }}
                        />
                        <TextInput
                          type="number"
                          classNames={{
                            input: styles.input,
                            label: styles.label,
                          }}
                          flex={1}
                          size="lg"
                          label={
                            <Text fz={14} c="#667085">
                              Sort Code <span style={{ color: "red" }}>*</span>
                            </Text>
                          }
                          placeholder="Enter Sort Code"
                          {...form.getInputProps("destinationSortCode")}
                          onKeyDown={(e) => {
                            if (["ArrowUp", "ArrowDown", "-"].includes(e.key)) {
                              e.preventDefault();
                            }
                            const isDigit = /^\d$/.test(e.key);
                            const currentLength =
                              form.values.destinationSortCode.length;
                            if (isDigit && currentLength >= 6) {
                              e.preventDefault();
                              return;
                            }
                          }}
                          onPaste={(e) => {
                            e.preventDefault();
                            const pasted = e.clipboardData
                              .getData("Text")
                              .replace(/-/g, "");
                            const digitsOnly = pasted.replace(/\D/g, "");
                            const currentValue =
                              form.values.destinationSortCode;
                            const newValue = (currentValue + digitsOnly).slice(
                              0,
                              6
                            );
                            form.setFieldValue("destinationSortCode", newValue);
                          }}
                          onWheel={(event) => event.currentTarget.blur()}
                          errorProps={{ fz: 12 }}
                        />
                      </>
                    )}

                    {(processing || validated) && showBadge && (
                      <ValidationBadge
                        processing={processing}
                        validated={validated}
                        my={switchCurrency === "EUR" ? 0 : 32}
                      />
                    )}

                    {validated && (
                      <>
                        <Flex gap={20} mt={24}>
                          <TextInput
                            placeholder="Enter Bank Name"
                            classNames={{
                              input: styles.input,
                              label: styles.label,
                            }}
                            flex={1}
                            size="lg"
                            label={
                              <Text fz={14} c="#667085">
                                Bank <span style={{ color: "red" }}>*</span>
                              </Text>
                            }
                            disabled={disableBank}
                            {...form.getInputProps("destinationBank")}
                            errorProps={{ fz: 12 }}
                          />
                        </Flex>

                        <Flex gap={20} mt={24}>
                          <TextInput
                            classNames={{
                              input: styles.input,
                              label: styles.label,
                            }}
                            flex={1}
                            size="lg"
                            label={
                              <Text fz={14} c="#667085">
                                Bank Address
                              </Text>
                            }
                            placeholder="Bank Address"
                            disabled={disableAddress}
                            {...form.getInputProps("bankAddress")}
                            errorProps={{ fz: 12 }}
                          />
                        </Flex>

                        <AmountField form={form} account={account} />

                        <Flex gap={20} mt={24}>
                          <Select
                            searchable
                            placeholder="Select Country"
                            classNames={{
                              input: styles.input,
                              label: styles.label,
                            }}
                            flex={1}
                            label={
                              <Text fz={14} c="#667086">
                                Country <span style={{ color: "red" }}>*</span>
                              </Text>
                            }
                            data={Array.from(new Set(countries.map((c) => c?.name).filter(Boolean) as string[]))}
                            disabled={disableCountry}
                            {...form.getInputProps("destinationCountry")}
                          />
                        </Flex>

                        <DropzoneOptional form={form} />

                        <NarrationField form={form} />
                      </>
                    )}
                  </Flex>
                </>
              )}

              <SaveBeneficiaryToggle<typeof sendMoneyIndividualRequest>
                form={form}
              />

              <OnBehalfChoice paymentType={paymentType} setPaymentType={setPaymentType} />

              {switchCurrency === "EUR" ? (
                <TransactionProcessingTimes />
              ) : switchCurrency === "GHS" ? null : (
                <TransactionProcessTimeGBP />
              )}
            </ScrollArea>

            <Flex mt={24} justify="flex-end" gap={15}>
              <PrimaryBtn
                action={handleDebtorState}
                text="Continue"
                fullWidth
                fw={600}
                h={48}
              />
            </Flex>
          </Box>

          <BeneficiaryPickerModal
            opened={beneficiaryModalOpened}
            onClose={closeBeneficiaryModal}
            currency={switchCurrency}
            usdTransferType={switchCurrencyOutsideUS}
            search={search}
            setSearch={setSearch}
            beneficiaries={beneficiaryAccount}
            onPick={handlePopulateForm}
            nameOf={(b) => `${b?.firstName} ${b?.lastName}`.trim()}
          />
        </TabsPanel>
      </>
    );
  }
);

export default Individual;
