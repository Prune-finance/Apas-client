"use client";

import { useEffect, useState } from "react";
import { Drawer, Skeleton, UnstyledButton } from "@mantine/core";
import { IconTrash, IconX } from "@tabler/icons-react";
import dayjs from "dayjs";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { SavedBeneficiary } from "@/lib/data/beneficiaries/types";
import { fetchSavedBeneficiary } from "@/lib/api/beneficiaries";
import { savedInitials, savedName } from "@/lib/data/beneficiaries/savedBeneficiary";
import { StatusBadge } from "./StatusBadge";
import styles from "@/components/beneficiaries/styles/styles.module.scss";

// What's shown under "Account details", in order: only the ones the record has
const ACCOUNT_ROWS: [string, string][] = [
  ["accountNumber", "Account number"],
  ["accountIban", "IBAN"],
  ["sortCode", "Sort code"],
  ["routingNumber", "Routing number"],
  ["swiftBic", "SWIFT / BIC"],
  ["institutionNumber", "Institution number"],
  ["transitNumber", "Transit number"],
  ["bsb", "BSB"],
  ["bankCode", "Bank code"],
  ["bankName", "Bank name"],
  ["walletId", "Wallet number"],
  ["mobileOperator", "Mobile operator"],
];

const shown = (v: unknown) => (typeof v === "string" || typeof v === "number") && String(v).trim() !== "";

/** The address as one line: the structured one when the API sends it, else the holder address */
const addressLine = (b: SavedBeneficiary) => {
  const a = b.address as Record<string, unknown> | null | undefined;
  if (a && typeof a === "object") {
    const parts = [a.line1, a.line2, a.city, a.state, a.postalCode, a.country].filter(shown);
    if (parts.length) return parts.join(", ");
  }
  return b.accountHolderAddress || null;
};

export default function BeneficiaryDrawer({
  beneficiary,
  onClose,
  onDelete,
}: {
  /** the row clicked; its full record is loaded with GET /accounts/beneficiaries/:id */
  beneficiary: SavedBeneficiary | null;
  onClose: () => void;
  onDelete: (b: SavedBeneficiary) => void;
}) {
  const [details, setDetails] = useState<SavedBeneficiary | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!beneficiary) return;
    let cancelled = false;
    setDetails(beneficiary);
    setLoading(true);
    fetchSavedBeneficiary(beneficiary.id)
      .then((full) => !cancelled && setDetails({ ...beneficiary, ...full }))
      .catch(() => {
        // the row from the table is shown instead
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [beneficiary]);

  const b = details;
  const currency = b?.Currency?.symbol ?? "";
  const address = b ? addressLine(b) : null;
  const intermediary = b?.intermediaryBank as Record<string, unknown> | null | undefined;

  return (
    <Drawer
      opened={!!beneficiary}
      onClose={onClose}
      position="right"
      size={440}
      padding={0}
      withCloseButton={false}
      aria-label="Beneficiary details"
      classNames={{ content: styles.drawer, body: styles.drawerBody }}
    >
      {b && (
        <>
          <div className={styles.drawerHeader}>
            <span className={styles.drawerTitle}>Beneficiary details</span>
            <UnstyledButton className={styles.modalClose} onClick={onClose} aria-label="Close">
              <IconX size={20} color="#667085" />
            </UnstyledButton>
          </div>

          <div className={styles.drawerScroll}>
            <div className={styles.profile}>
              <span className={styles.avatarLg} aria-hidden="true">{savedInitials(b)}</span>
              <div className={styles.profileText}>
                <span className={styles.profileName}>{savedName(b)}</span>
                {b.alias && b.alias !== savedName(b) && (
                  <span className={styles.muted}>Alias: {b.alias}</span>
                )}
              </div>
              <StatusBadge status={b.status} />
            </div>

            <dl className={styles.detailList}>
              <Row label="Type">{b.type === "COMPANY" ? "Company" : "Individual"}</Row>
              <Row label="Currency">
                <span className={styles.currencyCell}>
                  <CountryFlag code={currencyFlagCode(currency, b.countryCode)} size={18} round />
                  {currency} {b.Currency?.name ? <span className={styles.muted}>· {b.Currency.name}</span> : null}
                </span>
              </Row>
              {b.createdAt && <Row label="Date added">{dayjs(b.createdAt).format("DD MMM YYYY, h:mm A")}</Row>}
            </dl>

            <h3 className={styles.drawerSection}>Account details</h3>
            <dl className={styles.detailList}>
              {ACCOUNT_ROWS.filter(([k]) => shown(b[k])).map(([k, label]) => (
                <Row key={k} label={label} mono={k !== "bankName" && k !== "mobileOperator"}>
                  {String(b[k])}
                </Row>
              ))}
              {loading && <Skeleton h={14} w="60%" />}
            </dl>

            <h3 className={styles.drawerSection}>Address</h3>
            <dl className={styles.detailList}>
              <Row label="Address">{address ?? <span className={styles.muted}>Not added</span>}</Row>
              {b.countryCode && <Row label="Country">{b.countryCode}</Row>}
            </dl>

            {intermediary && Object.values(intermediary).some(shown) && (
              <>
                <h3 className={styles.drawerSection}>Intermediary bank</h3>
                <dl className={styles.detailList}>
                  {shown(intermediary.name) && <Row label="Bank name">{String(intermediary.name)}</Row>}
                  {shown(intermediary.swiftBic) && <Row label="SWIFT / BIC" mono>{String(intermediary.swiftBic)}</Row>}
                  {shown(intermediary.country) && <Row label="Country">{String(intermediary.country)}</Row>}
                </dl>
              </>
            )}
          </div>

          <div className={styles.drawerFooter}>
            <button type="button" className={styles.dangerBtn} onClick={() => onDelete(b)}>
              <IconTrash size={16} />
              Delete beneficiary
            </button>
          </div>
        </>
      )}
    </Drawer>
  );
}

function Row({ label, mono, children }: { label: string; mono?: boolean; children: React.ReactNode }) {
  return (
    <div className={styles.detailRow}>
      <dt>{label}</dt>
      <dd data-mono={mono || undefined}>{children}</dd>
    </div>
  );
}
