"use client";

import { Box, Card, Flex, Paper, Text } from "@mantine/core";
import { useState } from "react";
import PruneIcon from "@/assets/img/icon.png";
import Image from "next/image";
import CountryFlag from "@/ui/components/CountryFlag";

import StatementTable from "@/components/download/tables/StatementTable";

const accountDetails = {
  IBAN: "1234567890",
  Country: "Nigeria",
  "Account Name": "1234567890",
};

const inSummary = {
  "Opening Balance": "€0.00",
  "Closing Balance": "€0.00",
  "Money Out": "€0.00",
  "Money In": "€0.00",
};

function DownloadStatement() {
  const [loading, setLoading] = useState<boolean>(false);
  return (
    <Paper withBorder bg="#fff" w="100%">
      <Flex
        align="center"
        justify="space-between"
        w="100%"
        h={100}
        py={38}
        px={40}
        bg="#FBFEE6"
      >
        <Flex align="center" justify="flex-start" gap={4}>
          <Image width={36} height={35} src={PruneIcon} alt="prune icon" />
          <Text fz={20} fw={600} c="#293037">
            Prune Payments
          </Text>
        </Flex>

        <Text fz={20} fw={600} c="#344054">
          Account Statement
        </Text>
      </Flex>

      {/* Account Header Details */}
      <Flex
        w="100%"
        mt={40}
        align="flex-start"
        justify="space-between"
        px={40}
        mb={67}
      >
        <Flex align="flex-start" direction="column" w="100%">
          <Flex align="flex-start" direction="column">
            <Text fz={28} fw={600} mb={12}>
              The Purple Place
            </Text>
            <Text fz={14} c="#475467" fw={500} mb={8}>
              55 Nelson Crescent, Nigeria.
            </Text>
            <Text fz={14} c="#475467" fw={400}>
              22nd August 2024 - 23rd August 2024
            </Text>
          </Flex>

          <Card
            mt={40}
            bg="#F9FAFB"
            px={24}
            py={28}
            w={318}
            h={200}
            radius={12}
          >
            <Flex align="center" justify="flex-start" gap={4} mb={24}>
              <CountryFlag code="EUR" size={35} />
              <Text fz={16} fw={600} c="#1D2939">
                EUR Account
              </Text>
            </Flex>

            <Flex
              direction="column"
              align="flex-start"
              justify="space-between"
              gap={20}
            >
              {Object.entries(accountDetails).map(([key, value]) => (
                <Flex align="center" justify="space-between" w="100%" key={key}>
                  <Text fz={14} c="#475467" fw={500}>
                    {key}
                  </Text>
                  <Text fz={14} c="#475467" fw={400}>
                    {value}
                  </Text>
                </Flex>
              ))}
            </Flex>
          </Card>
        </Flex>

        <Flex align="flex-end" direction="column" w="100%" justify="flex-end">
          <Flex align="flex-start" justify="flex-start" gap={4} mb={24} w={318}>
            <Text fz={16} fw={600} c="#1D2939" ta="left">
              In Summary
            </Text>
          </Flex>

          <Card bg="#FBFEE6" px={24} py={28} w={318} radius={12} h={180}>
            <Flex
              direction="column"
              align="flex-start"
              justify="space-between"
              gap={20}
            >
              {Object.entries(inSummary).map(([key, value]) => (
                <Flex align="center" justify="space-between" w="100%" key={key}>
                  <Text fz={14} c="#475467" fw={500}>
                    {key}
                  </Text>
                  <Text fz={14} c="#475467" fw={400}>
                    {value}
                  </Text>
                </Flex>
              ))}
            </Flex>
          </Card>
        </Flex>
      </Flex>

      {/* Account table */}

      <Box px={40}>
        <StatementTable loading={loading} />
      </Box>

      {/* Footer */}
      <Flex align="center" justify="center" w="100%" py={38} px={40}>
        <Text fz={10} fw={400} c="#667085" ta="center">
          Prune Payments Ltd is an Authorised Payment Institution, authorised by
          the Financial Conduct Authority under the Payment Service Regulations
          2017 (670226) and a licensed money transmitter registered with HM
          Revenue & Customs (XBML00000150442). Incorporated in England and Wales
          in 2011 (company number 07762021). Registered address: 35-37 Ludgate
          Hill, Office 7, London, EC4M 7JN, United Kingdom.
        </Text>
      </Flex>
    </Paper>
  );
}

export default DownloadStatement;
