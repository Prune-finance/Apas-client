"use client";

import { Loader } from "@mantine/core";

import {
  SelectInputWithInsideLabel,
  TextareaWithInsideLabel,
  TextInputWithInsideLabel,
} from "@/ui/components/InputWithLabel";
import { Icon } from "@/components/send-money/Icon";
import { UnsupportedCurrencyNote } from "@/components/send-money/UnsupportedCurrencyNote";
import { BankCheckMessage, bankFieldExtras } from "@/components/beneficiaries/BankCheck";
import { useBeneficiaryBank } from "@/lib/hooks/beneficiaries/useBeneficiaryBank";
import { useNgnBanks } from "@/lib/hooks/beneficiaries/useNgnBanks";
import { MOBILE_OPERATORS, methodFor, specFor } from "@/lib/data/beneficiaries/accountFields";
import { NAME_MAX, NARRATION_MAX, typedValue } from "@/lib/data/beneficiaries/beneficiaryForm";
import styles from "@/components/send-money/styles/styles.module.scss";
import { AddressFields, CountrySelect } from "./fields";
import { TransferForm } from "./transferForm";

/** The "Not available" card for a "to" currency beneficiaries can't be added for (e.g. NGN). */
export function BeneficiaryUnavailableCard({ currency }: { currency: string }) {
  return (
    <section className={`${styles.card} ${styles.cardRoomy}`} aria-labelledby="beneficiary-title">
      <div className={styles.fields}>
        <div className={styles.cardHead}>
          <h2 id="beneficiary-title" className={styles.cardTitle}>Beneficiary details</h2>
          <div className={styles.divider} />
        </div>
        <UnsupportedCurrencyNote currency={currency} />
      </div>
    </section>
  );
}

/**
 * Beneficiary details: the fields follow the "to" currency and the payment
 * method picked, then the narration and (where required) the address.
 */
