"use client";

// Figma: Transaction details (15791:300513), from GET /send-money/transfers/:id

import Link from "next/link";
import { useParams } from "next/navigation";
import { Skeleton } from "@mantine/core";
import { SecondaryBtn } from "@/ui/components/Buttons";
import { useTransferDetails } from "@/lib/hooks/transactions/useTransferDetails";
import TransferDetails from "@/components/transactions/transfer/TransferDetails";
import pageStyles from "@/components/transactions/styles/page.module.scss";
import styles from "@/components/transactions/styles/transfer.module.scss";

export default function TransferPage() {
  const { id } = useParams<{ id: string }>();
  const { transfer, setTransfer, loading, error, retry } = useTransferDetails(id ?? null);

  return (
    <main className={pageStyles.page}>
      <div className={pageStyles.heading}>
        <Link href="/transactions" className={pageStyles.crumb}>
          Transactions
        </Link>
        <h1 className={pageStyles.title}>Transactions</h1>
      </div>

      {transfer ? (
        <TransferDetails transfer={transfer} onUpdate={setTransfer} />
      ) : loading ? (
        <>
          <Skeleton h={164} radius={16} mt={24} />
          <Skeleton h={48} w={420} maw="100%" radius={9999} mt={32} />
          <Skeleton h={480} radius={16} mt={32} />
        </>
      ) : (
        <div className={styles.state} role="alert">
          <span>{error ?? "We couldn't find this transaction."}</span>
          <SecondaryBtn text="Try again" action={retry} fz={12} fw={600} />
        </div>
      )}
    </main>
  );
}
