"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "@mantine/form";

import { PrimaryBtn } from "@/ui/components/Buttons";
import { Icon } from "@/components/send-money/Icon";
import DocumentDetails, { isDocumentComplete, PaymentDocument } from "@/components/send-money/DocumentDetails";
import useNotification from "@/lib/hooks/notification";
// Bank check: POST /accounts/validate/dashboard (EUR IBAN, GBP account + sort code, USD SWIFT + account/IBAN)
import { useBeneficiaryBank } from "@/lib/hooks/beneficiaries/useBeneficiaryBank";
import { bankCheckBlocks } from "@/lib/data/beneficiaries/bankCheck";
import { useFillBankName } from "@/lib/hooks/beneficiaries/useFillBankName";
import { canAddBeneficiary, methodFor, specFor } from "@/lib/data/beneficiaries/accountFields";
import { beneficiaryDisplayName, beneficiaryRequest, cleanCode, emptyAccount } from "@/lib/data/beneficiaries/beneficiaryForm";
import { saveBeneficiary } from "@/lib/api/beneficiaries";
import { useNgnBanks } from "@/lib/hooks/beneficiaries/useNgnBanks";
import { apiErrorMessage } from "@/lib/api/errors";
import { DocumentProblem } from "@/lib/api/transfer-draft";
import { CollectionBank, SenderProfile, Transfer } from "@/lib/data/send-money/types";
import { fetchSenderProfile, openPaymentAccount } from "@/lib/api/send-money";
import ChooseBankModal from "@/components/send-money/ChooseBankModal";
import SavedBeneficiariesModal from "@/components/send-money/SavedBeneficiariesModal";
import { SavedBeneficiary } from "@/lib/data/beneficiaries/types";
import { fetchSavedBeneficiary } from "@/lib/api/beneficiaries";
import { savedToForm } from "@/lib/data/beneficiaries/savedBeneficiary";
import AuthorizeModal from "@/components/send-money/AuthorizeModal";
import { convert, minReceiveFor, quoteFor } from "@/lib/data/send-money/currency";
import { CurrencyAnchor } from "@/lib/data/send-money/types";
import { useCurrencyLists } from "@/lib/hooks/send-money/useCurrencyLists";
import { useSendMoneyRate } from "@/lib/hooks/send-money/useSendMoneyRate";
import { useTransferDraft } from "@/lib/hooks/send-money/useTransferDraft";
import { useLinkedBeneficiary } from "@/lib/hooks/send-money/useLinkedBeneficiary";
import { useTransferStatus } from "@/lib/hooks/send-money/useTransferStatus";
import { useSendLimit } from "@/lib/hooks/send-money/useSendLimit";
import { uploadSendMoneyDocument, deleteSendMoneyDocument } from "@/lib/api/send-money";
import { parseError } from "@/lib/actions/auth";
import ReviewAndPay, { ReviewData } from "@/components/send-money/ReviewAndPay";
import PaymentStatus, { openEvidencePicker, PaymentState, StatusData } from "@/components/send-money/PaymentStatus";
import Steps from "@/components/send-money/Steps";
import { ChecklistItem, MobileFooter, MobileTopBar } from "@/components/send-money/MobileChrome";
import AmountCard from "@/components/send-money/forms/AmountCard";
import BeneficiaryDetailsCard, { BeneficiaryUnavailableCard } from "@/components/send-money/forms/BeneficiaryDetailsCard";
import MoreDetailsCard from "@/components/send-money/forms/MoreDetailsCard";
import { transferRequest } from "@/components/send-money/forms/transferRequest";
import {
  AddressValues,
  COUNTRY_OPTIONS,
  TransferValues,
  emptyTransfer,
  money,
  symbolOf,
  validateTransfer,
} from "@/components/send-money/forms/transferForm";
import { figuresOf, paymentStateOf, statusDataFor, virtualAccountOf } from "@/lib/data/send-money/review";
import SimulateDeposit from "@/components/send-money/SimulateDeposit";
import dayjs from "dayjs";
import User from "@/lib/store/user";
import styles from "@/components/send-money/styles/styles.module.scss";

