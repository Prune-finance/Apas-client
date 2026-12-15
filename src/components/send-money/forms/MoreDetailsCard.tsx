"use client";

import { Switch } from "@mantine/core";

import { TextInputWithInsideLabel } from "@/ui/components/InputWithLabel";
import styles from "@/components/send-money/styles/styles.module.scss";
import { AddressFields, CountrySelect, SubSection } from "./fields";
import { TransferForm } from "./transferForm";

/**
 * "More payment details": the sender, and for USD (fullDetails) the
 * intermediary bank and the ultimate creditor / debtor. All optional.
 */
export default function MoreDetailsCard({
  form,
  open,
  onOpenChange,
  fullDetails,
}: {
  form: TransferForm;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fullDetails: boolean;
}) {
  return (
    <section className={styles.moreCard} data-open={open || undefined}>
      <label className={styles.moreRow}>
        <span className={styles.moreText}>
          <span className={styles.moreTitle}>More payment details</span>
          <span className={styles.moreSub}>
            {fullDetails
              ? "Intermediary bank, ultimate creditor, paying on behalf of someone, sender details"
              : "Sender details"}
          </span>
        </span>
        <Switch
          color="#97ad05"
          size="md"
          checked={open}
          onChange={(e) => onOpenChange(e.currentTarget.checked)}
        />
      </label>

      {open && (
        <div className={styles.moreBody}>
          {fullDetails && (
            <>
              <SubSection
                title="Intermediary bank"
                note="Use only if the beneficiary bank needs a correspondent bank. Also on Fedwire/ABA"
              >
                <div className={styles.fieldGrid}>
                  {/* only the SWIFT/BIC or routing number is required once the section is used */}
                  <TextInputWithInsideLabel label="Intermediary bank name" withAsterisk={false} {...form.getInputProps("intermediary.bankName")} />
                  <TextInputWithInsideLabel label="Intermediary SWIFT/BIC or Routing Number" withAsterisk {...form.getInputProps("intermediary.bic")} />
                  <TextInputWithInsideLabel
                    label="Intermediary account number"
                    withAsterisk={false}
                    {...form.getInputProps("intermediary.accountNumber")}
                  />
                  <TextInputWithInsideLabel label="Intermediary bank address" withAsterisk={false} {...form.getInputProps("intermediary.address")} />
                  <CountrySelect label="Intermediary country" withAsterisk={false} {...form.getInputProps("intermediary.country")} />
                </div>
              </SubSection>

              <SubSection
                title="Ultimate creditor"
                note="Use when the money is finally for another party than the beneficiary."
              >
                <AddressFields form={form} prefix="creditor" nameLabel="Ultimate creditor name" />
              </SubSection>

              <SubSection
                title="Ultimate debtor"
                note="Use when paying on behalf of another party. Same fields on USD SWIFT, Fedwire/ABA and EUR."
              >
                <AddressFields form={form} prefix="debtor" nameLabel="Ultimate debtor name" />
              </SubSection>
            </>
          )}

          <SubSection
            title="Sender Details"
            note="Sender name is sometimes required whenever you are sending on behalf of someone. Prefilled from the business profile."
          >
            <AddressFields form={form} prefix="sender" nameLabel="Sender name" />
          </SubSection>
        </div>
      )}
    </section>
  );
}
