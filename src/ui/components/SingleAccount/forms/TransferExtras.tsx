"use client";

import { Dispatch, SetStateAction } from "react";
import { ActionIcon, Badge, Box, Checkbox, Flex, Group, Loader } from "@mantine/core";
import { IconCheck } from "@tabler/icons-react";

/** "Verifying Account Details" / "Information Validated", while the bank details are checked. */
export function ValidationBadge({
  processing,
  validated,
  my,
  mt,
}: {
  processing: boolean;
  validated: boolean | null;
  my?: number;
  mt?: number;
}) {
  return (
    <Group
      justify="space-between"
      bg="#ECFDF3"
      w="100%"
      px={20}
      py={8}
      my={my}
      mt={mt}
      wrap="wrap"
    >
      <Badge
        fz={14}
        px={0}
        c="#12B76A"
        variant="transparent"
        fw={600}
        color="#12B76A"
        tt="capitalize"
        rightSection={
          validated ? (
            <ActionIcon variant="light" radius="xl" color="#12B76A" size={23}>
              <IconCheck />
            </ActionIcon>
          ) : null
        }
      >
        {validated ? "Information Validated " : "Verifying Account Details"}
      </Badge>
      {processing && <Loader type="oval" size={24} color="#12B76A" />}
    </Group>
  );
}

/** Whether the payment is made on behalf of another party (it opens the debtor details). */
export function OnBehalfChoice({
  paymentType,
  setPaymentType,
}: {
  paymentType: string;
  setPaymentType: Dispatch<SetStateAction<string>>;
}) {
  return (
    <Flex align="center" justify="flex-start" mt={24} direction="column" gap={10}>
      <Box p={12} bg="#F9FAFB" w="100%">
        <Checkbox
          color="#97AD05"
          fz={12}
          value="non-individual"
          onChange={(e) => setPaymentType(e.currentTarget.value)}
          checked={paymentType === "non-individual"}
          label="Yes, I am making this payment on behalf of another party"
        />
      </Box>

      <Box p={12} bg="#F9FAFB" w="100%">
        <Checkbox
          color="#97AD05"
          fz={12}
          value="individual"
          onChange={(e) => setPaymentType(e.currentTarget.value)}
          checked={paymentType === "individual"}
          label="No, I am making this payment on my own behalf"
        />
      </Box>
    </Flex>
  );
}