// Figma: Send Money (16007:180702) · full form (16007:181754)
// · document states (16022:193369, 16022:192614) · bank choice (16007:183726)

function SendMoney() {
  const router = useRouter();
  // the link's ?from=&to=&amount=&beneficiary=, from the router (always the current URL)
  const searchParams = useSearchParams();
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
  // the dashboard calculator links here with ?from=&to=&amount=
  const wantFrom = searchParams.get("from")?.toUpperCase();
  const wantTo = searchParams.get("to")?.toUpperCase();
  useEffect(() => {
    let cancelled = false;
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
  }, [loadCurrencies, wantFrom, wantTo]);

  // the dashboard calculator's amount (?amount=) fills "You send"
  const linkAmount = Number(searchParams.get("amount"));
  useEffect(() => void (linkAmount > 0 && (setTypedSide("send"), setSendAmount(linkAmount))), [linkAmount]);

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
  // POST /send-money/transfers: the saved draft
  const { draft, setDraft, save: saveTransfer, clear: clearDraft } = useTransferDraft(documents, setDocuments);
  const [savingDraft, setSavingDraft] = useState(false);
  // POST /send-money/transfers/:id/submit (bank, then PIN); /virtual-account once that account expired
  const [submittingTransfer, setSubmittingTransfer] = useState(false);
  const submittingRef = useRef(false);
  const [bankError, setBankError] = useState<string | null>(null);
  // the bank picked in Choose bank, submitted with the PIN; pinTry reopens the PIN modal fresh
  const [chosenBank, setChosenBank] = useState<CollectionBank | null>(null);
  const [pinTry, setPinTry] = useState(0);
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
    initialValues: emptyTransfer(),
    // the beneficiary's fields follow the "to" currency, read at validation time
    validate: (values) => validateTransfer(values, receiveCurrencyRef.current, moreDetailsRef.current),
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

  // EUR: IBAN, GBP: account + sort code, USD: SWIFT + account or IBAN → POST /accounts/validate/dashboard.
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
    fillFromSaved(saved, receiveCurrency);
    setSavedOpen(false);
  };

  // fills the beneficiary card; while it's left as filled it isn't saved again
  const fillFromSaved = (saved: SavedBeneficiary, currency: string) => {
    const { values } = savedToForm(saved, currency, ngnBanks.banks);
    form.setFieldValue("beneficiary", values);
    Object.keys(form.errors)
      .filter((k) => k.startsWith("beneficiary"))
      .forEach((k) => form.clearFieldError(k));
    setPickedBeneficiary({ id: saved.id, values: JSON.stringify(values) });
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
  // GET /v2/settings/limits: per transfer, left today and this month, when "You send" is the limits' currency
  const { limitError, reload: reloadLimits } = useSendLimit();
  const amountError = !amount
    ? submitted && rateReady
      ? "Enter the amount you want to send"
      : null
    : limits?.min != null && amount < limits.min
      ? `Minimum is ${money(limits.min)} ${sendCurrency}`
      : limits?.max != null && amount > limits.max
        ? `Maximum is ${money(limits.max)} ${sendCurrency}`
        : limitError(amount, sendCurrency);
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

  // phones: what's left before "Review transfer" (Figma 16108:172423 · 16108:180394)
  const check = (done: boolean): ChecklistItem["state"] => (done ? "done" : submitted ? "error" : "todo");
  const checklist: ChecklistItem[] = [
    { label: "Amount", state: check(!!amount && rateReady && !!rateInfo && !amountError && !receiveError) },
    {
      label: "Beneficiary",
      state: check(beneficiarySupported && ["beneficiary", "narration", "bank"].every((k) => form.isValid(k)) && !bankCheckBlocks(bankCheck)),
    },
    { label: "Document", state: check(documents.length > 0 && documents.every(isDocumentComplete)) },
  ];

  const { handleError, handleSuccess } = useNotification();

  // "Send" on the beneficiaries pages: ?to=<currency>&beneficiary=<id> fills the form
  useLinkedBeneficiary({
    ready: !preloading,
    receiveCurrency,
    // NGN records may only name their bank: wait for the bank list to match it
    waitForBanks: receiveCurrency === "NGN" && !ngnBanks.banks.length && !ngnBanks.error,
    beneficiaryId: searchParams.get("beneficiary"),
    onFill: fillFromSaved,
    onError: (msg) => handleError("Beneficiary not filled in", msg),
  });

  // Payment status: GET /send-money/transfers/:id every 20s while it's open (see the hook)
  useTransferStatus(active === 2 ? draft?.id : null, (t, state) => {
    setDraft(t);
    if (state) setPaymentState(state);
  });

  // Local and dev only: "Simulate deposit" (POST /simulate-deposit). From Review
  // and Pay it goes on to the status screen with the transfer it returns.
  const afterSimulate = (t: Transfer) => {
    setDraft(t);
    setPaymentState(paymentStateOf(t.status) ?? "verifying");
    if (active === 1) (setSubmittedAt(dayjs()), setActive(2), window.scrollTo({ top: 0 }));
  };
  const simulateDue = virtualAccountOf(draft)?.amount ?? figuresOf(draft)?.totalDebit ?? null;
  const simulateBox = (active === 1 ? !!virtualAccountOf(draft) : paymentState === "verifying" || paymentState === "action_required") && (
    <SimulateDeposit key={`simulate-${draft?.updatedAt}`} transferId={draft?.id} amountDue={simulateDue} currency={virtualAccountOf(draft)?.currency ?? figuresOf(draft)?.currency ?? sendCurrency ?? ""} onDone={afterSimulate} />
  );

  /** Opens a document and brings it into view: its red pill says what's wrong. */
  const showDocument = (id: string) => {
    setExpandedDoc(id);
    requestAnimationFrame(() =>
      document.getElementById("document-title")?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
  };

  /**
   * Every document has to be saved (its own Save button) before Continue or
   * Submit. If one isn't, open it and bring it into view: its red pill says
   * what's missing (no toast, as in the design).
   */
  const ensureDocumentsSaved = () => {
    const pending = documents.find((d) => !isDocumentComplete(d));
    if (!pending) return true;
    setSubmitted(true);
    showDocument(pending.id);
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

  /** Saves the transfer as a draft (or reuses the last one if nothing changed). */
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
      const input = { values: form.values, sendCurrency, receiveCurrency, typedSide, amount, receiveInput, showExtras, ngnBankName, senderProfile, businessName };
      return await saveTransfer((docs) => transferRequest(input, beneficiaryId, docs));
    } catch (err) {
      // the message also stays on the document: open it and scroll to it
      if (err instanceof DocumentProblem) showDocument(err.documentIds[0]);
      handleError("Couldn't save the transfer", apiErrorMessage(err));
      return null;
    } finally {
      setSavingDraft(false);
    }
  };

  // Continue → save the draft → Choose bank → Authorise Transaction (PIN) → submit
  const openBankChoice = () => (setBankError(null), setBankOpen(true));
  const handleContinue = async () => {
    if (savingDraft || !readyToSave()) return;
    if (await saveDraft()) openBankChoice();
  };

  const handleSaveForLater = async () => {
    if (savingDraft || !readyToSave()) return;
    const saved = await saveDraft();
    if (saved) handleSuccess("Draft saved", `Saved as ${saved.reference}. You can continue later.`);
  };

  // bank chosen: the PIN next
  const handleBankChosen = (bank: CollectionBank) => {
    setChosenBank(bank);
    setBankOpen(false);
    setAuthOpen(true);
  };

  /**
   * PIN entered: POST /transfers/:id/submit with the chosen bank and the PIN, or
   * /virtual-account when the last account expired ("Generate new virtual
   * account"), then on to Review and Pay with what the API returns.
   */
  const handleAuthorize = async (pin: string) => {
    if (!draft || !chosenBank) {
      // shouldn't happen: both come before the PIN
      setAuthOpen(false);
      openBankChoice();
      return;
    }
    // one submit at a time: a second click before the button disables is ignored
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmittingTransfer(true);
    try {
      const expired = accountExpired || draft.status === "PAYMENT_EXPIRED";
      const transfer = await openPaymentAccount(draft.id, { collectionBankId: chosenBank.id, pin }, { expired });
      setDraft(transfer);
      setAccountExpired(false);
      setDepositBank(chosenBank);
      setAuthOpen(false);
      setActive(1);
      window.scrollTo({ top: 0 });
    } catch (err) {
      const message = apiErrorMessage(err, "Couldn't submit the transfer");
      if (/pin/i.test(message)) {
        // wrong or locked PIN: the PIN modal again, fresh (it shows attempts left)
        handleError("Couldn't authorise the transfer", message);
        setPinTry((n) => n + 1);
      } else {
        // anything else: back to Choose bank, which shows the message
        setAuthOpen(false);
        setBankError(message);
        setBankOpen(true);
      }
    } finally {
      submittingRef.current = false;
      setSubmittingTransfer(false);
    }
  };

  // Everything the "Review and Pay" step shows, from what was entered
  const reviewData = (): ReviewData => {
    const v = form.values;
    const countryName = (code: string) => COUNTRY_OPTIONS.find((c) => c.value === code)?.label ?? "";
    const joinAddress = (a: AddressValues) =>
      [a.line1, a.line2, a.city, a.postalCode, countryName(a.country)].filter(Boolean).join(", ");
    const q = quote;
    // once submitted, the API's figures win over the local quote
    const va = virtualAccountOf(draft);
    const fig = figuresOf(draft);
    const cur = fig?.currency ?? sendCurrency;
    // "Pay exactly": the virtual account's amount (amount + fees), else the total debit
    const pay = va?.amount ?? fig?.totalDebit ?? (q ? q.totalDebit : amount);
    const payAmountText = `${symbolFor(va?.currency ?? cur)}${new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(pay)}`;
    const feePercent = fig?.feePercent ?? depositBank?.feePercent;
    return {
      amountText: payAmountText,
      sendCurrency: sendCurrency ?? "",
      depositBank: va?.bankName || depositBank?.name || "",
      virtualAccount: va,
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
        { label: "Guaranteed Exchange rate", value: fig?.rate ?? (q ? `${money(q.rate)} ${sendCurrency}` : "—") },
        { label: "Recipient gets", value: receiveAmount ? `${money(receiveAmount)} ${receiveCurrency}` : "—" },
        { label: "Payment method", value: `${receiveCurrency} - ${beneficiaryMethod.label}` },
        { label: "Total amount we’ll convert", value: `${money(fig?.sendAmount ?? amount)} ${cur}` },
        { label: "Fee percentage", value: feePercent != null ? `${feePercent}%` : "—" },
        { label: "Transaction fee", value: fig ? `${money(fig.fee)} ${cur}` : q ? `${money(q.fee)} ${q.feeCurrency}` : "—" },
      ],
      totalDebit: fig?.totalDebit != null ? `${money(fig.totalDebit)} ${cur}` : q ? `${money(q.totalDebit)} ${sendCurrency}` : "—",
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
    reloadLimits(); // the payment just made counts towards today's limit
    setChosenBank(null);
    clearDraft();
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

  const statusData = (): StatusData =>
    statusDataFor(reviewData(), {
      transfer: draft, evidence: proof, evidenceAt, state: paymentState, submittedAt,
      method: `${receiveCurrency} - ${beneficiaryMethod.label}`,
    });

  return (
    <main className={styles.page} data-step={active}>
      <MobileTopBar
        title={["Send money", "Review and pay", "Payment status"][active]}
        step={active < 2 ? ((active + 1) as 1 | 2) : undefined}
        // the review step's transfer is already saved: Save confirms it
        onSave={active === 0 ? handleSaveForLater : active === 1 && draft ? () => handleSuccess("Draft saved", `Saved as ${draft.reference}. You can continue later.`) : undefined}
        saving={savingDraft}
      />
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
        <>
        <PaymentStatus
          state={paymentState}
          data={statusData()}
          onReplaceEvidence={replaceEvidence}
          actions={
            <>
              <button type="button" className={styles.heroBtn} disabled={paymentState !== "completed"}>
                <Icon name="download-sm" />
                Download receipt
              </button>
              <button type="button" className={styles.heroBtn} onClick={() => router.push("/transactions")}>
                <Icon name="list" />
                View details
              </button>
            </>
          }
        />
        {simulateBox}
        </>
      ) : active === 1 ? (
        <>
        <ReviewAndPay
          key={draft?.updatedAt} // a new account restarts the countdown
          data={reviewData()}
          onGenerateNewAccount={openBankChoice}
          proof={proof}
          onProof={attachProof}
          proofUpload={proofUpload}
          proofError={proofError}
          onRetryProof={() => proof && attachProof(proof)}
          onEdit={() => setActive(0)}
          onExpiredChange={setAccountExpired}
        />
        {simulateBox}
        </>
      ) : (
      <div className={styles.row}>
        <div className={`${styles.leftCol} ${styles.formCol}`}>
          {/* You send ⇄ Recipient gets */}
          <AmountCard
            sendCurrency={sendCurrency}
            receiveCurrency={receiveCurrency}
            checkingSide={checkingSide}
            preloading={preloading}
            sendPicker={sendPicker}
            receivePicker={receivePicker}
            onPickSend={pickSend}
            onPickReceive={pickReceive}
            onOpenPicker={(side) => loadCurrencies(sourceFor(side))}
            typedSide={typedSide}
            sendAmount={sendAmount}
            receiveInput={receiveInput}
            amount={amount}
            onSendAmount={(v) => {
              setTypedSide("send");
              setSendAmount(v);
            }}
            onReceiveAmount={(v) => {
              setTypedSide("receive");
              setReceiveInput(v);
            }}
            canSwap={canSwap}
            swapTitle={swapTitle}
            onSwap={swap}
            rateReady={rateReady}
            rateLoading={rateLoading}
            rateCountdown={rateCountdown}
            displayRate={rateInfo?.displayRate}
            hasRate={!!rateInfo}
            quote={quote}
            error={amountError ?? receiveError ?? pairError}
          />

          {/* Beneficiary details: the fields follow the "to" currency, so only once there is one */}
          {receiveCurrency && checkingSide !== "to" && !beneficiarySupported && (
            <BeneficiaryUnavailableCard currency={receiveCurrency} />
          )}
          {receiveCurrency && checkingSide !== "to" && beneficiarySupported && (
            <BeneficiaryDetailsCard
              form={form}
              receiveCurrency={receiveCurrency}
              ngnBanks={ngnBanks}
              ngnBankName={ngnBankName}
              bankCheck={bankCheck}
              onChooseSaved={() => setSavedOpen(true)}
            />
          )}

          {/* More payment details */}
          <MoreDetailsCard form={form} open={moreDetails} onOpenChange={setMoreDetails} fullDetails={fullDetails} />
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

      {active === 0 ? (
        <MobileFooter
          items={checklist}
          label="Review transfer"
          onClick={handleContinue}
          ready={checklist.every((c) => c.state === "done")}
          loading={savingDraft}
          disabled={!!receiveCurrency && !beneficiarySupported}
        />
      ) : active === 1 ? (
        <MobileFooter
          items={[{ label: "Proof of payment", state: proof && proofUpload === "uploaded" ? "done" : "todo" }]}
          label="Submit for verification"
          onClick={submitPayment}
          disabled={!proof || proofUpload !== "uploaded" || accountExpired}
        />
      ) : (
        <MobileFooter
          label={paymentState === "action_required" ? "Re-upload evidence" : "Send another payment"}
          onClick={paymentState === "action_required" ? openEvidencePicker : startOver}
        />
      )}

      <AuthorizeModal
        key={pinTry}
        opened={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthorize={handleAuthorize}
        loading={submittingTransfer}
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
        onContinue={handleBankChosen}
        currency={sendCurrency ?? ""}
        transferId={draft?.id}
        error={bankError}
      />
    </main>
  );
}

// useSearchParams needs a Suspense boundary
export default function SendMoneyPage() {
  return <Suspense><SendMoney /></Suspense>;
}
