"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Select, Skeleton } from "@mantine/core";
import dayjs from "dayjs";
import useNotification from "@/lib/hooks/notification";
import { parseError } from "@/lib/actions/auth";
import { fetchSavedBeneficiary } from "@/lib/api/beneficiaries";
import type { SavedBeneficiary } from "@/lib/data/beneficiaries/types";
import { savedCurrency, savedInitials, savedName } from "@/lib/data/beneficiaries/savedBeneficiary";
import { accountSummary, categoryOf } from "@/lib/data/beneficiaries/listRow";
import {
  SAMPLE_PAYMENTS,
  samplePayments,
  sampleTotals,
  type BeneficiaryPayment,
  type PaymentAction,
} from "@/lib/data/beneficiaries/sample";
import { statusLabel } from "@/components/beneficiaries/StatusBadge";
import BeneficiaryPaymentsTable, { money } from "@/components/beneficiaries/tables/BeneficiaryPaymentsTable";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import editIcon from "@/assets/icons/beneficiaries/edit.svg";
import sendIcon from "@/assets/icons/beneficiaries/export.svg";
import checkIcon from "@/assets/icons/beneficiaries/check-green.svg";
import searchIcon from "@/assets/icons/beneficiaries/search.svg";
import chevronDown from "@/assets/icons/beneficiaries/chevron-down.svg";
import listStyles from "@/components/beneficiaries/styles/list.module.scss";
import styles from "@/components/beneficiaries/styles/detail.module.scss";

const PERIODS = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "all", label: "All time" },
];

// statuses that mean the bank details were checked
const CHECKED = new Set(["ACTIVE", "VERIFIED", "APPROVED"]);

