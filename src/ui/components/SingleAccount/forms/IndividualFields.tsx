"use client";

import { Flex, NumberInput, Text, Textarea, TextInput } from "@mantine/core";
import { UseFormReturnType } from "@mantine/form";

import { DefaultAccount } from "@/lib/hooks/accounts";
import DropzoneComponent from "../../Dropzone";
import styles from "../sendMoney.module.scss";
import { sendMoneyIndividualRequest } from "./individualRequest";

// The Individual send money form's repeated fields (were useCallback components in Individual.tsx).

export const NameFields = ({
  form,
  mt,
}: {
  form: UseFormReturnType<typeof sendMoneyIndividualRequest>;
  mt?: number;
}) => (
  <Flex gap={20} mt={mt}>
    <TextInput
      classNames={{ input: styles.input, label: styles.label }}
      flex={1}
      size="lg"
      label={
        <Text fz={14} c="#667085">
          First Name <span style={{ color: "red" }}>*</span>
        </Text>
      }
      placeholder="Enter first name"
      {...form.getInputProps("firstName")}
      errorProps={{ fz: 12 }}
    />

    <TextInput
      classNames={{ input: styles.input, label: styles.label }}
      flex={1}
      size="lg"
      label={
        <Text fz={14} c="#667085">
          Last Name <span style={{ color: "red" }}>*</span>
        </Text>
      }
      placeholder="Enter last name"
      {...form.getInputProps("lastName")}
      errorProps={{ fz: 12 }}
    />
  </Flex>
);

export const AmountField = ({
  form,
  account,
}: {
  form: UseFormReturnType<typeof sendMoneyIndividualRequest>;
  /** its balance is checked against the amount */
  account: DefaultAccount | null;
}) => (
  <Flex gap={20} mt={24}>
    <NumberInput
      flex={1}
      classNames={{ input: styles.input, label: styles.label }}
      description={
        <Text fz={12}>
          {Number(form.values.amount) > Number(account?.accountBalance) ||
          !account?.accountBalance ||
          account?.accountBalance === 0
            ? `Insufficient Balance`
            : ""}
        </Text>
      }
      styles={{
        description: { color: "var(--prune-warning)" },
        input: {
          border:
            Number(form.values.amount) >
              Number(account?.accountBalance) ||
            !account?.accountBalance ||
            account?.accountBalance === 0
              ? "1px solid red"
              : "1px solid #eaecf0",
        },
      }}
      label={
        <Text fz={14} c="#667085">
          Amount <span style={{ color: "red" }}>*</span>
        </Text>
      }
      hideControls
      size="lg"
      placeholder="Enter amount"
      {...form.getInputProps("amount")}
      errorProps={{ fz: 12 }}
    />
  </Flex>
);

export const DropzoneOptional = ({
  form,
}: {
  form: UseFormReturnType<typeof sendMoneyIndividualRequest>;
}) => (
  <Flex gap={20} mt={24} direction="column">
    <Text fz={14} c="#667085" m={0} p={0}>
      Upload supporting document (Optional)
    </Text>
    <DropzoneComponent<typeof sendMoneyIndividualRequest>
      style={{ flex: 1 }}
      otherForm={form}
      formKey="invoice"
      uploadedFileUrl={form.values.invoice}
      isUser
    />
  </Flex>
);

export const NarrationField = ({
  form,
}: {
  form: UseFormReturnType<typeof sendMoneyIndividualRequest>;
}) => (
  <Flex gap={20} mt={24}>
    <Textarea
      flex={1}
      autosize
      minRows={3}
      size="lg"
      maxLength={24}
      classNames={{ input: styles.textarea, label: styles.label }}
      label={
        <Text fz={14} c="#667085">
          Narration <span style={{ color: "red" }}>*</span>
        </Text>
      }
      placeholder="Enter narration"
      {...form.getInputProps("narration")}
      errorProps={{ fz: 12 }}
    />
  </Flex>
);

export const BICIBANField = ({
  form,
}: {
  form: UseFormReturnType<typeof sendMoneyIndividualRequest>;
}) => (
  <Flex align="center" mt={24} gap={20}>
    <TextInput
      classNames={{
        input: styles.input,
        label: styles.label,
      }}
      flex={1}
      size="lg"
      label={
        <Text fz={14} c="#667085">
          BIC / SWIFT <span style={{ color: "red" }}>*</span>
        </Text>
      }
      placeholder="Enter BIC"
      {...form.getInputProps("destinationBIC")}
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
          IBAN <span style={{ color: "red" }}>*</span>
        </Text>
      }
      placeholder="Enter IBAN"
      {...form.getInputProps("destinationIBAN")}
      errorProps={{ fz: 12 }}
    />
  </Flex>
);

export const BICField = ({
  form,
}: {
  form: UseFormReturnType<typeof sendMoneyIndividualRequest>;
}) => (
  <Flex align="center" mt={24} gap={20}>
    <TextInput
      classNames={{
        input: styles.input,
        label: styles.label,
      }}
      flex={1}
      size="lg"
      label={
        <Text fz={14} c="#667085">
          BIC / SWIFT <span style={{ color: "red" }}>*</span>
        </Text>
      }
      placeholder="Enter BIC"
      {...form.getInputProps("destinationBIC")}
      errorProps={{ fz: 12 }}
    />
  </Flex>
);

export const IBANAccountNumberField = ({
  form,
}: {
  form: UseFormReturnType<typeof sendMoneyIndividualRequest>;
}) => (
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
          Account Number
        </Text>
      }
      placeholder="Enter Account Number"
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
);
