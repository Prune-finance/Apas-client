"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Skeleton } from "@mantine/core";
import dayjs from "dayjs";
import { parseError } from "@/lib/actions/auth";
import { fetchSavedBeneficiary } from "@/lib/api/beneficiaries";
import type { SavedBeneficiary } from "@/lib/data/beneficiaries/types";
import { savedCurrency, savedInitials, savedName } from "@/lib/data/beneficiaries/savedBeneficiary";
import { accountSummary, categoryOf } from "@/lib/data/beneficiaries/listRow";
import { statusLabel } from "@/components/beneficiaries/StatusBadge";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import editIcon from "@/assets/icons/beneficiaries/edit.svg";
import sendIcon from "@/assets/icons/beneficiaries/export.svg";
import checkIcon from "@/assets/icons/beneficiaries/check-green.svg";
import listStyles from "@/components/beneficiaries/styles/list.module.scss";
import styles from "@/components/beneficiaries/styles/detail.module.scss";

// statuses that mean the bank details were checked
const CHECKED = new Set(["ACTIVE", "VERIFIED", "APPROVED"]);

/**
 * A saved beneficiary (Figma 16473:187596). Only the header is built: the totals
 * and payments list in the design wait for their endpoints.
 */
export default function BeneficiaryPage() {
  const { id } = useParams<{ id: string }>();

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
            href={
              beneficiary
                ? `/send-money?to=${encodeURIComponent(currency)}&beneficiary=${encodeURIComponent(beneficiary.id)}`
                : "/send-money"
            }
            className={`${styles.sendMoney} ${listStyles.focusRing}`}
          >
            <Image src={sendIcon} alt="" width={24} height={24} />
            Send money
          </Link>
        </div>
      </section>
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
