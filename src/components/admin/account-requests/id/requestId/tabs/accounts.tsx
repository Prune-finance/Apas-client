"use client";

import {
  Button,
  Flex,
  Grid,
  GridCol,
  Text,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import {
  IconFileInfo,
  IconPencilMinus,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";

import styles from "@/components/admin/account-requests/styles/id/requestId/tabs/styles.module.scss";
// import styles from "@/ui/styles/singlebusiness.module.scss";
import { RequestData } from "@/lib/hooks/requests";
import useNotification from "@/lib/hooks/notification";
import { getUserType } from "@/lib/utils";
import dayjs from "dayjs";

export default function Account({ request }: { request: RequestData | null }) {
  const { handleInfo } = useNotification();

  return (
    <div className={styles.business__tab}>
      <div className={styles.top__container}>
        <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
          <Text fz={12} fw={600} tt="uppercase">
            Account Information
          </Text>
        </Flex>

        <Grid mt={20} className={styles.grid__container}>
          {request?.accountType === "USER" && (
            <>
              <GridCol span={{ base: 12, sm: 6, md: 4 }} className={styles.grid}>
                <TextInput
                  readOnly
                  classNames={{
                    input: styles.input,
                    label: styles.label,
                  }}
                  label="First Name"
                  placeholder={`${request?.firstName || ""} `}
                />
              </GridCol>

              <GridCol span={{ base: 12, sm: 6, md: 4 }} className={styles.grid}>
                <TextInput
                  readOnly
                  classNames={{
                    input: styles.input,
                    label: styles.label,
                  }}
                  label="Last Name"
                  placeholder={`${request?.lastName || ""}`}
                />
              </GridCol>
            </>
          )}

          {request?.accountType === "CORPORATE" && (
            <GridCol span={{ base: 12, sm: 6, md: 4 }} className={styles.grid}>
              <TextInput
                readOnly
                classNames={{
                  input: styles.input,
                  label: styles.label,
                }}
                label="Company Name"
                placeholder={`${request?.Company.name || ""}`}
              />
            </GridCol>
          )}

          <GridCol span={{ base: 12, sm: 6, md: 4 }} className={styles.grid}>
            <TextInput
              readOnly
              classNames={{
                input: styles.input,
                label: styles.label,
              }}
              label="User Type"
              placeholder={getUserType(request?.accountType ?? "USER")}
            />
          </GridCol>

          <GridCol span={{ base: 12, sm: 6, md: 4 }} className={styles.grid}>
            <TextInput
              readOnly
              classNames={{
                input: styles.input,
                label: styles.label,
              }}
              label="Country of Operation"
              placeholder={request?.country}
            />
          </GridCol>

          <GridCol span={{ base: 12, sm: 6, md: 4 }} className={styles.grid}>
            <TextInput
              readOnly
              classNames={{
                input: styles.input,
                label: styles.label,
              }}
              label="Date Created"
              placeholder={dayjs(request?.createdAt).format("DD MMMM, YYYY")}
            />
          </GridCol>
        </Grid>
      </div>
    </div>
  );
}
