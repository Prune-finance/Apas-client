"use client";

import { ReactNode, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, NumberInput, Switch, Textarea, UnstyledButton } from "@mantine/core";
import { useForm, zodResolver } from "@mantine/form";
import { z } from "zod";

import { PrimaryBtn } from "@/ui/components/Buttons";
import CountryFlag from "@/ui/components/CountryFlag";
import {
  SelectInputWithInsideLabel,
  TextInputWithInsideLabel,
} from "@/ui/components/InputWithLabel";
import countries from "@/assets/countries.json";
import { Icon } from "./Icon";
import DocumentDetails, { isDocumentComplete, PaymentDocument } from "./DocumentDetails";
import ChooseBankModal, { DEPOSIT_BANKS } from "./ChooseBankModal";
import ReviewAndPay, { ReviewData } from "./ReviewAndPay";
import PaymentStatus, { openEvidencePicker, PaymentState, StatusData, TimelineStep } from "./PaymentStatus";
import dayjs from "dayjs";
import User from "@/lib/store/user";
import styles from "./styles.module.scss";

// Figma: Send Money (16007:180702) · full form (16007:181754)
// · document states (16022:193369, 16022:192614) · bank choice (16007:183726)

const CURRENCIES = [
  { code: "NGN", symbol: "₦" },
  { code: "USD", symbol: "$" },
  { code: "GBP", symbol: "£" },
  { code: "EUR", symbol: "€" },
  { code: "GHS", symbol: "₵" },
];
const symbolOf = (code: string) => CURRENCIES.find((c) => c.code === code)?.symbol ?? "";
const money = (value: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);

const COUNTRY_OPTIONS = (countries as { code: string; name: string; enabled: string }[])
  .filter((c) => c.enabled === "1")
  .map((c) => ({ value: c.code, label: c.name }));

const STEPS = ["Transfer details", "Review and Pay"];

/**
 * Exchange quote for the amount entered. There is no business-side quote/fee
 * endpoint yet, so this stays empty: "Recipient gets", the exchange rate,
 * transfer fee and total debit show "—" until the API is connected.
 */
type Quote = { receiveAmount: number; rate: number; fee: number; totalDebit: number };

/**
 * Bank found from the SWIFT/BIC or routing number (Figma 16007:181884).
 * Needs a lookup endpoint; until then nothing is shown under the field.
 */
type ResolvedBank = { name: string; address: string; rail: string; arrival: string };

const address = {
  line1: "",
  line2: "",
  city: "",
  postalCode: "",
  country: "",
};

const transferSchema = z.object({
  swiftCode: z.string().trim().min(1, "SWIFT/BIC or routing number is required"),
  beneficiaryName: z.string().trim().min(1, "Beneficiary name is required"),
  accountNumber: z.string().trim().min(1, "Beneficiary account number is required"),
  narration: z.string().trim().optional(),
});

type TransferValues = {
  swiftCode: string;
  beneficiaryName: string;
  accountNumber: string;
  narration: string;
  beneficiaryAddress: typeof address;
  intermediary: { bankName: string; bic: string; accountNumber: string; country: string };
  debtor: typeof address & { name: string };
  sender: typeof address & { name: string };
};

function Steps({ active }: { active: number }) {
  return (
    <div className={styles.steps}>
      {STEPS.map((label, i) => {
        const state = i < active ? "done" : i === active ? "current" : "upcoming";
        return (
          <div key={label} className={styles.step} aria-current={i === active ? "step" : undefined}>
            <div className={styles.stepTrack}>
              <span className={styles.stepLine} data-done={i <= active || undefined} />
              <span className={styles.stepDot} data-state={state}>{i + 1}</span>
              <span className={styles.stepLine} data-done={i < active || undefined} />
            </div>
            <span className={styles.stepLabel}>{label}</span>
          </div>
        );
      })}
    </div>
  );
}

