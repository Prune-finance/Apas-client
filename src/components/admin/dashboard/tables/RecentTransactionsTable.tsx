"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Flex,
  Table,
  TableScrollContainer,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Text,
} from "@mantine/core";

import type { TransactionType } from "@/lib/hooks/transactions";
import { isDummyIBAN } from "@/lib/utils";
import { DynamicSkeleton2 } from "@/lib/static";
import { AmountGroup } from "@/ui/components/AmountGroup";
import { BadgeComponent } from "@/ui/components/Badge";
import EmptyImage from "@/assets/img/empty.png";
import styles from "@/ui/styles/page.module.scss";

/**
 * The admin dashboard's latest transactions of one kind (business accounts or
 * payouts): sender (links to their transactions), beneficiary, amount, status.
 */
export default function RecentTransactionsTable({
  transactions,
  loading,
  headers,
  emptyText,
  onSelect,
}: {
  transactions: TransactionType[];
  loading: boolean;
  headers: string[];
  emptyText: string;
  onSelect: (transaction: TransactionType) => void;
}) {
  const rows = transactions.map((element) => (
      <TableTr
        key={element.id}
        style={{ cursor: "pointer" }}
        onClick={() => onSelect(element)}
      >
        {/* <TableTd className={styles.table__td}>{element.senderName}</TableTd> */}
        <TableTd
          td={isDummyIBAN(element.senderIban) ? "none" : "underline"}
          onClick={(e) => {
            e.stopPropagation();
          }}
          style={{
            pointerEvents: isDummyIBAN(element.senderIban) ? "none" : "auto",
          }}
        >
          <Link href={`/admin/transactions/${element.senderIban}`}>
            {element?.senderName || "N/A"}
          </Link>
        </TableTd>
        <TableTd className={styles.table__td}>
          {element.recipientName || element.recipientIban}
        </TableTd>

        <TableTd className={styles.table__td}>
          <AmountGroup
            type={element.type}
            amount={element.amount}
            fz={12}
            fw={400}
          />
        </TableTd>

        <TableTd className={styles.table__td}>
          <BadgeComponent status={element.status} fz={10} />
        </TableTd>
      </TableTr>
    ));

  return (
    <>
      {(loading || transactions.length > 0) && (
        <TableScrollContainer minWidth={500}>
          <Table
            verticalSpacing="md"
            layout="fixed"
            styles={{
              th: { fontWeight: 600, fontSize: 10 },
              td: { fontSize: 10 },
            }}
          >
            <TableThead>
              <TableTr>
                {headers.map((header, index) => (
                  <TableTh key={index} className={styles.table__th}>
                    {header}
                  </TableTh>
                ))}
              </TableTr>
            </TableThead>
            <TableTbody
              className={styles.table__td}
              style={{ wordBreak: "break-word" }}
            >
              {loading ? DynamicSkeleton2(headers.length) : rows}
            </TableTbody>
          </Table>
        </TableScrollContainer>
      )}

      {!loading && transactions.length === 0 && (
        <Flex
          style={{ flexGrow: 1 }}
          direction="column"
          align="center"
          justify="center"
          mt={24}
        >
          <Image
            src={EmptyImage}
            alt="no content"
            width={120}
            height={96}
          />
          <Text mt={14} fz={10} c="#1D2939">
            {emptyText}
          </Text>
        </Flex>
      )}
    </>
  );
}
