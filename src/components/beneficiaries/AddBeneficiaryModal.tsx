"use client";

import { useEffect, useRef, useState } from "react";
import { Loader, Modal, Switch, UnstyledButton } from "@mantine/core";
import { useForm } from "@mantine/form";
import { IconX } from "@tabler/icons-react";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import {
  SelectInputWithInsideLabel,
  TextInputWithInsideLabel,
} from "@/ui/components/InputWithLabel";
import CountryFlag from "@/ui/components/CountryFlag";
import countries from "@/assets/countries.json";
import useNotification from "@/lib/hooks/notification";
import { BeneficiaryFormValues } from "@/lib/data/beneficiaries/types";
import {
  MOBILE_OPERATORS,
  canAddBeneficiary,
  methodFor,
  specFor,
} from "@/lib/data/beneficiaries/accountFields";
import {
  PartyValues,
  addressFieldRequired as req,
  beneficiaryRequest,
  emptyAccount,
  emptyParty,
  NAME_MAX,
  typedValue,
  validateBeneficiary,
  validateExtras,
} from "@/lib/data/beneficiaries/beneficiaryForm";
import { saveBeneficiary } from "@/lib/api/beneficiaries";
import { useNgnBanks } from "@/lib/hooks/beneficiaries/useNgnBanks";
import { apiErrorMessage } from "@/lib/api/errors";
import { UnsupportedCurrencyNote } from "@/components/send-money/UnsupportedCurrencyNote";
import { useBeneficiaryBank } from "@/lib/hooks/beneficiaries/useBeneficiaryBank";
import { BankCheckMessage, bankFieldExtras } from "./BankCheck";
import { bankCheckBlocks } from "@/lib/data/beneficiaries/bankCheck";
import { useFillBankName } from "@/lib/hooks/beneficiaries/useFillBankName";
import { useBeneficiaryCurrencies } from "@/lib/hooks/beneficiaries/useBeneficiaryCurrencies";
import styles from "@/components/beneficiaries/styles/styles.module.scss";

const COUNTRY_OPTIONS = countries.map((c) => ({
  value: c.code,
  label: c.name,
}));

const emptyValues = (currency: string): BeneficiaryFormValues => ({
  type: "INDIVIDUAL",
  firstName: "",
  lastName: "",
  companyName: "",
  alias: "",
  method: specFor(currency).methods[0].id,
  account: emptyAccount(),
  address: {
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
  },
});

/** USD only (CurrencySpec.fullDetails): all optional */
type ExtraValues = {
  bank: { address: string; country: string };
  intermediary: {
    bankName: string;
    bic: string;
    address: string;
    country: string;
  };
  creditor: PartyValues;
  debtor: PartyValues;
};

const emptyExtras = (): ExtraValues => ({
  bank: { address: "", country: "" },
  intermediary: { bankName: "", bic: "", address: "", country: "" },
  creditor: emptyParty(),
  debtor: emptyParty(),
});