function CurrencyPill({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <Menu position="bottom-start" withinPortal shadow="md">
      <Menu.Target>
        <UnstyledButton className={styles.currencyPill} aria-label={`${label}: ${value}`}>
          <CountryFlag code={value} size={16} round />
          {value}
          <Icon name="chevron-down" />
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        {CURRENCIES.map((c) => (
          <Menu.Item
            key={c.code}
            leftSection={<CountryFlag code={c.code} size={16} round />}
            onClick={() => onChange(c.code)}
            fz={12}
          >
            {c.code}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}

/** Country dropdown with the chosen country's flag on the left (Figma "Intermediary country") */
function CountrySelect({ label, ...props }: { label: string; value?: string } & Record<string, unknown>) {
  const value = props.value as string | undefined;
  return (
    <SelectInputWithInsideLabel
      label={label}
      data={COUNTRY_OPTIONS}
      searchable
      leftSection={value ? <CountryFlag code={value} size={24} round /> : undefined}
      leftSectionWidth={value ? 47 : undefined}
      rightSection={<Icon name="select-chevron" />}
      rightSectionPointerEvents="none"
      styles={value ? { label: { paddingLeft: 47 } } : undefined}
      {...props}
    />
  );
}

function SubSection({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <div className={styles.subSection}>
      <div className={styles.subHead}>
        <div className={styles.subTitleRow}>
          <h3 className={styles.subTitle}>{title}</h3>
          <span className={`${styles.badge} ${styles.badgeOptional}`}>Optional</span>
        </div>
        <div className={styles.divider} />
      </div>
      {note && (
        <div className={styles.infoNote}>
          <Icon name="info-circle" />
          <span>{note}</span>
        </div>
      )}
      {children}
    </div>
  );
}

export default function SendMoney() {
  const router = useRouter();
  const [active, setActive] = useState(0);

  const [sendCurrency, setSendCurrency] = useState("NGN");
  const [receiveCurrency, setReceiveCurrency] = useState("GBP");
  const [sendAmount, setSendAmount] = useState<number | string>("");
  const quote = null as Quote | null; // see Quote above
  const resolvedBank = null as ResolvedBank | null; // see ResolvedBank above

  const [showAddress, setShowAddress] = useState(false);
  const [moreDetails, setMoreDetails] = useState(false);

  const [documents, setDocuments] = useState<PaymentDocument[]>([]);
  const [expandedDoc, setExpandedDoc] = useState<string | null>(null);
  const [addingDoc, setAddingDoc] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [depositBank, setDepositBank] = useState<string | null>(null);
  const [proof, setProof] = useState<File | null>(null);
  const [accountExpired, setAccountExpired] = useState(false);
  // After "Submit payment": the API will report the real state; it starts as verifying
  const [paymentState, setPaymentState] = useState<PaymentState>("verifying");
  const [submittedAt, setSubmittedAt] = useState<dayjs.Dayjs | null>(null);
  const [evidenceAt, setEvidenceAt] = useState<dayjs.Dayjs | null>(null);
  const businessName =
    (User((s) => s.user) as { company?: { name?: string } } | null)?.company?.name ?? "";

  const form = useForm<TransferValues>({
    initialValues: {
      swiftCode: "",
      beneficiaryName: "",
      accountNumber: "",
      narration: "",
      beneficiaryAddress: { ...address },
      intermediary: { bankName: "", bic: "", accountNumber: "", country: "" },
      debtor: { ...address, name: "" },
      sender: { ...address, name: "" },
    },
    validate: zodResolver(transferSchema),
  });

  const amount = Number(sendAmount) || 0;

  const documentError = !submitted
    ? null
    : documents.length === 0
      ? "Add a document to continue"
      : documents.some((d) => !isDocumentComplete(d))
        ? "Choose a type and add a number for each document"
        : null;

  const swap = () => {
    setSendCurrency(receiveCurrency);
    setReceiveCurrency(sendCurrency);
  };

  const handleContinue = () => {
    setSubmitted(true);
    const formInvalid = form.validate().hasErrors;
    const docsInvalid = documents.length === 0 || documents.some((d) => !isDocumentComplete(d));
    if (docsInvalid && documents.length) {
      // open the first document still missing its type or number
      setExpandedDoc(documents.find((d) => !isDocumentComplete(d))?.id ?? null);
    }
    if (formInvalid || docsInvalid || !amount || sendCurrency === receiveCurrency) return;
    setBankOpen(true);
  };

  // Everything the "Review and Pay" step shows, from what was entered
  const reviewData = (): ReviewData => {
    const v = form.values;
    const countryName = (code: string) => COUNTRY_OPTIONS.find((c) => c.value === code)?.label ?? "";
    const joinAddress = (a: typeof address) =>
      [a.line1, a.line2, a.city, a.postalCode, countryName(a.country)].filter(Boolean).join(", ");
    const q = quote;
    // "Pay exactly" is the total debit (amount + fees); without a quote it falls back to the amount
    const payAmountText = `${symbolOf(sendCurrency)}${new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(q ? q.totalDebit : amount)}`;
    return {
      amountText: payAmountText,
      sendCurrency,
      depositBank: DEPOSIT_BANKS.find((b) => b.id === depositBank)?.name ?? "",
      virtualAccount: null, // returned by the API once connected
      beneficiary: {
        name: v.beneficiaryName,
        bank: resolvedBank?.name ?? "",
        accountLine: `${v.accountNumber}, ${v.swiftCode}`,
      },
      summary: [
        { label: "Guaranteed Exchange rate", value: q ? `${money(q.rate)} ${sendCurrency}` : "—" },
        { label: "Payment method", value: `${receiveCurrency} - Swift` },
        { label: "Total amount we’ll convert", value: `${money(amount)} ${sendCurrency}` },
        {
          label: "Fee percentage",
          value: (() => {
            const fee = DEPOSIT_BANKS.find((b) => b.id === depositBank)?.feePercent;
            return fee != null ? `${fee}%` : "—";
          })(),
        },
        { label: "Transaction fee", value: q ? `${money(q.fee)} ${sendCurrency}` : "—" },
      ],
      totalDebit: q ? `${money(q.totalDebit)} ${sendCurrency}` : "—",
      narration: v.narration,
      documents,
      sender: { name: v.sender.name || businessName || "—", accountLine: "" },
      onBehalf:
        moreDetails && v.debtor.name
          ? { name: v.debtor.name, accountNumber: "", swift: "", address: joinAddress(v.debtor) }
          : null,
      intermediary:
        moreDetails && v.intermediary.bankName
          ? {
              name: v.intermediary.bankName,
              swift: v.intermediary.bic,
              country: countryName(v.intermediary.country),
            }
          : null,
    };
  };

  const submitPayment = () => {
    // POST the payment here once the API is connected
    const now = dayjs();
    setSubmittedAt(now);
    setEvidenceAt(now);
    setPaymentState("verifying");
    setActive(2);
    window.scrollTo({ top: 0 });
  };

  const replaceEvidence = (file: File) => {
    // upload the new evidence here once the API is connected
    setProof(file);
    setEvidenceAt(dayjs());
    setPaymentState("verifying");
  };

  const startOver = () => {
    form.reset();
    setSendAmount("");
    setDocuments([]);
    setExpandedDoc(null);
    setAddingDoc(false);
    setSubmitted(false);
    setShowAddress(false);
    setMoreDetails(false);
    setDepositBank(null);
    setProof(null);
    setAccountExpired(false);
    setPaymentState("verifying");
    setActive(0);
    window.scrollTo({ top: 0 });
  };

  // Steps shown in the Status card for each state (the API's timeline replaces this)
  const timelineFor = (state: PaymentState): TimelineStep[] => {
    const at = submittedAt ? submittedAt.format("hh:mm A - DD MMM, YYYY") : undefined;
    const order: PaymentState[] = ["verifying", "action_required", "processing", "completed"];
    const reached = order.indexOf(state);
    const step = (title: string, doneFrom: number, currentAt: number[], time?: string): TimelineStep => ({
      title,
      time: reached >= doneFrom ? time : undefined,
      state: reached >= doneFrom ? "done" : currentAt.includes(reached) ? "current" : "upcoming",
    });
    return [
      step("Transaction initiated", 0, [], at),
      step("Deposit submitted", 0, [], at),
      step("Confirming deposit", 2, [0, 1]),
      step(state === "processing" ? "Transaction processing" : "Transaction in review", 3, [2]),
      step("Disbursement completed", 3, []),
    ];
  };

  const statusData = (): StatusData => {
    const r = reviewData();
    return {
      beneficiaryName: r.beneficiary.name,
      amountText: r.amountText,
      reference: null, // from the API
      depositBank: r.depositBank,
      amountReceived: null, // from the API once the deposit is matched
      evidence: proof,
      evidenceUploadedAt: evidenceAt ? evidenceAt.format("HH:mm") : null,
      details: [
        { label: "Amount", value: `${money(amount)} ${sendCurrency}` },
        { label: "Fee", value: quote ? `${money(quote.fee)} ${sendCurrency}` : "—" },
        { label: "Total debit", value: r.totalDebit },
        { label: "Beneficiary", value: r.beneficiary.name },
        { label: "Method", value: `${receiveCurrency} - Swift` },
        { label: "Estimated arrival", value: "—" },
      ],
      timeline: timelineFor(paymentState),
      rejection:
        paymentState === "action_required"
          ? {
              title: "Evidence rejected",
              message: "Upload a clearer screenshot or PDF showing the amount, date and account.",
              difference: null,
            }
          : undefined,
    };
  };

  const addressFields = (prefix: "beneficiaryAddress" | "debtor" | "sender", nameLabel?: string, country = "Country") => (
    <div className={styles.fieldGrid}>
      {nameLabel && <TextInputWithInsideLabel label={nameLabel} {...form.getInputProps(`${prefix}.name`)} />}
      <TextInputWithInsideLabel label="Address line 1" {...form.getInputProps(`${prefix}.line1`)} />
      <TextInputWithInsideLabel label="Address line 2" {...form.getInputProps(`${prefix}.line2`)} />
      <TextInputWithInsideLabel label="City" {...form.getInputProps(`${prefix}.city`)} />
      <TextInputWithInsideLabel label="Postal code" {...form.getInputProps(`${prefix}.postalCode`)} />
      <CountrySelect label={country} {...form.getInputProps(`${prefix}.country`)} />
    </div>
  );

  return (
    <main className={styles.page}>
      {/* Breadcrumb, title and progress */}
      <div className={styles.top}>
        <div className={styles.titleBlock}>
          <span className={styles.crumb}>
            Send Money
            {active === 1 && <span className={styles.crumbCurrent}>Review transaction</span>}
            {active === 2 && <span className={styles.crumbCurrent}>Payment status</span>}
          </span>
          <h1 className={styles.title}>{active >= 1 ? "Pay and Verify" : "Send Money"}</h1>
        </div>
        {/* the status page has no progress bar */}
        {active < 2 && <Steps active={active} />}
      </div>

      {active === 2 ? (
        <PaymentStatus state={paymentState} data={statusData()} onReplaceEvidence={replaceEvidence} />
      ) : active === 1 ? (
        <ReviewAndPay
          data={reviewData()}
          proof={proof}
          onProof={setProof}
          onEdit={() => setActive(0)}
          onExpiredChange={setAccountExpired}
        />
      ) : (
      <div className={styles.row}>
        <div className={styles.leftCol}>
          {/* You send ⇄ Recipient gets */}
          <section className={styles.card} aria-label="Amount">
            <div className={styles.amounts}>
              <div className={`${styles.amountCard} ${styles.amountCardSend}`}>
                <CurrencyPill label="Sending currency" value={sendCurrency} onChange={setSendCurrency} />
                <div className={styles.amountText}>
                  <span className={styles.amountLabel}>You send</span>
                  <NumberInput
                    aria-label="Amount you send"
                    variant="unstyled"
                    classNames={{ input: styles.amountInput }}
                    prefix={symbolOf(sendCurrency)}
                    placeholder={`${symbolOf(sendCurrency)}0`}
                    thousandSeparator=","
                    decimalScale={2}
                    allowNegative={false}
                    hideControls
                    value={sendAmount}
                    onChange={setSendAmount}
                  />
                </div>
              </div>

              <UnstyledButton className={styles.swap} onClick={swap} aria-label="Swap currencies">
                <Icon name="switch-horizontal" />
              </UnstyledButton>

              <div className={`${styles.amountCard} ${styles.amountCardReceive}`}>
                <div className={styles.amountText}>
                  <span className={styles.amountLabel}>Recipient gets</span>
                  <span className={styles.amountValue}>
                    {quote ? `${symbolOf(receiveCurrency)}${money(quote.receiveAmount)}` : "—"}
                  </span>
                </div>
                <CurrencyPill label="Receiving currency" value={receiveCurrency} onChange={setReceiveCurrency} />
              </div>
            </div>

            <div className={styles.quote}>
              <div className={styles.quoteItem}>
                <span className={styles.quoteLabel}>Exchange rate</span>
                <span className={styles.quoteValue}>
                  {quote ? `1 ${receiveCurrency} = ${money(quote.rate)} ${sendCurrency}` : "—"}
                </span>
              </div>
              <div className={styles.quoteItem}>
                <span className={styles.quoteLabel}>Transfer fee</span>
                <span className={styles.quoteValue}>{quote ? `${money(quote.fee)} ${sendCurrency}` : "—"}</span>
              </div>
              <div className={styles.quoteItem}>
                <span className={styles.quoteLabel}>Total debit</span>
                <span className={styles.quoteValue}>
                  {quote ? `${money(quote.totalDebit)} ${sendCurrency}` : "—"}
                </span>
              </div>
            </div>
          </section>

          {/* Beneficiary details (+ address) */}
          <section className={`${styles.card} ${styles.cardRoomy}`} aria-labelledby="beneficiary-title">
            <div className={styles.fields}>
              <div className={styles.cardHead}>
                <div className={styles.cardHeadRow}>
                  <h2 id="beneficiary-title" className={styles.cardTitle}>Beneficiary details</h2>
                  {/* Saved beneficiaries picker: design to follow */}
                  <button type="button" className={styles.linkBtn}>
                    <Icon name="users" />
                    Choose saved beneficiary
                  </button>
                </div>
                <div className={styles.divider} />
              </div>

              <TextInputWithInsideLabel label="SWIFT/BIC or routing number" {...form.getInputProps("swiftCode")} />

              {resolvedBank && (
                <div className={styles.resolvedBank}>
                  <span className={styles.resolvedIcon}><Icon name="bank" /></span>
                  <span className={styles.resolvedText}>
                    <span className={styles.resolvedName}>{resolvedBank.name}</span>
                    <span className={styles.resolvedAddress}>{resolvedBank.address}</span>
                    <span className={styles.resolvedMeta}>
                      <span className={styles.railBadge}><Icon name="flash" />{resolvedBank.rail}</span>
                      {resolvedBank.arrival}
                    </span>
                  </span>
                  <Icon name="chevron-right" />
                </div>
              )}

              <div className={styles.fieldRow}>
                <TextInputWithInsideLabel label="Beneficiary name" {...form.getInputProps("beneficiaryName")} />
                <TextInputWithInsideLabel label="Beneficiary account number" {...form.getInputProps("accountNumber")} />
              </div>
              <Textarea
                aria-label="Narration"
                placeholder="Narration"
                autosize
                minRows={2}
                classNames={{ input: styles.narration }}
                {...form.getInputProps("narration")}
              />

              {!showAddress && (
                <div className={styles.addressRow}>
                  <button type="button" className={styles.linkBtn} onClick={() => setShowAddress(true)}>
                    <Icon name="plus" />
                    Add beneficiary address
                  </button>
                  <span className={`${styles.badge} ${styles.badgeOptional}`}>Optional</span>
                </div>
              )}
            </div>

            {showAddress && (
              <div className={styles.fields}>
                <div className={styles.subTitleRow}>
                  <h3 className={styles.subTitle}>Beneficiary address</h3>
                  <span className={`${styles.badge} ${styles.badgeOptional}`}>Optional</span>
                </div>
                {addressFields("beneficiaryAddress")}
              </div>
            )}
          </section>

          {/* More payment details */}
          <section className={styles.moreCard} data-open={moreDetails || undefined}>
            <label className={styles.moreRow}>
              <span className={styles.moreText}>
                <span className={styles.moreTitle}>More payment details</span>
                <span className={styles.moreSub}>
                  Intermediary bank, paying on behalf of someone, sender details
                </span>
              </span>
              <Switch
                color="#97ad05"
                size="md"
                checked={moreDetails}
                onChange={(e) => setMoreDetails(e.currentTarget.checked)}
              />
            </label>

            {moreDetails && (
              <div className={styles.moreBody}>
                <SubSection
                  title="Intermediary bank"
                  note="Use only if the beneficiary bank needs a correspondent bank. Also on Fedwire/ABA"
                >
                  <div className={styles.fieldGrid}>
                    <TextInputWithInsideLabel label="Intermediary bank name" {...form.getInputProps("intermediary.bankName")} />
                    <TextInputWithInsideLabel label="Intermediary BIC" {...form.getInputProps("intermediary.bic")} />
                    <TextInputWithInsideLabel
                      label="Intermediary account number"
                      {...form.getInputProps("intermediary.accountNumber")}
                    />
                    <CountrySelect label="Intermediary country" {...form.getInputProps("intermediary.country")} />
                  </div>
                </SubSection>

                <SubSection
                  title="Ultimate debtor"
                  note="Use when paying on behalf of another party. Same fields on USD SWIFT, Fedwire/ABA and EUR."
                >
                  {addressFields("debtor", "Ultimate debtor name")}
                </SubSection>

                <SubSection
                  title="Sender Details"
                  note="Sender name is sometimes required whenever you are sending on behalf of someone. Prefilled from the business profile."
                >
                  {addressFields("sender", "Sender name")}
                </SubSection>
              </div>
            )}
          </section>
        </div>

        <DocumentDetails
          documents={documents}
          onChange={setDocuments}
          expandedId={expandedDoc}
          onExpand={setExpandedDoc}
          adding={addingDoc}
          onAdding={setAddingDoc}
          error={documentError}
        />
      </div>
      )}

      {/* Footer */}
      {active === 2 ? (
        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            {/* The receipt comes from the API once the payment completes */}
            <button type="button" className={styles.greyPill} disabled={paymentState !== "completed"}>
              <Icon name="download" />
              Download receipt
            </button>
            <button type="button" className={styles.greyPill} onClick={() => router.push("/transactions")}>
              View transaction details
            </button>
          </div>
          {paymentState === "action_required" ? (
            <PrimaryBtn text="Re-upload evidence" h={40} miw={201} fz={16} fw={500} action={openEvidencePicker} />
          ) : (
            <PrimaryBtn text="Send another payment" h={40} miw={201} fz={16} fw={500} action={startOver} />
          )}
        </div>
      ) : (
      <div className={styles.footer}>
        <div className={styles.footerLeft}>
          <button type="button" className={`${styles.pillBtn} ${styles.cancelBtn}`} onClick={() => router.back()}>
            Cancel
          </button>
          {/* Drafts aren't supported by the API yet */}
          <button type="button" className={`${styles.pillBtn} ${styles.laterBtn}`} disabled>
            Save and continue later
          </button>
        </div>
        {active === 1 ? (
          // Submitting needs the payment API; enabled once proof of payment is attached
          // and the one-time account hasn't expired
          <PrimaryBtn
            text="Submit payment"
            h={40}
            miw={159}
            fz={16}
            fw={500}
            disabled={!proof || accountExpired}
            action={submitPayment}
          />
        ) : (
          <PrimaryBtn text="Continue" h={40} w={126} fz={16} fw={500} action={handleContinue} />
        )}
      </div>
      )}

      <ChooseBankModal
        opened={bankOpen}
        onClose={() => setBankOpen(false)}
        onContinue={(bankId) => {
          setBankOpen(false);
          setDepositBank(bankId);
          setActive(1);
          window.scrollTo({ top: 0 });
        }}
      />
    </main>
  );
}
