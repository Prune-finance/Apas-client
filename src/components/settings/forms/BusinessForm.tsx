"use client";

import BusinessLogo from "@/lib/store/business-logo";
import Image from "next/image";
import dayjs from "dayjs";
import { Skeleton } from "@mantine/core";
import { useCallback, useEffect, useMemo, useState } from "react";

import styles from "@/components/settings/styles/account.module.scss";
import uploadIcon from "@/assets/icons/settings/upload.svg";
import lock03Icon from "@/assets/icons/settings/lock-03.svg";
import chevronIcon from "@/assets/icons/settings/chevron.svg";
import checkCircleIcon from "@/assets/icons/settings/check-circle.svg";
import checkIcon from "@/assets/icons/settings/check.svg";
import fileIcon from "@/assets/icons/settings/file.svg";
import { Avatar, LockedField, SaveBar, Section, usePicturePicker } from "@/components/settings/account/parts";
import { SelectInputWithInsideLabel, TextInputWithInsideLabel } from "@/ui/components/InputWithLabel";
import { SecondaryBtn } from "@/ui/components/Buttons";
import useNotification from "@/lib/hooks/notification";
import { apiErrorMessage } from "@/lib/api/errors";
import {
  fetchBusinessSettings,
  removeBusinessLogo,
  updateBusinessSettings,
  uploadBusinessLogo,
} from "@/lib/api/settings";
import { BusinessSettings, BusinessSettingsBody, INDUSTRIES } from "@/lib/data/settings/types";

const date = (d?: string | null) => (d && dayjs(d).isValid() ? dayjs(d).format("D MMM YYYY") : "");

type Editable = BusinessSettingsBody;

const editableOf = (b: BusinessSettings): Editable => ({
  tradingName: b.tradingName ?? "",
  industry: b.industry ?? "",
  website: b.website ?? "",
  street: b.address?.street ?? "",
  city: b.address?.city ?? "",
  state: b.address?.state ?? "",
});

const REQUIRED: [keyof Editable, string][] = [
  ["tradingName", "a trading name"],
  ["street", "the street address"],
  ["city", "the city"],
  ["state", "the state"],
];