export default function BeneficiaryDetailsCard({
  form,
  receiveCurrency,
  ngnBanks,
  ngnBankName,
  bankCheck,
  onChooseSaved,
}: {
  form: TransferForm;
  receiveCurrency: string | null;
  ngnBanks: ReturnType<typeof useNgnBanks>;
  ngnBankName: (code: string) => string;
  bankCheck: ReturnType<typeof useBeneficiaryBank>;
  onChooseSaved: () => void;
}) {
  const beneficiary = form.values.beneficiary;
  const beneficiarySpec = specFor(receiveCurrency);
  const fullDetails = !!beneficiarySpec.fullDetails;
  const beneficiaryMethod = methodFor(receiveCurrency, beneficiary.method);

  return (
    <section className={`${styles.card} ${styles.cardRoomy}`} aria-labelledby="beneficiary-title">
      <div className={styles.fields}>
        <div className={styles.cardHead}>
          <div className={styles.cardHeadRow}>
            <h2 id="beneficiary-title" className={styles.cardTitle}>Beneficiary details</h2>
            <button type="button" className={styles.linkBtn} onClick={onChooseSaved}>
              <Icon name="users" />
              <span className={styles.desktopOnly}>Choose saved beneficiary</span>
              <span className={styles.mobileOnly}>Saved beneficiary</span>
            </button>
          </div>
          <div className={styles.divider} />
        </div>

        {/* type, and how the money is paid when the currency has more than one way */}
        <div className={beneficiarySpec.methods.length > 1 ? styles.fieldRow : undefined}>
          <SelectInputWithInsideLabel
            label="Beneficiary type"
            data={[
              { value: "INDIVIDUAL", label: "Individual" },
              { value: "COMPANY", label: "Company" },
            ]}
            allowDeselect={false}
            rightSection={<Icon name="select-chevron" />}
            rightSectionPointerEvents="none"
            value={beneficiary.type}
            onChange={(v) => {
              if (!v) return;
              form.setFieldValue("beneficiary.type", v as typeof beneficiary.type);
              // the other type's name fields aren't checked any more
              ["firstName", "lastName", "companyName"].forEach((k) => form.clearFieldError(`beneficiary.${k}`));
            }}
          />
          {beneficiarySpec.methods.length > 1 && (
            <SelectInputWithInsideLabel
              label="Payment method"
              data={beneficiarySpec.methods.map((m) => ({ value: m.id, label: m.label }))}
              allowDeselect={false}
              rightSection={<Icon name="select-chevron" />}
              rightSectionPointerEvents="none"
              value={beneficiaryMethod.id}
              onChange={(m) => {
                if (!m) return;
                form.setFieldValue("beneficiary.method", m);
                Object.keys(form.errors)
                  .filter((k) => k.startsWith("beneficiary.account."))
                  .forEach((k) => form.clearFieldError(k));
              }}
            />
          )}
        </div>

        {beneficiary.type === "COMPANY" ? (
          <TextInputWithInsideLabel label="Company name" {...form.getInputProps("beneficiary.companyName")} />
        ) : (
          <div className={styles.fieldRow}>
            <TextInputWithInsideLabel label="First name" maxLength={NAME_MAX} {...form.getInputProps("beneficiary.firstName")} />
            <TextInputWithInsideLabel label="Last name" maxLength={NAME_MAX} {...form.getInputProps("beneficiary.lastName")} />
          </div>
        )}

        <div className={styles.fieldGrid}>
          {beneficiaryMethod.fields.map((f) =>
            f.input === "ngnBank" ? (
              <SelectInputWithInsideLabel
                key={f.key}
                label={ngnBanks.loading ? "Loading banks…" : f.label}
                withAsterisk={!f.optional}
                data={ngnBanks.banks.map((b) => ({ value: b.code, label: b.name }))}
                searchable
                nothingFoundMessage={ngnBanks.error ?? "No bank found"}
                rightSection={ngnBanks.loading ? <Loader size={14} color="#97ad05" /> : <Icon name="select-chevron" />}
                rightSectionPointerEvents="none"
                {...form.getInputProps(`beneficiary.account.${f.key}`)}
                onChange={(code: string | null) => {
                  form.setFieldValue("beneficiary.account.bankCode", code ?? "");
                  form.setFieldValue("beneficiary.account.bankName", code ? ngnBankName(code) : "");
                }}
              />
            ) : f.input === "operator" ? (
              <SelectInputWithInsideLabel
                key={f.key}
                label={f.label}
                withAsterisk={!f.optional}
                data={MOBILE_OPERATORS}
                rightSection={<Icon name="select-chevron" />}
                rightSectionPointerEvents="none"
                {...form.getInputProps(`beneficiary.account.${f.key}`)}
              />
            ) : (
              <TextInputWithInsideLabel
                key={f.key}
                label={f.label}
                withAsterisk={!f.optional}
                inputMode={f.check.kind === "digits" ? "numeric" : undefined}
                {...form.getInputProps(`beneficiary.account.${f.key}`)}
                // digits fields: only digits, up to their length (e.g. GBP sort code 6, account 8)
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  form.setFieldValue(`beneficiary.account.${f.key}`, typedValue(f, e.currentTarget.value))
                }
                {...bankFieldExtras(bankCheck, f.key, form.errors[`beneficiary.account.${f.key}`])}
              />
            )
          )}
          <TextInputWithInsideLabel label="Alias (optional)" {...form.getInputProps("beneficiary.alias")} />
          {fullDetails && (
            <>
              <TextInputWithInsideLabel label="Bank address (optional)" {...form.getInputProps("bank.address")} />
              <CountrySelect label="Bank country (optional)" {...form.getInputProps("bank.country")} />
            </>
          )}
        </div>
        <BankCheckMessage check={bankCheck} />

        {/* floating label like the other fields; required (asterisk) for every currency */}
        <TextareaWithInsideLabel
          label="Narration"
          maxLength={NARRATION_MAX}
          autosize
          minRows={2}
          {...form.getInputProps("narration")}
        />
      </div>

      {beneficiarySpec.addressRequired && (
        <div className={styles.fields}>
          <div className={styles.subTitleRow}>
            <h3 className={styles.subTitle}>Beneficiary address</h3>
            <span className={`${styles.badge} ${styles.badgeRequired}`}>Required</span>
          </div>
          <AddressFields form={form} prefix="beneficiary.address" />
        </div>
      )}
    </section>
  );
}