/** A saved beneficiary: who they are, totals, and payments to them (Figma 16473:187596). */
export default function BeneficiaryPage() {
  const { id } = useParams<{ id: string }>();
  const { handleInfo } = useNotification();

  // GET /beneficiaries/:id
  const [beneficiary, setBeneficiary] = useState<SavedBeneficiary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    fetchSavedBeneficiary(id)
      .then((b) => live && setBeneficiary(b))
      .catch((err) => live && setError(parseError(err) || "We couldn't load this beneficiary."))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [id]);

  const currency = beneficiary ? savedCurrency(beneficiary) : "";

  // Totals and payments: SAMPLES until their endpoints exist (lib/data/beneficiaries/sample.ts)
  const totals = useMemo(() => (beneficiary ? sampleTotals(currency) : null), [beneficiary, currency]);
  const payments = useMemo(() => (beneficiary ? samplePayments(currency) : []), [beneficiary, currency]);

  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("30");
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const since = period === "all" ? null : dayjs().subtract(Number(period), "day");
    return payments.filter(
      (p) => (!q || p.reference.toLowerCase().includes(q)) && (!since || dayjs(p.createdAt).isAfter(since)),
    );
  }, [payments, search, period]);

  const onAction = (p: BeneficiaryPayment, action: PaymentAction) => {
    const what = action === "RECEIPT" ? "Receipts" : action === "APPROVE" ? "Approving" : "Retrying";
    handleInfo(`${p.reference} is a sample payment`, `${what} will work here once payments are connected.`);
  };

  if (error && !beneficiary) {
    return (
      <div className={listStyles.page}>
        <Breadcrumb name="Not found" />
        <div className={styles.state} role="alert">
          <h1>We couldn&apos;t open this beneficiary</h1>
          <p>
            {error} <Link href="/beneficiaries">Back to beneficiaries</Link>
          </p>
        </div>
      </div>
    );
  }

  const name = beneficiary ? savedName(beneficiary) : "";
  const category = beneficiary ? categoryOf(beneficiary) : null;
  const status = beneficiary?.status?.toUpperCase() ?? "";
  const checkedAt = beneficiary?.updatedAt ? dayjs(beneficiary.updatedAt) : null;

  return (
    <div className={listStyles.page}>
      <Breadcrumb name={loading ? "…" : name} />

      {/* Header card (16473:187674) */}
      <section className={styles.header} aria-busy={loading || undefined}>
        <div className={styles.avatar} aria-hidden="true">
          {beneficiary ? savedInitials(beneficiary) : ""}
          {currency && (
            <span className={styles.avatarFlag}>
              <CountryFlag code={currencyFlagCode(currency, beneficiary?.countryCode)} size={24} round />
            </span>
          )}
        </div>

        <div className={styles.identity}>
          {loading || !beneficiary ? (
            <>
              <Skeleton h={29} w={220} />
              <Skeleton h={14} w={320} />
            </>
          ) : (
            <>
              <h1>{name}</h1>
              <p className={styles.accountLine}>{accountSummary(beneficiary)}</p>
              <div className={styles.badges}>
                {category && <span className={styles.badge}>{category}</span>}
                {CHECKED.has(status) ? (
                  <span className={styles.badge} data-tone="success">
                    <Image src={checkIcon} alt="" width={12} height={12} />
                    Account checked{checkedAt?.isValid() ? ` ${checkedAt.format("D MMM YYYY")}` : ""}
                  </span>
                ) : (
                  status && (
                    <span className={styles.badge} data-tone={/FAIL|REJECT|BLOCK/.test(status) ? "danger" : "warning"}>
                      {statusLabel(status)}
                    </span>
                  )
                )}
              </div>
            </>
          )}
        </div>

        <div className={styles.headerActions}>
          {/* no edit endpoint yet */}
          <button
            type="button"
            className={`${listStyles.exportBtn} ${styles.editBtn} ${listStyles.focusRing}`}
            disabled
            title="Editing a beneficiary isn't available yet"
          >
            <Image src={editIcon} alt="" width={24} height={24} />
            Edit
          </button>
          <Link
            href={currency ? `/send-money?to=${encodeURIComponent(currency)}` : "/send-money"}
            className={`${styles.sendMoney} ${listStyles.focusRing}`}
          >
            <Image src={sendIcon} alt="" width={24} height={24} />
            Send money
          </Link>
        </div>
      </section>

      {SAMPLE_PAYMENTS && beneficiary && (
        <p className={styles.sampleNote} role="note">
          Sample data: the totals and payments below are examples until this page is connected to payments.
        </p>
      )}

      {/* Totals (16473:187688) */}
      <div className={styles.totals}>
        <div className={styles.total}>
          <span>Sent</span>
          <strong>{totals ? money(totals.sent, totals.currency) : <Skeleton h={29} w={140} />}</strong>
          <small>
            {totals ? `${totals.completedCount} completed ${totals.completedCount === 1 ? "payment" : "payments"}` : " "}
          </small>
        </div>
        <div className={styles.total}>
          <span>In progress</span>
          <strong>{totals ? money(totals.inProgress, totals.currency) : <Skeleton h={29} w={140} />}</strong>
          <small>Transaction processing</small>
        </div>
        <div className={styles.total} data-tone={totals?.needsAttention ? "warning" : undefined}>
          <span>Needs attention</span>
          <strong>{totals ? totals.needsAttention : <Skeleton h={29} w={40} />}</strong>
          <small>Pending approval</small>
        </div>
      </div>

      {/* Search, period, export (16473:187863) */}
      <div className={styles.toolbar}>
        <div className={styles.toolbarFields}>
          <label className={listStyles.search}>
            <Image src={searchIcon} alt="" width={20} height={20} />
            <input
              type="search"
              aria-label="Search by reference"
              placeholder="Search reference"
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
            />
          </label>
          <Select
            aria-label="Period"
            className={styles.period}
            data={PERIODS}
            value={period}
            onChange={(v) => v && setPeriod(v)}
            allowDeselect={false}
            withCheckIcon={false}
            comboboxProps={{ offset: 4 }}
            classNames={{ input: listStyles.dropdownInput, section: listStyles.dropdownChevron }}
            rightSection={<Image src={chevronDown} alt="" width={24} height={24} />}
            rightSectionPointerEvents="none"
          />
        </div>
        <button
          type="button"
          className={`${listStyles.addBtn} ${styles.editBtn} ${listStyles.focusRing}`}
          disabled={SAMPLE_PAYMENTS}
          title={SAMPLE_PAYMENTS ? "Export will work once payments are connected" : undefined}
        >
          Export CSV
        </button>
      </div>

      {/* Payments (16473:187869) */}
      <div className={`${listStyles.tableWrap} ${styles.tableWrap}`}>
        <BeneficiaryPaymentsTable
          rows={rows}
          loading={loading}
          filtered={!!search.trim() || period !== "all"}
          onAction={onAction}
        />
      </div>
    </div>
  );
}

function Breadcrumb({ name }: { name: string }) {
  return (
    <nav className={styles.crumbs} aria-label="Breadcrumb">
      <Link href="/beneficiaries">Beneficiaries</Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{name}</span>
    </nav>
  );
}