// "acme.com", "www.acme.com", "https://acme.com/about": a host with a dot, no spaces
const WEBSITE = /^(https?:\/\/)?[^\s/$.?#][^\s]*\.[^\s]{2,}$/i;

const STATUS_LABEL: Record<string, string> = { APPROVED: "Approved", PENDING: "In review", REJECTED: "Rejected" };
const statusLabel = (s: string) => STATUS_LABEL[s] ?? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

/**
 * Settings → Business (Figma 16473:190494). GET /v2/settings/business; the
 * trading name, industry, website and address save with PATCH; the logo
 * uploads (POST …/logo) or is removed (DELETE …/logo) on its own.
 * Verified details are always locked; everything is locked when !canEdit.
 */
export default function BusinessForm() {
  const { handleError, handleSuccess } = useNotification();

  const [business, setBusiness] = useState<BusinessSettings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [values, setValues] = useState<Editable | null>(null);
  const [saving, setSaving] = useState(false);
  const [logoBusy, setLogoBusy] = useState<"upload" | "remove" | null>(null);
  const [tried, setTried] = useState(false);

  const saved = useMemo(() => (business ? editableOf(business) : null), [business]);

  // a fresh copy from the server resets the form to it
  const take = useCallback((b: BusinessSettings) => {
    setBusiness(b);
    setValues(editableOf(b));
    setTried(false);
  }, []);

  const load = useCallback(() => {
    setLoadError(null);
    fetchBusinessSettings()
      .then(take)
      .catch((err) => setLoadError(apiErrorMessage(err, "We couldn't load your business details")));
  }, [take]);

  useEffect(load, [load]);

  // the header's logo follows this one: loaded, uploaded or removed
  const setHeaderLogo = BusinessLogo((s) => s.setLogo);
  useEffect(() => {
    if (business) setHeaderLogo(business.logoUrl ?? null);
  }, [business, setHeaderLogo]);

  const picker = usePicturePicker(
    async (file) => {
      setLogoBusy("upload");
      try {
        // only the logo changes: keep what's being typed in the form
        setBusiness(await uploadBusinessLogo(file));
        handleSuccess("Logo saved", "Your company logo has been updated");
      } catch (err) {
        handleError("Logo not saved", apiErrorMessage(err, "We couldn't upload your logo"));
      } finally {
        setLogoBusy(null);
      }
    },
    (msg) => handleError("Can't use that image", msg)
  );

  const removeLogo = async () => {
    setLogoBusy("remove");
    try {
      setBusiness(await removeBusinessLogo());
      handleSuccess("Logo removed", "Your company logo has been removed");
    } catch (err) {
      handleError("Logo not removed", apiErrorMessage(err, "We couldn't remove your logo"));
    } finally {
      setLogoBusy(null);
    }
  };

  if (loadError) {
    return (
      <div className={styles.panel}>
        <div className={styles.card} role="alert">
          <p className={styles.hint}>{loadError}</p>
          <SecondaryBtn text="Try again" action={load} size="sm" style={{ alignSelf: "flex-start" }} />
        </div>
      </div>
    );
  }

  if (!business || !values || !saved) {
    return (
      <div className={styles.panel} aria-busy>
        {[0, 1, 2].map((i) => (
          <div key={i} className={styles.section}>
            <div className={styles.sectionText}>
              <Skeleton height={16} width={140} />
              <Skeleton height={14} width={220} />
            </div>
            <div className={styles.sectionBody}>
              <div className={styles.card}>
                <Skeleton height={48} radius={8} />
                <Skeleton height={48} radius={8} />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  const canEdit = business.canEdit;
  const set = (key: keyof Editable) => (v: string | null) => setValues((s) => (s ? { ...s, [key]: v ?? "" } : s));
  const changed = (Object.keys(saved) as (keyof Editable)[]).filter((k) => values[k].trim() !== saved[k]).length;

  const missing = REQUIRED.filter(([k]) => !values[k].trim());
  const badWebsite = !!values.website.trim() && !WEBSITE.test(values.website.trim());
  const errorOf = (k: keyof Editable) => ((tried || saved[k] !== "") && !values[k].trim() ? "Required" : undefined);

  const save = async () => {
    setTried(true);
    if (missing.length) return handleError("Check your details", `Enter ${missing.map(([, l]) => l).join(", ")}.`);
    if (badWebsite) return handleError("Check your details", "Enter a website like acme.com.");
    setSaving(true);
    try {
      const body = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()])) as Editable;
      take(await updateBusinessSettings(body));
      handleSuccess("Business details saved", "Your business details have been updated");
    } catch (err) {
      handleError("Not saved", apiErrorMessage(err, "We couldn't save your business details"));
    } finally {
      setSaving(false);
    }
  };

  const industries =
    !values.industry || INDUSTRIES.includes(values.industry) ? INDUSTRIES : [values.industry, ...INDUSTRIES];
  const verification = business.verification;
  const verified = !!verification?.verified;
  const tier = verification?.tier?.name;

  const text = (key: keyof Editable, label: string, opts?: { optional?: boolean; maxLength?: number; url?: boolean }) =>
    canEdit ? (
      <div className={styles.field}>
        <TextInputWithInsideLabel
          label={label}
          value={values[key]}
          onChange={(e) => set(key)(e.currentTarget.value)}
          error={key === "website" ? (badWebsite ? "Enter a website like acme.com" : undefined) : errorOf(key)}
          maxLength={opts?.maxLength ?? 120}
          inputMode={opts?.url ? "url" : undefined}
          withAsterisk={opts?.optional ? false : undefined}
          disabled={saving}
        />
      </div>
    ) : (
      <LockedField label={label} value={values[key]} />
    );

  return (
    <div className={`${styles.panel} ${changed ? styles.withSaveBar : ""}`}>
      <Section title="Company details" description="Shown as the sender on transfers and receipts.">
        <div className={styles.card}>
          <div className={styles.pictureRow}>
            <Avatar src={business.logoUrl} name={business.tradingName || business.registeredName} />
            <div className={styles.pictureText}>
              <strong>Company logo</strong>
              <span>PNG or JPG, at least 200 by 200 pixels, 5MB max.</span>
            </div>
            {canEdit && (
              <>
                {business.logoUrl && (
                  <button type="button" className={styles.action} onClick={removeLogo} disabled={logoBusy !== null}>
                    {logoBusy === "remove" ? "Removing…" : "Remove"}
                  </button>
                )}
                <button
                  type="button"
                  className={styles.outlineBtn}
                  onClick={picker.open}
                  disabled={logoBusy !== null}
                  aria-busy={logoBusy === "upload"}
                >
                  <Image src={uploadIcon} alt="" width={24} height={24} />
                  {logoBusy === "upload" ? "Uploading…" : business.logoUrl ? "Change logo" : "Upload logo"}
                </button>
                {picker.element}
              </>
            )}
          </div>

          <LockedField label="Registered name" value={business.registeredName ?? ""} />

          <div className={styles.rowWrap}>
            <div className={styles.field}>
              <LockedField label="RC number" value={business.registrationNumber ?? ""} />
            </div>
            <div className={styles.field}>
              <LockedField label="Date Registered" value={date(business.registeredOn)} />
            </div>
            <p className={styles.hint}>
              <Image src={lock03Icon} alt="" width={16} height={16} />
              {canEdit
                ? "Verified details can't be edited here. Contact support to change them."
                : "Only an Admin can change the business details."}
            </p>
          </div>

          {text("tradingName", "Trading name")}

          <div className={styles.row}>
            {canEdit ? (
              <div className={styles.field} data-kind="select">
                <SelectInputWithInsideLabel
                  label="Industry"
                  data={industries}
                  value={values.industry || null}
                  onChange={set("industry")}
                  searchable
                  allowDeselect={false}
                  withAsterisk={false}
                  disabled={saving}
                  rightSection={<Image src={chevronIcon} alt="" width={24} height={24} />}
                />
              </div>
            ) : (
              <LockedField label="Industry" value={values.industry} />
            )}
            {text("website", "Website", { optional: true, maxLength: 200, url: true })}
          </div>
        </div>
      </Section>

      <Section title="Registered address" description="Used as the sender address on SWIFT transfers.">
        <div className={styles.card}>
          {text("street", "Street address", { maxLength: 200 })}
          <div className={styles.row}>
            {text("city", "City")}
            {text("state", "State")}
            <LockedField label="Country" value={business.address?.country ?? ""} />
          </div>
        </div>
      </Section>

      <hr className={styles.divider} />

      <Section title="Verification" description="What we checked when you opened your account">
        <div className={styles.card}>
          <div className={styles.verified} data-tone={verified ? undefined : "pending"}>
            {verified && <Image src={checkCircleIcon} alt="" width={24} height={24} />}
            <div className={styles.verifiedText} data-tone={verified ? undefined : "pending"}>
              <strong>{verified ? "Business verified" : "Verification in progress"}</strong>
              <span>
                {verified
                  ? verification?.approvedAt
                    ? `Approved on ${date(verification.approvedAt)}`
                    : "Approved"
                  : "We'll let you know once it's done"}
              </span>
            </div>
            {tier && <span className={styles.tier}>🥇{tier}</span>}
          </div>

          {!!verification?.documents?.length && (
            <div className={styles.list}>
              {verification.documents.map((d, i) => (
                <div key={`${d.kind}-${i}`} className={styles.docRow}>
                  <Image src={fileIcon} alt="" width={24} height={24} />
                  <div className={styles.docText}>
                    <strong>{d.name}</strong>
                    <span>
                      {[d.issuer, d.uploadedAt && `uploaded ${date(d.uploadedAt)}`].filter(Boolean).join(", ")}
                    </span>
                  </div>
                  <span className={styles.status} data-status={d.status}>
                    {d.status === "APPROVED" && <Image src={checkIcon} alt="" width={16} height={16} />}
                    {statusLabel(d.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Section>

      <hr className={styles.divider} />

      {canEdit && <SaveBar count={changed} saving={saving} onDiscard={() => take(business)} onSave={save} />}
    </div>
  );
}