export default function AddBeneficiaryModal({
  opened,
  onClose,
  onSaved,
  defaultCurrency,
}: {
  opened: boolean;
  onClose: () => void;
  /** after POST /beneficiaries: the page reloads the table */
  onSaved: (currency: string) => void;
  /** the currency filtered on, if any */
  defaultCurrency?: string | null;
}) {
  const { handleSuccess, handleError } = useNotification();
  // the "receive" currencies from /send-money/currencies
  const currencyList = useBeneficiaryCurrencies();
  // nothing picked, unless the list is filtered on a currency that can be added
  // (the first in the list was picked before: EGP, which can't be)
  const startCurrency = () =>
    defaultCurrency &&
    currencyList.codes.includes(defaultCurrency) &&
    canAddBeneficiary(defaultCurrency)
      ? defaultCurrency
      : "";
  const [currency, setCurrency] = useState(startCurrency);
  // USD: the bank's address, intermediary bank, ultimate creditor and debtor
  const [moreDetails, setMoreDetails] = useState(false);
  const moreDetailsRef = useRef(moreDetails);
  moreDetailsRef.current = moreDetails;
  const [saving, setSaving] = useState(false);

  // the validator reads these, so it always checks the fields on screen
  const currencyRef = useRef(currency);
  currencyRef.current = currency;

  const form = useForm<{ beneficiary: BeneficiaryFormValues } & ExtraValues>({
    initialValues: { beneficiary: emptyValues(currency), ...emptyExtras() },
    validate: (values) => {
      const full = !!specFor(currencyRef.current).fullDetails;
      const more = full && moreDetailsRef.current;
      return {
        ...validateBeneficiary(values.beneficiary, currencyRef.current),
        // the optional sections: checked only once something in them is filled
        ...validateExtras({
          bank: full ? values.bank : null,
          intermediary: more ? values.intermediary : null,
          creditor: more ? values.creditor : null,
          debtor: more ? values.debtor : null,
        }),
      };
    },
  });

  const spec = specFor(currency);
  const supported = canAddBeneficiary(currency);
  const b = form.values.beneficiary;
  const method = methodFor(currency, b.method);
  const ngnBanks = useNgnBanks(opened && currency === "NGN");
  // EUR: IBAN, GBP: account + sort code, USD: SWIFT + account or IBAN → POST /accounts/validate/dashboard.
  // The bank it finds fills in the bank name.
  const bankCheck = useBeneficiaryBank(
    opened && currency ? currency : "",
    method.id,
    b.account,
  );
  useFillBankName(bankCheck, b.account.bankName, (name) =>
    form.setFieldValue("beneficiary.account.bankName", name),
  );
  const ngnBankName = (code: string) =>
    ngnBanks.banks.find((x) => x.code === code)?.name ?? "";

  // each time it opens (or the list arrives): empty, in the currency filtered on
  useEffect(() => {
    if (!opened) return;
    const start = startCurrency();
    setCurrency(start);
    setMoreDetails(false);
    form.setValues({ beneficiary: emptyValues(start), ...emptyExtras() });
    form.clearErrors();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on open
  }, [opened, currencyList.codes.length]);

  // a new currency: its first method, and none of the old account details
  const changeCurrency = (next: string | null) => {
    if (!next || next === currency) return;
    setCurrency(next);
    form.setFieldValue("beneficiary.method", specFor(next).methods[0].id);
    form.setFieldValue("beneficiary.account", emptyAccount());
    form.clearErrors();
  };

  const save = async () => {
    if (!currency || !supported) return;
    if (form.validate().hasErrors || bankCheckBlocks(bankCheck)) return;
    setSaving(true);
    try {
      const v = form.values;
      await saveBeneficiary(
        beneficiaryRequest(v.beneficiary, currency, {
          bankNameFor: ngnBankName,
          extras: {
            bank: v.bank,
            intermediary: moreDetails ? v.intermediary : null,
            ultimateCreditor: moreDetails ? v.creditor : null,
            ultimateDebtor: moreDetails ? v.debtor : null,
          },
        }),
      );
      handleSuccess(
        "Beneficiary added",
        "You can now pick them when you send money.",
      );
      onSaved(currency);
      onClose();
    } catch (err) {
      handleError("Couldn't add the beneficiary", apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const path = (k: string) => `beneficiary.${k}`;

  const partyFields = (prefix: "creditor" | "debtor", nameLabel: string) => (
    <div className={styles.fieldGrid}>
      {/* only the name is required once the section is used */}
      <TextInputWithInsideLabel
        label={nameLabel}
        className={styles.full}
        withAsterisk
        {...form.getInputProps(`${prefix}.name`)}
      />
      <TextInputWithInsideLabel
        label="Address line 1"
        withAsterisk={false}
        {...form.getInputProps(`${prefix}.line1`)}
      />
      <TextInputWithInsideLabel
        label="Address line 2"
        withAsterisk={false}
        {...form.getInputProps(`${prefix}.line2`)}
      />
      <TextInputWithInsideLabel
        label="City"
        withAsterisk={false}
        {...form.getInputProps(`${prefix}.city`)}
      />
      <TextInputWithInsideLabel
        label="Postal code"
        withAsterisk={false}
        {...form.getInputProps(`${prefix}.postalCode`)}
      />
      <SelectInputWithInsideLabel
        label="Country"
        withAsterisk={false}
        data={COUNTRY_OPTIONS}
        searchable
        className={styles.full}
        {...form.getInputProps(`${prefix}.country`)}
      />
    </div>
  );

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      size={640}
      radius={16}
      padding={0}
      withCloseButton={false}
      closeOnClickOutside={!saving}
      aria-labelledby="add-beneficiary-title"
      classNames={{ content: styles.modal, body: styles.modalBody }}
    >
      <div className={styles.modalHeader}>
        <div>
          <h2 id="add-beneficiary-title" className={styles.modalTitle}>
            Add beneficiary
          </h2>
          <p className={styles.modalSub}>
            The details asked for depend on the currency you pay them in
          </p>
        </div>
        <UnstyledButton
          className={styles.modalClose}
          onClick={onClose}
          aria-label="Close"
        >
          <IconX size={20} color="#667085" />
        </UnstyledButton>
      </div>

      <div className={styles.modalScroll}>
        <section className={styles.formCard}>
          <div className={styles.fieldGrid}>
            <SelectInputWithInsideLabel
              label={currencyList.loading ? "Loading currencies…" : "Currency"}
              data={currencyList.options}
              value={currency || null}
              onChange={changeCurrency}
              allowDeselect={false}
              searchable
              nothingFoundMessage={
                currencyList.error
                  ? "Couldn't load the currencies"
                  : "No currency found"
              }
              rightSection={
                currencyList.loading ? (
                  <Loader size={14} color="#97ad05" />
                ) : undefined
              }
              leftSection={
                currency ? (
                  <CountryFlag
                    code={currencyList.flagCode(currency)}
                    size={24}
                    round
                  />
                ) : undefined
              }
              leftSectionWidth={currency ? 47 : undefined}
              styles={currency ? { label: { paddingLeft: 47 } } : undefined}
              renderOption={currencyList.renderOption}
              className={currency && !supported ? styles.full : undefined}
            />
            {(!currency || supported) && (
              <SelectInputWithInsideLabel
                label="Beneficiary type"
                data={[
                  { value: "INDIVIDUAL", label: "Individual" },
                  { value: "COMPANY", label: "Company" },
                ]}
                allowDeselect={false}
                value={b.type}
                onChange={(v) => {
                  if (!v) return;
                  form.setFieldValue(path("type"), v);
                  // the other type's name fields aren't checked any more
                  ["firstName", "lastName", "companyName"].forEach((k) =>
                    form.clearFieldError(path(k)),
                  );
                }}
              />
            )}
          </div>

          {currency && !supported && (
            <UnsupportedCurrencyNote currency={currency} />
          )}

          {(!currency || supported) && (
            <>
              {spec.methods.length > 1 && (
                <SelectInputWithInsideLabel
                  label="Payment method"
                  data={spec.methods.map((m) => ({
                    value: m.id,
                    label: m.label,
                  }))}
                  allowDeselect={false}
                  value={method.id}
                  onChange={(v) => {
                    if (!v) return;
                    form.setFieldValue(path("method"), v);
                    form.clearErrors();
                  }}
                />
              )}

              <div className={styles.fieldGrid}>
                {b.type === "COMPANY" ? (
                  <TextInputWithInsideLabel
                    label="Company name"
                    className={styles.full}
                    {...form.getInputProps(path("companyName"))}
                  />
                ) : (
                  <>
                    <TextInputWithInsideLabel
                      label="First name"
                      maxLength={NAME_MAX}
                      {...form.getInputProps(path("firstName"))}
                    />
                    <TextInputWithInsideLabel
                      label="Last name"
                      maxLength={NAME_MAX}
                      {...form.getInputProps(path("lastName"))}
                    />
                  </>
                )}

                {method.fields.map((f) =>
                  f.input === "ngnBank" ? (
                    <SelectInputWithInsideLabel
                      key={f.key}
                      label={ngnBanks.loading ? "Loading banks…" : f.label}
                      withAsterisk={!f.optional}
                      data={ngnBanks.banks.map((x) => ({
                        value: x.code,
                        label: x.name,
                      }))}
                      searchable
                      nothingFoundMessage={ngnBanks.error ?? "No bank found"}
                      rightSection={
                        ngnBanks.loading ? (
                          <Loader size={14} color="#97ad05" />
                        ) : undefined
                      }
                      {...form.getInputProps(path(`account.${f.key}`))}
                      onChange={(code: string | null) => {
                        form.setFieldValue(
                          path("account.bankCode"),
                          code ?? "",
                        );
                        form.setFieldValue(
                          path("account.bankName"),
                          code ? ngnBankName(code) : "",
                        );
                      }}
                    />
                  ) : f.input === "operator" ? (
                    <SelectInputWithInsideLabel
                      key={f.key}
                      label={f.label}
                      withAsterisk={!f.optional}
                      data={MOBILE_OPERATORS}
                      {...form.getInputProps(path(`account.${f.key}`))}
                    />
                  ) : (
                    <TextInputWithInsideLabel
                      key={f.key}
                      label={f.label}
                      withAsterisk={!f.optional}
                      inputMode={
                        f.check.kind === "digits" ? "numeric" : undefined
                      }
                      {...form.getInputProps(path(`account.${f.key}`))}
                      // digits fields: only digits, up to their length (e.g. GBP sort code 6, account 8)
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        form.setFieldValue(
                          path(`account.${f.key}`),
                          typedValue(f, e.currentTarget.value),
                        )
                      }
                      {...bankFieldExtras(
                        bankCheck,
                        f.key,
                        form.errors[path(`account.${f.key}`)],
                      )}
                    />
                  ),
                )}

                <TextInputWithInsideLabel
                  label="Alias (optional)"
                  {...form.getInputProps(path("alias"))}
                />
                {spec.fullDetails && (
                  <>
                    <TextInputWithInsideLabel
                      label="Bank address (optional)"
                      {...form.getInputProps("bank.address")}
                    />
                    <SelectInputWithInsideLabel
                      label="Bank country (optional)"
                      data={COUNTRY_OPTIONS}
                      searchable
                      {...form.getInputProps("bank.country")}
                    />
                  </>
                )}
              </div>
              <BankCheckMessage check={bankCheck} />
            </>
          )}
        </section>

        {(!currency || supported) && spec.addressRequired && (
          <section className={styles.formCard}>
            <div className={styles.subTitleRow}>
              <h3 className={styles.subTitle}>Beneficiary address</h3>
              <span className={styles.badgeRequired}>Required</span>
            </div>
            <div className={styles.fieldGrid}>
              <TextInputWithInsideLabel
                label="Address line 1"
                withAsterisk={req("line1")}
                {...form.getInputProps(path("address.line1"))}
              />
              <TextInputWithInsideLabel
                label="Address line 2"
                withAsterisk={req("line2")}
                {...form.getInputProps(path("address.line2"))}
              />
              <TextInputWithInsideLabel
                label="City"
                withAsterisk={req("city")}
                {...form.getInputProps(path("address.city"))}
              />
              <TextInputWithInsideLabel
                label="State / region"
                withAsterisk={req("state")}
                {...form.getInputProps(path("address.state"))}
              />
              <TextInputWithInsideLabel
                label="Postal code"
                withAsterisk={req("postalCode")}
                {...form.getInputProps(path("address.postalCode"))}
              />
              <SelectInputWithInsideLabel
                label="Country"
                withAsterisk={req("country")}
                data={COUNTRY_OPTIONS}
                searchable
                {...form.getInputProps(path("address.country"))}
              />
            </div>
          </section>
        )}

        {supported && spec.fullDetails && (
          <section className={styles.formCard}>
            <label className={styles.subTitleRow}>
              <h3 className={styles.subTitle}>More details</h3>
              <Switch
                color="#97ad05"
                size="md"
                checked={moreDetails}
                onChange={(e) => setMoreDetails(e.currentTarget.checked)}
                aria-label="More details"
              />
            </label>
            {moreDetails && (
              <>
                <div className={styles.subTitleRow}>
                  <h3 className={styles.subTitle}>Intermediary bank</h3>
                  <span className={styles.badgeOptional}>Optional</span>
                </div>
                <div className={styles.fieldGrid}>
                  <TextInputWithInsideLabel
                    label="Intermediary bank name"
                    withAsterisk={false}
                    {...form.getInputProps("intermediary.bankName")}
                  />
                  <TextInputWithInsideLabel
                    label="Intermediary SWIFT/BIC or Routing Number"
                    withAsterisk
                    {...form.getInputProps("intermediary.bic")}
                  />
                  <TextInputWithInsideLabel
                    label="Intermediary bank address"
                    withAsterisk={false}
                    {...form.getInputProps("intermediary.address")}
                  />
                  <SelectInputWithInsideLabel
                    label="Intermediary country"
                    withAsterisk={false}
                    data={COUNTRY_OPTIONS}
                    searchable
                    {...form.getInputProps("intermediary.country")}
                  />
                </div>

                <div className={styles.subTitleRow}>
                  <h3 className={styles.subTitle}>Ultimate creditor</h3>
                  <span className={styles.badgeOptional}>Optional</span>
                </div>
                {partyFields("creditor", "Ultimate creditor name")}

                <div className={styles.subTitleRow}>
                  <h3 className={styles.subTitle}>Ultimate debtor</h3>
                  <span className={styles.badgeOptional}>Optional</span>
                </div>
                {partyFields("debtor", "Ultimate debtor name")}
              </>
            )}
          </section>
        )}
      </div>

      <div className={styles.modalFooter}>
        <SecondaryBtn
          text="Cancel"
          action={onClose}
          fw={600}
          disabled={saving}
        />
        <PrimaryBtn
          text="Save beneficiary"
          action={save}
          disabled={!currency || !supported}
          loading={saving}
          fw={600}
        />
      </div>
    </Modal>
  );
}
