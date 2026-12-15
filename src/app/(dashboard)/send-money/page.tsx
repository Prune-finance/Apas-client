"use client";

import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IconCheck } from "@tabler/icons-react";
import { Loader, Menu, NumberInput, Switch, UnstyledButton } from "@mantine/core";
import { useForm } from "@mantine/form";

import { PrimaryBtn } from "@/ui/components/Buttons";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import {
  SelectInputWithInsideLabel,
  TextareaWithInsideLabel,
  TextInputWithInsideLabel,
} from "@/ui/components/InputWithLabel";
import countries from "@/assets/countries.json";
import { Icon } from "@/components/send-money/Icon";
import DocumentDetails, {
  isDocumentComplete,
  PaymentDocument,
} from "@/components/send-money/DocumentDetails";
import useNotification from "@/lib/hooks/notification";
// Bank check: POST /accounts/validate/dashboard (EUR IBAN, GBP account number + sort code)
import { useBeneficiaryBank } from "@/lib/hooks/beneficiaries/useBeneficiaryBank";
import { BankCheckMessage, bankFieldExtras } from "@/components/beneficiaries/BankCheck";
import { bankCheckBlocks } from "@/lib/data/beneficiaries/bankCheck";
import { useFillBankName } from "@/lib/hooks/beneficiaries/useFillBankName";
import { BeneficiaryFormValues } from "@/lib/data/beneficiaries/types";
import { MOBILE_OPERATORS, canAddBeneficiary, methodFor, specFor } from "@/lib/data/beneficiaries/accountFields";
import { PartyValues, addressFieldRequired, beneficiaryDisplayName, beneficiaryRequest, cleanCode, emptyAccount, emptyParty, NAME_MAX, NARRATION_MAX, typedValue, validateBeneficiary, validateExtras } from "@/lib/data/beneficiaries/beneficiaryForm";
import { saveBeneficiary } from "@/lib/api/beneficiaries";
import { useNgnBanks } from "@/lib/hooks/beneficiaries/useNgnBanks";
import { UnsupportedCurrencyNote } from "@/components/send-money/UnsupportedCurrencyNote";
import { apiErrorMessage } from "@/lib/api/errors";
import { toCountryCode } from "@/lib/data/send-money/country";
import { CollectionBank, SenderProfile, Transfer, TransferRequest } from "@/lib/data/send-money/types";
import { fetchSenderProfile, saveTransferDraft, submitTransfer } from "@/lib/api/send-money";
import ChooseBankModal from "@/components/send-money/ChooseBankModal";
import SavedBeneficiariesModal from "@/components/send-money/SavedBeneficiariesModal";
import { SavedBeneficiary } from "@/lib/data/beneficiaries/types";
import { fetchSavedBeneficiary } from "@/lib/api/beneficiaries";
import { savedToForm } from "@/lib/data/beneficiaries/savedBeneficiary";
import AuthorizeModal from "@/components/send-money/AuthorizeModal";
import { convert, minReceiveFor, quoteFor } from "@/lib/data/send-money/currency";
import { CurrencyAnchor, PillCurrency } from "@/lib/data/send-money/types";
import { RATE_REFRESH_SECONDS } from "@/lib/data/send-money/rates";
import { useCurrencyLists } from "@/lib/hooks/send-money/useCurrencyLists";
import { useSendMoneyRate } from "@/lib/hooks/send-money/useSendMoneyRate";
import { uploadSendMoneyDocument, deleteSendMoneyDocument } from "@/lib/api/send-money";
import { parseError } from "@/lib/actions/auth";
import ReviewAndPay, { ReviewData } from "@/components/send-money/ReviewAndPay";
import PaymentStatus, { openEvidencePicker, PaymentState, StatusData, TimelineStep } from "@/components/send-money/PaymentStatus";
import dayjs from "dayjs";
import User from "@/lib/store/user";
import styles from "@/components/send-money/styles/styles.module.scss";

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

const address = {
  line1: "",
  line2: "",
  city: "",
  postalCode: "",
  country: "",
};

const emptyBeneficiary = (): BeneficiaryFormValues => ({
  type: "INDIVIDUAL",
  firstName: "",
  lastName: "",
  companyName: "",
  alias: "",
  method: "",
  account: emptyAccount(),
  address: { ...address, state: "" },
});

