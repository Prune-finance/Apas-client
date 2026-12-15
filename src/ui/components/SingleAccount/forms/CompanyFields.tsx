"use client";

import { Flex, NumberInput, Select, Text, Textarea, TextInput } from "@mantine/core";
import { UseFormReturnType } from "@mantine/form";

import countries from "@/assets/countries.json";
import { DefaultAccount } from "@/lib/hooks/accounts";
import DropzoneComponent from "../../Dropzone";
import styles from "../sendMoney.module.scss";
import { sendMoneyRequest } from "./companyRequest";

// The Company send money form's repeated fields (were useCallback components in company.tsx).

export const CountryField = ({
  form2,
  disabled,
}: {
  form2: UseFormReturnType<typeof sendMoneyRequest>;
  /** filled from the bank check: not editable */
  disabled: boolean;
}) => (
  <Flex gap={20} mt={24}>
    <Select
      searchable
      placeholder="Select Country"
      classNames={{ input: styles.input, label: styles.label }}
      flex={1}
      label={
        <Text fz={14} c="#667086">
          Country <span style={{ color: "red" }}>*</span>
        </Text>
      }
      data={countries.map((c) => c.name)}
      disabled={disabled}
      {...form2.getInputProps("destinationCountry")}
    />
  </Flex>
);

export const AmountField = ({
  form2,
  account,
}: {
  form2: UseFormReturnType<typeof sendMoneyRequest>;
  /** its balance is checked against the amount */
  account: DefaultAccount | null;
}) => (
  <Flex gap={20} mt={24}>
    <NumberInput
      flex={1}
      classNames={{ input: styles.input, label: styles.label }}
      description={
        <Text fz={12}>
          {Number(form2.values.amount) > Number(account?.accountBalance)
            ? `Insufficient Balance`
            : ""}
        </Text>
      }
      styles={{
        description: {
          color: "var(--prune-warning)",
        },
        input: {
          border:
            Number(form2.values.amount) > Number(account?.accountBalance)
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
      {...form2.getInputProps("amount")}
      errorProps={{ fz: 12 }}
    />
  </Flex>
);

export const DropzoneOptional = ({ form2 }: { form2: UseFormReturnType<typeof sendMoneyRequest> }) => (
  <Flex gap={20} mt={24} direction="column">
    <Text fz={14} c="#667085" m={0} p={0}>
      Upload supporting document (Optional)
    </Text>
    <DropzoneComponent<typeof sendMoneyRequest>
      style={{ flex: 1 }}
      otherForm={form2}
      formKey="invoice"
      uploadedFileUrl={form2.values.invoice}
      isUser
    />
  </Flex>
);

export const NarrationField = ({ form2 }: { form2: UseFormReturnType<typeof sendMoneyRequest> }) => (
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
      {...form2.getInputProps("narration")}
      errorProps={{ fz: 12 }}
    />
  </Flex>
);

export const BankField = ({
  form2,
  disabled,
}: {
  form2: UseFormReturnType<typeof sendMoneyRequest>;
  /** filled from the bank check: not editable */
  disabled: boolean;
}) => (
  <Flex gap={20} mt={24}>
    <TextInput
      placeholder="Enter Bank Name"
      classNames={{ input: styles.input, label: styles.label }}
      flex={1}
      size="lg"
      label={
        <Text fz={14} c="#667085">
          Bank <span style={{ color: "red" }}>*</span>
        </Text>
      }
      disabled={disabled}
      {...form2.getInputProps("destinationBank")}
      errorProps={{ fz: 12 }}
    />
  </Flex>
);

export const FullNameField = ({
  form2,
  mt = 24,
}: {
  form2: UseFormReturnType<typeof sendMoneyRequest>;
  mt?: number;
}) => (
  <Flex gap={20} mt={mt}>
    <TextInput
      classNames={{ input: styles.input, label: styles.label }}
      flex={1}
      size="lg"
      label={
        <Text fz={14} c="#667085">
          Company Name <span style={{ color: "red" }}>*</span>
        </Text>
      }
      placeholder="Enter company name"
      {...form2.getInputProps("companyName")}
      errorProps={{
        fz: 12,
      }}
    />
  </Flex>
);
