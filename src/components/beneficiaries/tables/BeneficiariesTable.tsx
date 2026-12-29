"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, TableTd, TableTr } from "@mantine/core";
import { IconEye } from "@tabler/icons-react";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { savedCurrency, savedName } from "@/lib/data/beneficiaries/savedBeneficiary";
import {
  accountOf,
  amountText,
  bankOf,
  // categoryOf, categoryTone: the Category column is hidden for now
  lastPaymentOf,
  paidAtText,
  typeLabel,
} from "@/lib/data/beneficiaries/listRow";
import type { SavedBeneficiary } from "@/lib/data/beneficiaries/types";
import userIcon from "@/assets/icons/beneficiaries/user-01.svg";
import briefcaseIcon from "@/assets/icons/beneficiaries/briefcase-02.svg";
import sendIcon from "@/assets/icons/beneficiaries/send.svg";
import moreIcon from "@/assets/icons/beneficiaries/more.svg";
import slashIcon from "@/assets/icons/beneficiaries/slash-circle-01.svg";
import paymentsIcon from "@/assets/icons/beneficiaries/switch-vertical-02.svg";
import styles from "@/components/beneficiaries/styles/list.module.scss";

// Category is hidden for now: put "Category" back after "Type" (and its 93px width) with the cell below
const TABLE_HEAD = ["Beneficiary", "Bank account", "Type", /* "Category", */ "Currency", "Last payment", "Action"];
// Figma (936px): Category and Currency are 93px; the rest share what's left
const COLUMN_WIDTHS = [undefined, undefined, undefined, /* 93, */ 93, undefined, undefined];

/**
 * Saved beneficiaries (Figma 16422:248000). A name opens their details; Send
 * starts a payment in their currency; the menu views or deletes them.
 */
export default function BeneficiariesTable({ rows, loading, filtered, setViewing, setToDelete }: {
  rows: SavedBeneficiary[];
  loading: boolean;
  filtered: boolean;
  setViewing: (b: SavedBeneficiary | null) => void;
  setToDelete: (b: SavedBeneficiary | null) => void;
}) {
  // the row whose menu is open stays grey, as in the design
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const tableRows = rows.map((b) => {
    const name = savedName(b);
    const currency = savedCurrency(b);
    const bank = bankOf(b);
    const account = accountOf(b);
    // const category = categoryOf(b);
    const paid = lastPaymentOf(b, currency);
    return (
      <TableTr key={b.id} data-active={menuFor === b.id || undefined}>
        <TableTd>
          <button type="button" className={`${styles.nameBtn} ${styles.focusRing}`} onClick={() => setViewing(b)}>
            {name}
          </button>
        </TableTd>
        <TableTd>
          <span className={styles.stack}>
            <span>{bank || "—"}</span>
            {account && <span>{account}</span>}
          </span>
        </TableTd>
        <TableTd>
          <span className={styles.typeBadge}>
            <Image src={b.type === "COMPANY" ? briefcaseIcon : userIcon} alt="" width={12} height={12} />
            {typeLabel(b)}
          </span>
        </TableTd>
        {/* Category, hidden for now
        <TableTd>
          {category ? (
            <span className={styles.categoryBadge} data-tone={categoryTone(category)}>
              {category}
            </span>
          ) : (
            "—"
          )}
        </TableTd>
        */}
        <TableTd>
          <span className={styles.currency}>
            {/* the currency's flag: the beneficiary's countryCode is where they are */}
            <CountryFlag code={currencyFlagCode(currency)} size={16} round />
            {currency || "—"}
          </span>
        </TableTd>
        <TableTd>
          {paid ? (
            <span className={styles.stack}>
              <span className={styles.amount}>
                {amountText(paid.amount)} {paid.currency}
              </span>
              {paid.at && <span>{paidAtText(paid.at)}</span>}
            </span>
          ) : (
            "—"
          )}
        </TableTd>
        <TableTd>
          <span className={styles.actions}>
            <Link
              href={`/send-money?to=${encodeURIComponent(currency)}&beneficiary=${encodeURIComponent(b.id)}`}
              className={`${styles.sendBtn} ${styles.focusRing}`}
              aria-label={`Send money to ${name}`}
            >
              <Image src={sendIcon} alt="" width={16} height={16} />
              Send
            </Link>
            <Menu
              position="bottom-end"
              offset={4}
              withinPortal
              onOpen={() => setMenuFor(b.id)}
              onClose={() => setMenuFor((id) => (id === b.id ? null : id))}
              classNames={{ dropdown: styles.menu, item: styles.menuItem }}
            >
              <Menu.Target>
                <button type="button" className={`${styles.moreBtn} ${styles.focusRing}`} aria-label={`Actions for ${name}`}>
                  <Image src={moreIcon} alt="" width={16} height={16} />
                </button>
              </Menu.Target>
              <Menu.Dropdown>
                {/* Edit details, Change category and Deactivate need endpoints
                    that don't exist yet: they'll go here once they do */}
                <Menu.Item
                  component={Link}
                  href={`/beneficiaries/${encodeURIComponent(b.id)}`}
                  leftSection={<Image src={paymentsIcon} alt="" width={20} height={20} />}
                >
                  Open beneficiary
                </Menu.Item>
                <Menu.Item leftSection={<IconEye size={20} stroke={1.5} color="#1D2939" />} onClick={() => setViewing(b)}>
                  View details
                </Menu.Item>
                <Menu.Item
                  className={styles.menuItemDanger}
                  leftSection={<Image src={slashIcon} alt="" width={20} height={20} />}
                  onClick={() => setToDelete(b)}
                >
                  Delete beneficiary
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </span>
        </TableTd>
      </TableTr>
    );
  });

  return (
    <>
      <TableComponent
        head={TABLE_HEAD}
        rows={tableRows}
        loading={loading}
        columnWidths={COLUMN_WIDTHS}
        className={styles.table}
        verticalSpacing={0}
      />
      <EmptyTable
        rows={tableRows}
        loading={loading}
        title={filtered ? "No beneficiaries match" : "You have no beneficiaries yet"}
        text={
          filtered
            ? "Try another search or clear your filters."
            : "Add a beneficiary and they'll show here, ready to pick when you send money."
        }
      />
    </>
  );
}