type TransferValues = {
  /** what the beneficiary is paid to: fields depend on the "to" currency (beneficiaryForm.ts) */
  beneficiary: BeneficiaryFormValues;
  narration: string;
  /** USD only (fullDetails): the beneficiary bank's address and country */
  bank: { address: string; country: string };
  intermediary: { bankName: string; bic: string; accountNumber: string; address: string; country: string };
  /** USD only: who is finally paid, and who pays (on behalf of) */
  creditor: PartyValues;
  debtor: PartyValues;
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

/**
 * How small an amount's text must get to fit its card: by its length as shown
 * ("₦111,111,111,111.00"). Short amounts keep the full size.
 */
const amountFit = (symbol: string, value: string | number | undefined | null) => {
  const raw = String(value ?? "").replace(/[^\d.]/g, "");
  if (!raw) return undefined;
  const [whole, decimals] = raw.split(".");
  const shown =
    symbol.length + whole.length + Math.floor((whole.length - 1) / 3) + (decimals != null ? decimals.length + 1 : 0);
  return shown <= 11 ? undefined : shown <= 14 ? "md" : shown <= 17 ? "sm" : "xs";
};

/**
 * Currency picker. Empty until a currency is picked; the list is fetched when
 * it opens (`onOpen`), with a loader meanwhile.
 */
function CurrencyPill({
  value,
  onChange,
  onOpen,
  label,
  currencies,
  loading,
  error,
  preloading,
}: {
  value: string | null;
  onChange: (v: string) => void;
  onOpen: () => void;
  label: string;
  currencies: PillCurrency[];
  loading?: boolean;
  error?: string | null;
  /** the default currency is still being fetched: a spinner instead of "Select" */
  preloading?: boolean;
}) {
  return (
    <Menu position="bottom-start" withinPortal shadow="md" onOpen={onOpen}>
      <Menu.Target>
        <UnstyledButton
          className={styles.currencyPill}
          data-empty={!value || undefined}
          aria-label={`${label}: ${value ?? "not selected"}`}
        >
          {value ? (
            <CountryFlag
              code={currencyFlagCode(value, currencies.find((c) => c.code === value)?.countryCode)}
              size={16}
              round
            />
          ) : preloading ? (
            <Loader size={12} color="#97ad05" aria-hidden />
          ) : null}
          {value ?? (preloading ? "Loading" : "Select")}
          <Icon name="chevron-down" />
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown miw={140}>
        {loading ? (
          <div className={styles.currencyLoading} role="status">
            <Loader size={14} color="#97ad05" />
            Fetching currencies…
          </div>
        ) : error ? (
          <Menu.Item disabled fz={12} c="#d92d20">{error}</Menu.Item>
        ) : !currencies.length ? (
          <Menu.Item disabled fz={12}>No currencies available</Menu.Item>
        ) : (
          // the picked currency is always listed, and marked
          (value && !currencies.some((c) => c.code === value)
            ? [{ code: value } as PillCurrency, ...currencies]
            : currencies
          ).map((c) => {
            const selected = c.code === value;
            return (
              <Menu.Item
                key={c.code}
                className={styles.currencyItem}
                data-selected={selected || undefined}
                aria-current={selected || undefined}
                leftSection={<CountryFlag code={currencyFlagCode(c.code, c.countryCode)} size={16} round />}
                rightSection={selected ? <IconCheck size={14} color="#97ad05" aria-hidden /> : undefined}
                onClick={() => onChange(c.code)}
                fz={12}
                title={c.name}
                fw={selected ? 600 : undefined}
              >
                {c.code}
              </Menu.Item>
            );
          })
        )}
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

/**
 * The account to pay into, from the submitted transfer. Its shape wasn't in a
 * sample yet, so the usual field names are read.
 */
function virtualAccountOf(transfer: Transfer | null) {
  const va = transfer?.virtualAccount as Record<string, unknown> | null | undefined;
  if (!va) return null;
  const s = (...keys: string[]) => {
    for (const k of keys) if (typeof va[k] === "string" && va[k]) return va[k] as string;
    return "";
  };
  return {
    accountNumber: s("accountNumber", "number"),
    accountName: s("accountName", "name"),
    reference: s("reference", "narration") || transfer?.reference || "",
  };
}

export default function SendMoney() {
  const router = useRouter();
  const [active, setActive] = useState(0);

  // filled with defaults on load (see "Preloaded currencies" below)
  const [sendCurrency, setSendCurrency] = useState<string | null>(null);
  const [receiveCurrency, setReceiveCurrency] = useState<string | null>(null);
  const [sendAmount, setSendAmount] = useState<number | string>("");
  // Either amount can be typed; the other is worked out from the rate.
  // The side typed last stays as entered when the rate refreshes.
  const [receiveInput, setReceiveInput] = useState<number | string>("");
  const [typedSide, setTypedSide] = useState<"send" | "receive">("send");

  // Lists:
  // - first pick: GET /send-money/currencies (send and receive lists)
  // - other side: /send-money/currency-options?from=<pick> (or ?to=<pick>)
  // Both are loaded on arrival to preselect a pair; opening a picker reuses them
  // (or tries again if a call failed).
  const [anchor, setAnchor] = useState<CurrencyAnchor | null>(null);
  const currencyLists = useCurrencyLists();
  const { load: loadCurrencies, get: listsFor } = currencyLists;

  // which call fills a side's picker: the first pick's list, or the pairs for it
  const sourceFor = (side: "from" | "to") => (!anchor || anchor.side === side ? null : anchor);
  const pickerList = (side: "from" | "to") => {
    const state = listsFor(sourceFor(side));
    return { ...state, items: side === "from" ? state.send : state.receive };
  };
  const sendPicker = pickerList("from");
  const receivePicker = pickerList("to");

  // the pairs for the first pick (rate, fees, limits until the live rate answers)
  const anchorOptions = anchor ? listsFor(anchor).options : [];
  const pair =
    anchorOptions.find((o) => o.from === sendCurrency && o.to === receiveCurrency) ?? null;

  /**
   * Picking a currency. The first pick (or changing it) becomes the anchor; if
   * the other side was already chosen and doesn't pair with it, it's cleared.
   */
  // While a new first pick's pairs load, the other side may not pair with it:
  // no rate is fetched until they answer (else e.g. EUR → EGP gets asked for).
  const [checkingPair, setCheckingPair] = useState(false);
  // only the latest pick's answer counts, if two are in flight
  const pickRequest = useRef(0);

  const pick = (side: "from" | "to", code: string) => {
    userPicked.current = true;
    if (side === "from") setSendCurrency(code);
    else setReceiveCurrency(code);
    if (anchor && anchor.side !== side) return; // second pick: from the anchor's own list
    const next = { side, code };
    setAnchor(next);
    const id = ++pickRequest.current;
    setCheckingPair(true);
    loadCurrencies(next).then((lists) => {
      if (id !== pickRequest.current) return;
      setCheckingPair(false);
      const setOther = side === "from" ? setReceiveCurrency : setSendCurrency;
      if (!lists) {
        // the pairs couldn't load: don't keep a pair that may not exist
        setOther(null);
        return;
      }
      const offered = (side === "from" ? lists.receive : lists.send).filter((c) => c.code !== code);
      // keep the other side if it pairs with the pick, else the first currency offered
      setOther((current) =>
        current && offered.some((c) => c.code === current) ? current : offered[0]?.code ?? null
      );
    });
  };
  // Preloaded currencies: on arrival, the first sending currency, then the first
  // receiving currency it pairs with. Anything the user picks meanwhile wins.
  const userPicked = useRef(false);
  const [preloading, setPreloading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    // the dashboard calculator links here with ?from=&to=&amount=
    const query = new URLSearchParams(window.location.search);
    const wantFrom = query.get("from")?.toUpperCase();
    const wantTo = query.get("to")?.toUpperCase();
    const wantAmount = Number(query.get("amount"));
    if (wantAmount > 0) setSendAmount(wantAmount);
    (async () => {
      const all = await loadCurrencies(null);
      // a currency from the link is used only if it's offered
      const from =
        all?.send.find((c) => c.code === wantFrom)?.code ?? all?.send[0]?.code;
      if (cancelled || userPicked.current || !from) return;
      const anchorFrom = { side: "from" as const, code: from };
      setSendCurrency(from);
      setAnchor(anchorFrom);
      const pairs = await loadCurrencies(anchorFrom);
      const offered = pairs?.receive.filter((c) => c.code !== from) ?? [];
      const to = offered.find((c) => c.code === wantTo)?.code ?? offered[0]?.code;
      if (cancelled || userPicked.current || !to) return;
      setReceiveCurrency(to);
    })().finally(() => {
      if (!cancelled) setPreloading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [loadCurrencies]);

  const pickSend = (code: string) => pick("from", code);
  const pickReceive = (code: string) => pick("to", code);

  // Live rate once both are picked: GET /send-money/rates?from=&to=, every RATE_REFRESH_SECONDS (90s)
  const rateReady = !!sendCurrency && !!receiveCurrency && !checkingPair;
  // the side waiting on the new pick's pairs: its pill shows a spinner meanwhile
  const checkingSide = checkingPair && anchor ? (anchor.side === "from" ? "to" : "from") : null;
  const {
    direction: liveRate,
    loading: rateLoading,
    error: rateError,
    label: rateCountdown,
  } = useSendMoneyRate(
    rateReady ? sendCurrency : null,
    rateReady ? receiveCurrency : null,
    // after Continue the quote is locked: no more refreshes
    active !== 0
  );
  // the live rate wins; the options' figures cover the moment before it answers
  const rateInfo = liveRate ?? pair;
  const symbolFor = (code: string | null) => {
    if (!code) return "";
    for (const l of Object.values(currencyLists.all)) {
      const found = [...l.send, ...l.receive].find((c) => c.code === code)?.symbol;
      if (found) return found;
    }
    return symbolOf(code);
  };

  const [moreDetails, setMoreDetails] = useState(false);
  // for the form's validation, which is set up once
  const receiveCurrencyRef = useRef(receiveCurrency);
  receiveCurrencyRef.current = receiveCurrency;
  const moreDetailsRef = useRef(moreDetails);
  moreDetailsRef.current = moreDetails;

  const [documents, setDocuments] = useState<PaymentDocument[]>([]);
  const [expandedDoc, setExpandedDoc] = useState<string | null>(null);
  const [addingDoc, setAddingDoc] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  // POST /send-money/transfers: the saved draft, and what it was saved with
  const [draft, setDraft] = useState<Transfer | null>(null);
  const [draftSignature, setDraftSignature] = useState<string | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  // POST /send-money/transfers/:id/submit (bank + PIN)
  const [submittingTransfer, setSubmittingTransfer] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);
  // the authorisation PIN, kept for the payment request once the API exists
  const [authPin, setAuthPin] = useState<string | null>(null);
  const [bankOpen, setBankOpen] = useState(false);
  const [depositBank, setDepositBank] = useState<CollectionBank | null>(null);
  const [proof, setProof] = useState<File | null>(null);
  // proof of payment upload (POST /send-money/documents, purpose PROOF_OF_PAYMENT)
  const [proofUpload, setProofUpload] = useState<"uploading" | "uploaded" | "failed">("uploaded");
  const [proofError, setProofError] = useState<string | null>(null);
  const [proofDocumentId, setProofDocumentId] = useState<string | null>(null);
  const [accountExpired, setAccountExpired] = useState(false);
  // After "Submit payment": the API will report the real state; it starts as verifying
  const [paymentState, setPaymentState] = useState<PaymentState>("verifying");
  const [submittedAt, setSubmittedAt] = useState<dayjs.Dayjs | null>(null);
  const [evidenceAt, setEvidenceAt] = useState<dayjs.Dayjs | null>(null);
  const businessName =
    (User((s) => s.user) as { company?: { name?: string } } | null)?.company?.name ?? "";

  const form = useForm<TransferValues>({
    initialValues: {
      beneficiary: emptyBeneficiary(),
      narration: "",
      bank: { address: "", country: "" },
      intermediary: { bankName: "", bic: "", accountNumber: "", address: "", country: "" },
      creditor: emptyParty(),
      debtor: emptyParty(),
      sender: { ...address, name: "" },
    },
    // the beneficiary's fields follow the "to" currency, read at validation time
    validate: (values) => {
      const full = !!specFor(receiveCurrencyRef.current).fullDetails;
      const more = full && moreDetailsRef.current;
      return {
        ...validateBeneficiary(values.beneficiary, receiveCurrencyRef.current),
        // required for every currency
        ...(!values.narration.trim()
          ? { narration: "Narration is required" }
          : values.narration.trim().length > NARRATION_MAX
            ? { narration: `Narration must be at most ${NARRATION_MAX} characters` }
            : {}),
        // the optional sections (USD): checked only once something in them is filled
        ...validateExtras({
          bank: full ? values.bank : null,
          intermediary: more ? values.intermediary : null,
          creditor: more ? values.creditor : null,
          debtor: more ? values.debtor : null,
        }),
      };
    },
  });

  // GET /send-money/sender-profile: the business sending the money. It fills
  // the sender fields (still editable) and the sender in the transfer.
  const [senderProfile, setSenderProfile] = useState<SenderProfile | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetchSenderProfile()
      .then((p) => {
        if (cancelled) return;
        setSenderProfile(p);
        const current = form.getValues().sender;
        // only fill what hasn't been typed yet
        const fill = { name: p.name, ...p.addressParts } as Record<string, string>;
        Object.entries(fill).forEach(([key, value]) => {
          if (value && !current[key as keyof typeof current])
            form.setFieldValue(`sender.${key}` as "sender.name", value);
        });
      })
      .catch(() => {
        // no profile: the business name from the session is used instead
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on load
  }, []);


  // The beneficiary: fields for the "to" currency and the method picked
  const beneficiary = form.values.beneficiary;
  const beneficiarySpec = specFor(receiveCurrency);
  // USD: the extra details (bank address, intermediary, ultimate creditor / debtor)
  const fullDetails = !!beneficiarySpec.fullDetails;
  const showExtras = moreDetails && fullDetails;
  const beneficiarySupported = canAddBeneficiary(receiveCurrency);
  const beneficiaryMethod = methodFor(receiveCurrency, beneficiary.method);
  const ngnBanks = useNgnBanks(receiveCurrency === "NGN");
  const ngnBankName = (code: string) => ngnBanks.banks.find((b) => b.code === code)?.name ?? "";

  // EUR: the IBAN, GBP: account number + sort code → POST /accounts/validate/dashboard.
  // The bank it finds fills in the bank name.
  const bankCheck = useBeneficiaryBank(receiveCurrency ?? "", beneficiaryMethod.id, beneficiary.account);
  useFillBankName(bankCheck, beneficiary.account.bankName, (name) =>
    form.setFieldValue("beneficiary.account.bankName", name)
  );

  // a new "to" currency: its first method, and none of the old account details
  useEffect(() => {
    form.setFieldValue("beneficiary.method", specFor(receiveCurrency).methods[0].id);
    form.setFieldValue("beneficiary.account", emptyAccount());
    form.clearFieldError("beneficiary.account");
    Object.keys(form.errors)
      .filter((k) => k.startsWith("beneficiary.account."))
      .forEach((k) => form.clearFieldError(k));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the currency changes
  }, [receiveCurrency]);

  // POST /beneficiaries: the id saved last time, and what was saved, so the
  // same beneficiary isn't saved twice
  const [savedBeneficiary, setSavedBeneficiary] = useState<{ id: string; signature: string } | null>(null);

  // "Choose saved beneficiary": GET /beneficiaries?currency=<to>. The
  // one picked fills the form; while it's left as picked it isn't saved again.
  const [savedOpen, setSavedOpen] = useState(false);
  const [pickingSaved, setPickingSaved] = useState<string | null>(null);
  const [pickedBeneficiary, setPickedBeneficiary] = useState<{ id: string; values: string } | null>(null);

  const applySavedBeneficiary = async (row: SavedBeneficiary) => {
    if (!receiveCurrency || pickingSaved) return;
    setPickingSaved(row.id);
    let saved = row;
    try {
      // GET /beneficiaries/:id for the full record; the list row will do if it fails
      saved = await fetchSavedBeneficiary(row.id);
    } catch {
      // keep the row from the list
    }
    setPickingSaved(null);
    const { values } = savedToForm(saved, receiveCurrency, ngnBanks.banks);
    form.setFieldValue("beneficiary", values);
    Object.keys(form.errors)
      .filter((k) => k.startsWith("beneficiary"))
      .forEach((k) => form.clearFieldError(k));
    setPickedBeneficiary({ id: saved.id, values: JSON.stringify(values) });
    setSavedOpen(false);
  };

  // the amount sent: typed, or worked out from what the recipient should get
  const amount =
    typedSide === "send"
      ? Number(sendAmount) || 0
      : convert(rateInfo, Number(receiveInput) || 0, "send") ?? 0;
  const quote = amount ? quoteFor(rateInfo, amount) : null;
  const limits = quoteFor(rateInfo, 0);
  // what the recipient gets: typed, or worked out from the amount sent
  const receiveAmount =
    typedSide === "receive" ? Number(receiveInput) || 0 : quote?.receiveAmount ?? 0;
  const minReceive = minReceiveFor(receiveCurrency);
  const amountError = !amount
    ? submitted && rateReady
      ? "Enter the amount you want to send"
      : null
    : !limits
    ? null
    : limits.min != null && amount < limits.min
      ? `Minimum is ${money(limits.min)} ${sendCurrency}`
      : limits.max != null && amount > limits.max
        ? `Maximum is ${money(limits.max)} ${sendCurrency}`
        : null;
  // the recipient must get at least the minimum for the "to" currency
  const receiveError =
    amount && minReceive != null && receiveAmount > 0 && receiveAmount < minReceive
      ? `The recipient must get at least ${money(minReceive)} ${receiveCurrency}`
      : null;
  const pairError = !rateReady
    ? submitted
      ? "Choose the currency you send and the one the recipient gets"
      : null
    : rateLoading && !rateInfo
      ? null
      : rateError;

  // Figma 16022:194589: an unsaved document shows its error only in its own
  // red pill, so the card speaks up only when there's no document at all
  const documentError = submitted && documents.length === 0 ? "Add a document to continue" : null;

  const { handleError, handleSuccess } = useNotification();

  /**
   * Every document has to be saved (its own Save button) before Continue or
   * Submit. If one isn't, open it and bring it into view: its red pill says
   * what's missing (no toast, as in the design).
   */
  const ensureDocumentsSaved = () => {
    const pending = documents.find((d) => !isDocumentComplete(d));
    if (!pending) return true;
    setSubmitted(true);
    setExpandedDoc(pending.id);
    requestAnimationFrame(() =>
      document.getElementById("document-title")?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
    return false;
  };

  // Swapping needs the reverse pair: a rate for NGN → USD doesn't mean there is
  // one for USD → NGN. So whenever there's a "to" currency, ask what it can be
  // sent to (/currency-options?from=<to>); the swap stays off unless the current
  // "from" currency is in that answer.
  const reverseAnchor: CurrencyAnchor | null = receiveCurrency
    ? { side: "from", code: receiveCurrency }
    : null;
  useEffect(() => {
    if (receiveCurrency) loadCurrencies({ side: "from", code: receiveCurrency });
  }, [receiveCurrency, loadCurrencies]);
  const reverseLists = reverseAnchor ? listsFor(reverseAnchor) : null;
  const canSwap =
    !checkingPair &&
    !!sendCurrency &&
    !!reverseLists &&
    !reverseLists.loading &&
    reverseLists.receive.some((c) => c.code === sendCurrency);
  const swapTitle = !sendCurrency || !receiveCurrency
    ? "Pick both currencies to swap them"
    : checkingPair || reverseLists?.loading
      ? "Checking whether these currencies can be swapped…"
      : reverseLists?.error
        ? "Couldn't check whether these currencies can be swapped"
        : canSwap
          ? "Swap currencies"
          : `Sending ${receiveCurrency} to ${sendCurrency} isn't available`;

  const swap = () => {
    if (!canSwap) return;
    userPicked.current = true;
    // the swapped pair is known to exist: drop any pick still being checked
    pickRequest.current++;
    setCheckingPair(false);
    setSendCurrency(receiveCurrency);
    setReceiveCurrency(sendCurrency);
    // amounts move with their currencies: what "Recipient gets" showed (typed or
    // worked out) becomes the amount sent, e.g. 100 NGN → 0.07 CAD swaps to
    // 0.07 CAD sent. "Recipient gets" clears and is worked out again once the
    // swapped pair's rate answers.
    setSendAmount(typedSide === "receive" ? receiveInput : quote?.receiveAmount || "");
    setReceiveInput("");
    setTypedSide("send");
    // the new "from" currency leads: its pairs fill the "to" list
    // (GET /send-money/currency-options?from=<new from>, asked again), and the
    // new "to" currency stays picked: the swap was only offered if they pair
    if (receiveCurrency) {
      const next = { side: "from" as const, code: receiveCurrency };
      setAnchor(next);
      loadCurrencies(next, true);
    }
  };

  /** Everything Continue and "Save and continue later" need. Shows what's missing. */
  const readyToSave = () => {
    setSubmitted(true);
    const formInvalid = form.validate().hasErrors;
    // unsaved documents: notify and open the first one
    const docsInvalid = documents.length === 0 || !ensureDocumentsSaved();
    // the EUR/GBP bank check must have passed (or not apply)
    const bankInvalid = bankCheckBlocks(bankCheck);
    // no amount (or no currency pair / rate yet): its message shows under the
    // amounts, so go back up to it. After the documents' own scroll, so this wins.
    if (!amount || !rateReady || !rateInfo || amountError || receiveError) {
      requestAnimationFrame(() => {
        // back to the top: the amount card (works whichever element scrolls)
        document.getElementById("amount-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
        if (rateReady && !amount)
          (document.getElementById("send-amount") as HTMLInputElement | null)?.focus({ preventScroll: true });
      });
    }
    return !(!receiveCurrency || !beneficiarySupported || formInvalid || bankInvalid || docsInvalid || !amount || !rateReady || !rateInfo || amountError || receiveError || (rateError && !liveRate));
  };

  // POST /send-money/transfers body, from the form
  const transferRequest = (savedBeneficiaryId: string | null = null): TransferRequest => {
    const v = form.values;
    const b = v.beneficiary;
    // only the details the chosen method collects
    const detail = (key: keyof typeof b.account) =>
      beneficiaryMethod.fields.some((f) => f.key === key) ? cleanCode(b.account[key]) || null : null;
    const bankName =
      b.account.bankName.trim() || (b.account.bankCode ? ngnBankName(b.account.bankCode) : "") || null;
    const addressOf = (a: typeof address) =>
      a.line1.trim() || a.city.trim()
        ? {
            line1: a.line1.trim(),
            line2: a.line2.trim() || null,
            city: a.city.trim(),
            postalCode: a.postalCode.trim(),
            country: a.country,
          }
        : null;
    const oneLine = (a: typeof address) =>
      [a.line1, a.line2, a.city, a.postalCode].map((p) => p.trim()).filter(Boolean).join(", ") || null;
    const fixedSide = typedSide === "send" ? "SEND" : "RECEIVE";
    const fixedAmount = fixedSide === "SEND" ? amount : Number(receiveInput) || 0;

    return {
      sourceCurrency: sendCurrency ?? "",
      targetCurrency: receiveCurrency ?? "",
      amount: fixedAmount.toFixed(2),
      fixedSide,
      // saved first with POST /beneficiaries; the details are repeated here
      beneficiary: {
        savedBeneficiaryId,
        save: false,
        type: b.type,
        accountName: beneficiaryDisplayName(b),
        accountNumber: detail("accountNumber") ?? detail("walletId"),
        iban: detail("iban"),
        sortCode: detail("sortCode"),
        routingNumber: detail("routingNumber"),
        swiftBic: detail("swiftBic"),
        bankName,
        bankAddress: fullDetails ? v.bank.address.trim() || null : null,
        bankCountry: fullDetails ? v.bank.country || null : null,
        address: beneficiarySpec.addressRequired ? addressOf(b.address) : null,
      },
      narration: v.narration.trim(),
      intermediaryBank:
        showExtras && v.intermediary.bic.trim()
          ? {
              bankName: v.intermediary.bankName.trim(),
              bic: v.intermediary.bic.trim(),
              accountNumber: v.intermediary.accountNumber.trim(),
              country: v.intermediary.country,
            }
          : null,
      ultimateDebtor:
        showExtras && v.debtor.name.trim()
          ? { name: v.debtor.name.trim(), address: addressOf(v.debtor) }
          : null,
      // the form's sender fields start from the sender profile and can be edited
      sender: {
        name: v.sender.name.trim() || senderProfile?.name || businessName,
        tradingName: senderProfile?.tradingName ?? null,
        address: oneLine(v.sender) ?? senderProfile?.address ?? null,
        // 2-letter code, e.g. "NG"
        country: toCountryCode(v.sender.country) || senderProfile?.country || null,
        email: senderProfile?.email ?? null,
        phone: senderProfile?.phone ?? null,
      },
      documents: documents.map((d) => ({
        id: d.documentId!,
        kind: d.type!,
        number: d.number.trim(),
      })),
    };
  };

  /**
   * Saves the transfer as a draft. The same details aren't sent twice: the
   * draft from last time is reused until something changes.
   */
  const saveDraft = async (): Promise<Transfer | null> => {
    setSavingDraft(true);
    try {
      // 1. POST /beneficiaries (again only if the beneficiary changed)
      const v = form.values;
      const beneficiaryBody = beneficiaryRequest(v.beneficiary, receiveCurrency ?? "", {
        bankNameFor: ngnBankName,
        extras: {
          bank: v.bank,
          intermediary: showExtras ? v.intermediary : null,
          ultimateCreditor: showExtras ? v.creditor : null,
          ultimateDebtor: showExtras ? v.debtor : null,
        },
      });
      const beneficiarySignature = JSON.stringify(beneficiaryBody);
      // a saved beneficiary picked and left as it was: no need to save it again
      let beneficiaryId =
        pickedBeneficiary?.values === JSON.stringify(v.beneficiary)
          ? pickedBeneficiary.id
          : savedBeneficiary?.signature === beneficiarySignature
            ? savedBeneficiary.id
            : null;
      if (!beneficiaryId) {
        try {
          beneficiaryId = await saveBeneficiary(beneficiaryBody);
        } catch (err) {
          handleError("Couldn't save the beneficiary", apiErrorMessage(err));
          return null;
        }
        setSavedBeneficiary({ id: beneficiaryId, signature: beneficiarySignature });
      }

      // 2. POST /send-money/transfers with the saved beneficiary
      const body = transferRequest(beneficiaryId);
      const signature = JSON.stringify(body);
      if (draft && draftSignature === signature) return draft;
      const saved = await saveTransferDraft(body);
      setDraft(saved);
      setDraftSignature(signature);
      return saved;
    } catch (err) {
      handleError("Couldn't save the transfer", apiErrorMessage(err));
      return null;
    } finally {
      setSavingDraft(false);
    }
  };

  // Continue → save the draft → Authorise Transaction (PIN) → Choose bank
  const handleContinue = async () => {
    if (savingDraft || !readyToSave()) return;
    if (await saveDraft()) setAuthOpen(true);
  };

  const handleSaveForLater = async () => {
    if (savingDraft || !readyToSave()) return;
    const saved = await saveDraft();
    if (saved) handleSuccess("Draft saved", `Saved as ${saved.reference}. You can continue later.`);
  };

  // PIN entered: choose the bank next. The PIN is checked by the submit.
  const handleAuthorize = (pin: string) => {
    setAuthPin(pin);
    setAuthOpen(false);
    setBankError(null);
    setBankOpen(true);
  };

  /**
   * Final submit: POST /send-money/transfers/:draftId/submit with the chosen
   * bank and the PIN, then on to Review and Pay with what the API returns.
   */
  const handleBankContinue = async (bank: CollectionBank) => {
    if (!draft || !authPin) {
      // shouldn't happen: both come before this modal
      setBankOpen(false);
      setAuthOpen(true);
      return;
    }
    setSubmittingTransfer(true);
    setBankError(null);
    try {
      const transfer = await submitTransfer(draft.id, { collectionBankId: bank.id, pin: authPin });
      setDraft(transfer);
      setDepositBank(bank);
      setAuthPin(null);
      setBankOpen(false);
      setActive(1);
      window.scrollTo({ top: 0 });
    } catch (err) {
      const message = apiErrorMessage(err, "Couldn't submit the transfer");
      if (/pin/i.test(message)) {
        // wrong or locked PIN: back to the PIN modal (it shows attempts left)
        setAuthPin(null);
        setBankOpen(false);
        handleError("Couldn't authorise the transfer", message);
        setAuthOpen(true);
      } else {
        setBankError(message);
      }
    } finally {
      setSubmittingTransfer(false);
    }
  };

  // Everything the "Review and Pay" step shows, from what was entered
  const reviewData = (): ReviewData => {
    const v = form.values;
    const countryName = (code: string) => COUNTRY_OPTIONS.find((c) => c.value === code)?.label ?? "";
    const joinAddress = (a: typeof address) =>
      [a.line1, a.line2, a.city, a.postalCode, countryName(a.country)].filter(Boolean).join(", ");
    const q = quote;
    // "Pay exactly" is the total debit (amount + fees); without a quote it falls back to the amount
    const payAmountText = `${symbolFor(sendCurrency)}${new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(q ? q.totalDebit : amount)}`;
    return {
      amountText: payAmountText,
      sendCurrency: sendCurrency ?? "",
      depositBank: depositBank?.name ?? "",
      virtualAccount: virtualAccountOf(draft),
      beneficiary: {
        name: beneficiaryDisplayName(v.beneficiary),
        bank:
          v.beneficiary.account.bankName ||
          ngnBankName(v.beneficiary.account.bankCode) ||
          v.beneficiary.account.mobileOperator,
        // e.g. "31926819, 601613": the method's details except the bank
        accountLine: beneficiaryMethod.fields
          .filter((f) => !["bankName", "bankCode", "mobileOperator"].includes(f.key))
          .map((f) => cleanCode(v.beneficiary.account[f.key]))
          .filter(Boolean)
          .join(", "),
      },
      summary: [
        { label: "Guaranteed Exchange rate", value: q ? `${money(q.rate)} ${sendCurrency}` : "—" },
        { label: "Payment method", value: `${receiveCurrency} - ${beneficiaryMethod.label}` },
        { label: "Total amount we’ll convert", value: `${money(amount)} ${sendCurrency}` },
        {
          label: "Fee percentage",
          value: (() => {
            const fee = depositBank?.feePercent;
            return fee != null ? `${fee}%` : "—";
          })(),
        },
        { label: "Transaction fee", value: q ? `${money(q.fee)} ${q.feeCurrency}` : "—" },
      ],
      totalDebit: q ? `${money(q.totalDebit)} ${sendCurrency}` : "—",
      narration: v.narration,
      documents,
      sender: { name: v.sender.name || senderProfile?.name || businessName || "—", accountLine: "" },
      onBehalf:
        showExtras && v.debtor.name
          ? { name: v.debtor.name, accountNumber: "", swift: "", address: joinAddress(v.debtor) }
          : null,
      intermediary:
        showExtras && v.intermediary.bic
          ? {
              name: v.intermediary.bankName,
              swift: v.intermediary.bic,
              country: countryName(v.intermediary.country),
            }
          : null,
    };
  };

  const submitPayment = () => {
    if (!ensureDocumentsSaved()) {
      // the documents live on the details step
      setActive(0);
      return;
    }
    // POST the payment here once the API is connected
    const now = dayjs();
    setSubmittedAt(now);
    setEvidenceAt(now);
    setPaymentState("verifying");
    setActive(2);
    window.scrollTo({ top: 0 });
  };

  // attach (or clear) the proof of payment, uploading it straight away
  const attachProof = async (file: File | null) => {
    // the previous proof is removed or replaced: delete it on the API too
    if (proofDocumentId) deleteSendMoneyDocument(proofDocumentId).catch(() => {});
    setProof(file);
    setProofError(null);
    setProofDocumentId(null);
    if (!file) return;
    setProofUpload("uploading");
    try {
      const saved = await uploadSendMoneyDocument(file, "PROOF_OF_PAYMENT");
      setProofDocumentId(saved.id);
      setProofUpload("uploaded");
    } catch (err) {
      setProofError(parseError(err) || "Upload failed");
      setProofUpload("failed");
    }
  };

  const replaceEvidence = (file: File) => {
    attachProof(file);
    setEvidenceAt(dayjs());
    setPaymentState("verifying");
  };

  const startOver = () => {
    setAuthPin(null);
    setDraft(null);
    setDraftSignature(null);
    form.reset();
    setSendAmount("");
    setReceiveInput("");
    setTypedSide("send");
    setDocuments([]);
    setExpandedDoc(null);
    setAddingDoc(false);
    setSubmitted(false);
    setPickedBeneficiary(null);
    setMoreDetails(false);
    setDepositBank(null);
    // clear locally only: the proof belongs to the payment just submitted
    setProof(null);
    setProofDocumentId(null);
    setProofError(null);
    setProofUpload("uploaded");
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
        { label: "Method", value: `${receiveCurrency} - ${beneficiaryMethod.label}` },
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

  // Asterisks (GET /beneficiaries/requirements): the beneficiary's address needs
  // line 1, city and country; an ultimate creditor / debtor only its name.
  // The sender fields keep their usual marks.
  const addressFields = (prefix: "beneficiary.address" | "creditor" | "debtor" | "sender", nameLabel?: string, country = "Country") => {
    const isParty = prefix === "creditor" || prefix === "debtor";
    const mark = (k: "line1" | "line2" | "city" | "state" | "postalCode" | "country") =>
      prefix === "beneficiary.address" ? addressFieldRequired(k) : isParty ? false : undefined;
    return (
      <div className={styles.fieldGrid}>
        {nameLabel && <TextInputWithInsideLabel label={nameLabel} {...form.getInputProps(`${prefix}.name`)} />}
        <TextInputWithInsideLabel label="Address line 1" withAsterisk={mark("line1")} {...form.getInputProps(`${prefix}.line1`)} />
        <TextInputWithInsideLabel label="Address line 2" withAsterisk={mark("line2")} {...form.getInputProps(`${prefix}.line2`)} />
        <TextInputWithInsideLabel label="City" withAsterisk={mark("city")} {...form.getInputProps(`${prefix}.city`)} />
        {prefix === "beneficiary.address" && (
          <TextInputWithInsideLabel label="State / region" withAsterisk={mark("state")} {...form.getInputProps(`${prefix}.state`)} />
        )}
        <TextInputWithInsideLabel label="Postal code" withAsterisk={mark("postalCode")} {...form.getInputProps(`${prefix}.postalCode`)} />
        <CountrySelect label={country} withAsterisk={mark("country")} {...form.getInputProps(`${prefix}.country`)} />
      </div>
    );
  };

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
          onProof={attachProof}
          proofUpload={proofUpload}
          proofError={proofError}
          onRetryProof={() => proof && attachProof(proof)}
          onEdit={() => setActive(0)}
          onExpiredChange={setAccountExpired}
        />
      ) : (
      <div className={styles.row}>
        <div className={`${styles.leftCol} ${styles.formCol}`}>
          {/* You send ⇄ Recipient gets */}
          <section id="amount-card" className={styles.card} aria-label="Amount">
            <div className={styles.amounts}>
              <div className={`${styles.amountCard} ${styles.amountCardSend}`}>
                <CurrencyPill
                  label="Sending currency"
                  value={checkingSide === "from" ? null : sendCurrency}
                  onChange={pickSend}
                  onOpen={() => loadCurrencies(sourceFor("from"))}
                  currencies={sendPicker.items}
                  loading={sendPicker.loading}
                  error={sendPicker.error}
                  preloading={checkingSide === "from" || (preloading && !sendCurrency)}
                />
                <div className={styles.amountText}>
                  <span className={styles.amountLabel}>You send</span>
                  <NumberInput
                    id="send-amount"
                    aria-label="Amount you send"
                    variant="unstyled"
                    classNames={{ input: styles.amountInput }}
                    data-fit={amountFit("", typedSide === "send" ? sendAmount : amount)}
                    placeholder="0"
                    thousandSeparator=","
                    decimalScale={2}
                    allowNegative={false}
                    hideControls
                    disabled={!rateReady}
                    value={typedSide === "send" ? sendAmount : amount || ""}
                    onChange={(v) => {
                      setTypedSide("send");
                      setSendAmount(v);
                    }}
                  />
                </div>
              </div>

              <UnstyledButton
                className={styles.swap}
                onClick={swap}
                disabled={!canSwap}
                aria-label="Swap currencies"
                title={swapTitle}
              >
                <Icon name="switch-horizontal" />
              </UnstyledButton>

              <div className={`${styles.amountCard} ${styles.amountCardReceive}`}>
                <div className={styles.amountText}>
                  <span className={styles.amountLabel}>Recipient gets</span>
                  <NumberInput
                    aria-label="Amount the recipient gets"
                    variant="unstyled"
                    classNames={{ input: styles.amountInput }}
                    data-fit={amountFit("", typedSide === "receive" ? receiveInput : quote?.receiveAmount)}
                    placeholder="0"
                    thousandSeparator=","
                    decimalScale={2}
                    allowNegative={false}
                    hideControls
                    disabled={!rateInfo}
                    value={typedSide === "receive" ? receiveInput : quote?.receiveAmount || ""}
                    onChange={(v) => {
                      setTypedSide("receive");
                      setReceiveInput(v);
                    }}
                  />
                </div>
                <CurrencyPill
                  label="Receiving currency"
                  value={checkingSide === "to" ? null : receiveCurrency}
                  onChange={pickReceive}
                  onOpen={() => loadCurrencies(sourceFor("to"))}
                  currencies={receivePicker.items}
                  loading={receivePicker.loading}
                  error={receivePicker.error}
                  preloading={checkingSide === "to" || (preloading && !receiveCurrency)}
                />
              </div>
            </div>

            <div className={styles.quote}>
              <div className={styles.quoteItem}>
                <span className={styles.quoteLabel}>
                  Exchange rate
                  {rateReady && (
                    <span className={styles.rateTimer} aria-live="off" title={`The rate refreshes every ${RATE_REFRESH_SECONDS} seconds`}>
                      {rateLoading ? "Updating…" : `Refreshes in ${rateCountdown}`}
                    </span>
                  )}
                </span>
                <span className={styles.quoteValue}>
                  {rateReady && rateLoading && !rateInfo ? "…" : rateInfo?.displayRate ?? "—"}
                </span>
              </div>
              <div className={styles.quoteItem}>
                <span className={styles.quoteLabel}>Transfer fee</span>
                <span className={styles.quoteValue}>{quote ? `${money(quote.fee)} ${quote.feeCurrency}` : "—"}</span>
              </div>
              <div className={styles.quoteItem}>
                <span className={styles.quoteLabel}>Total debit</span>
                <span className={styles.quoteValue}>
                  {quote ? `${money(quote.totalDebit)} ${sendCurrency}` : "—"}
                </span>
              </div>
            </div>
            {(amountError || receiveError || pairError) && (
              <p className={styles.amountError} role="alert">
                {amountError ?? receiveError ?? pairError}
              </p>
            )}
          </section>

          {/* Beneficiary details: the fields follow the "to" currency, so only once there is one */}
          {receiveCurrency && checkingSide !== "to" && !beneficiarySupported && (
            <section className={`${styles.card} ${styles.cardRoomy}`} aria-labelledby="beneficiary-title">
              <div className={styles.fields}>
                <div className={styles.cardHead}>
                  <h2 id="beneficiary-title" className={styles.cardTitle}>Beneficiary details</h2>
                  <div className={styles.divider} />
                </div>
                <UnsupportedCurrencyNote currency={receiveCurrency} />
              </div>
            </section>
          )}
          {receiveCurrency && checkingSide !== "to" && beneficiarySupported && (
          <section className={`${styles.card} ${styles.cardRoomy}`} aria-labelledby="beneficiary-title">
            <div className={styles.fields}>
              <div className={styles.cardHead}>
                <div className={styles.cardHeadRow}>
                  <h2 id="beneficiary-title" className={styles.cardTitle}>Beneficiary details</h2>
                  <button type="button" className={styles.linkBtn} onClick={() => setSavedOpen(true)}>
                    <Icon name="users" />
                    Choose saved beneficiary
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
                {addressFields("beneficiary.address")}
              </div>
            )}
          </section>
          )}

          {/* More payment details */}
          <section className={styles.moreCard} data-open={moreDetails || undefined}>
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
                checked={moreDetails}
                onChange={(e) => setMoreDetails(e.currentTarget.checked)}
              />
            </label>

            {moreDetails && (
              <div className={styles.moreBody}>
                {fullDetails && (
                <>
                <SubSection
                  title="Intermediary bank"
                  note="Use only if the beneficiary bank needs a correspondent bank. Also on Fedwire/ABA"
                >
                  <div className={styles.fieldGrid}>
                    {/* only the SWIFT/BIC is required once the section is used */}
                    <TextInputWithInsideLabel label="Intermediary bank name" withAsterisk={false} {...form.getInputProps("intermediary.bankName")} />
                    <TextInputWithInsideLabel label="Intermediary BIC" withAsterisk {...form.getInputProps("intermediary.bic")} />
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
                  {addressFields("creditor", "Ultimate creditor name")}
                </SubSection>

                <SubSection
                  title="Ultimate debtor"
                  note="Use when paying on behalf of another party. Same fields on USD SWIFT, Fedwire/ABA and EUR."
                >
                  {addressFields("debtor", "Ultimate debtor name")}
                </SubSection>
                </>
                )}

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
          {/* POST /send-money/transfers saves it as a draft */}
          <button
            type="button"
            className={`${styles.pillBtn} ${styles.laterBtn}`}
            onClick={handleSaveForLater}
            disabled={savingDraft || active !== 0 || (!!receiveCurrency && !beneficiarySupported)}
          >
            {savingDraft ? "Saving…" : "Save and continue later"}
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
            disabled={!proof || proofUpload !== "uploaded" || accountExpired}
            action={submitPayment}
          />
        ) : (
          <PrimaryBtn
            text="Continue"
            h={40}
            w={126}
            fz={16}
            fw={500}
            action={handleContinue}
            disabled={!!receiveCurrency && !beneficiarySupported}
            loading={savingDraft}
          />
        )}
      </div>
      )}

      <AuthorizeModal
        opened={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthorize={handleAuthorize}
      />

      <SavedBeneficiariesModal
        opened={savedOpen && !!receiveCurrency}
        onClose={() => setSavedOpen(false)}
        onPick={applySavedBeneficiary}
        currency={receiveCurrency ?? ""}
        picking={pickingSaved}
      />

      <ChooseBankModal
        opened={bankOpen}
        onClose={() => setBankOpen(false)}
        onContinue={handleBankContinue}
        currency={sendCurrency ?? ""}
        transferId={draft?.id}
        submitting={submittingTransfer}
        error={bankError}
      />
    </main>
  );
}
