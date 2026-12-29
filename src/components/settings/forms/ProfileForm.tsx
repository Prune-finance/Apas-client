"use client";

import Image from "next/image";
import Link from "next/link";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";

import styles from "@/components/settings/styles/account.module.scss";
import chevronIcon from "@/assets/icons/settings/chevron.svg";
import { Avatar, LockedField, SaveBar, Section, usePicturePicker } from "@/components/settings/account/parts";
import { SelectInputWithInsideLabel, TextInputWithInsideLabel } from "@/ui/components/InputWithLabel";
import useNotification from "@/lib/hooks/notification";
import User from "@/lib/store/user";
import { fetchMe } from "@/lib/api/team";
import { removeProfilePicture, updateProfile, uploadProfilePicture } from "@/lib/api/settings";
import { apiErrorMessage } from "@/lib/api/errors";
import type { UserData } from "@/lib/hooks/admins";

const DATE_FORMATS = ["D MMM YYYY", "DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"];

/** "Africa/Lagos (GMT+1)": the zone and its short name today. */
function zoneLabel(zone: string) {
  try {
    const short = new Intl.DateTimeFormat("en-GB", { timeZone: zone, timeZoneName: "short" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName")?.value;
    return short ? `${zone} (${short})` : zone;
  } catch {
    return zone;
  }
}

function allZones(): string[] {
  try {
    const list = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone");
    if (list?.length) return list;
  } catch {
    // older browsers: fall back to the user's own zone
  }
  return [Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"];
}

type Values = { fullName: string; timezone: string; dateFormat: string };

/**
 * Settings → My Profile (Figma 16473:191614). From /auth/me: name, email, role,
 * picture, timezone and date format; the name, timezone and date format save
 * with PATCH /v1/auth/me, the picture on its own (POST / DELETE /v1/auth/me/picture).
 * Email and role are locked here.
 */
export default function ProfileForm() {
  const { user, setUser } = User();
  const { handleError, handleSuccess } = useNotification();
  const [saving, setSaving] = useState(false);
  const [tried, setTried] = useState(false);
  const [pictureBusy, setPictureBusy] = useState<"upload" | "remove" | null>(null);

  // the answer holds part of the user (name, picture, preferences): merge it in
  const merge = (part: Partial<UserData> | null) => {
    const current = User.getState().user;
    if (current && part) setUser({ ...current, ...part });
  };

  // the stored user can be stale: take a fresh /auth/me when the tab opens
  useEffect(() => {
    fetchMe()
      .then((me) => {
        const current = User.getState().user;
        if (me && current) setUser({ ...current, ...(me as Partial<UserData>) });
      })
      .catch(() => {
        // keep the stored copy; the header refreshes it too
      });
  }, [setUser]);

  const fullName = user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  const ownZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC", []);

  const saved: Values = useMemo(
    () => ({
      fullName,
      timezone: user?.timezone || ownZone,
      dateFormat: user?.dateFormat || DATE_FORMATS[0],
    }),
    [fullName, user?.timezone, user?.dateFormat, ownZone]
  );

  const [values, setValues] = useState<Values>(saved);
  const [zones, setZones] = useState<{ value: string; label: string }[]>([]);

  // /auth/me can refresh after the first render
  useEffect(() => setValues(saved), [saved]);

  // the long zone list is built once, on the client
  useEffect(() => {
    const list = allZones();
    if (!list.includes(saved.timezone)) list.unshift(saved.timezone);
    setZones(list.map((z) => ({ value: z, label: zoneLabel(z) })));
  }, [saved.timezone]);

  const formats = useMemo(() => {
    const list = DATE_FORMATS.includes(saved.dateFormat) ? DATE_FORMATS : [saved.dateFormat, ...DATE_FORMATS];
    const today = dayjs();
    return list.map((f) => ({ value: f, label: today.format(f) }));
  }, [saved.dateFormat]);

  const picker = usePicturePicker(
    async (file) => {
      setPictureBusy("upload");
      try {
        merge(await uploadProfilePicture(file));
        handleSuccess("Profile picture saved", "Your profile picture has been updated");
      } catch (err) {
        handleError("Picture not saved", apiErrorMessage(err, "We couldn't upload your picture"));
      } finally {
        setPictureBusy(null);
      }
    },
    (msg) => handleError("Can't use that image", msg)
  );

  const removePicture = async () => {
    setPictureBusy("remove");
    try {
      merge(await removeProfilePicture());
      handleSuccess("Profile picture removed", "Your profile picture has been removed");
    } catch (err) {
      handleError("Picture not removed", apiErrorMessage(err, "We couldn't remove your picture"));
    } finally {
      setPictureBusy(null);
    }
  };

  const changed = (Object.keys(saved) as (keyof Values)[]).filter((k) => values[k].trim() !== saved[k]).length;

  const discard = () => {
    setValues(saved);
    setTried(false);
  };

  const save = async () => {
    setTried(true);
    const body = { fullName: values.fullName.trim(), timezone: values.timezone, dateFormat: values.dateFormat };
    if (!body.fullName) return handleError("Check your details", "Enter your full name.");
    setSaving(true);
    try {
      // what was sent, then whatever the answer says was saved
      merge({ ...body, ...((await updateProfile(body)) ?? {}) });
      setTried(false);
      handleSuccess("Profile saved", "Your profile has been updated");
    } catch (err) {
      handleError("Not saved", apiErrorMessage(err, "We couldn't save your profile"));
    } finally {
      setSaving(false);
    }
  };

  const role = user?.roles?.[0] || user?.role || "";

  return (
    <div className={`${styles.panel} ${changed ? styles.withSaveBar : ""}`}>
      <Section title="Personal details" description="How you appear to your team and where we contact you.">
        <div className={styles.card}>
          <div className={styles.pictureRow}>
            <Avatar src={user?.avatarUrl} name={values.fullName || fullName} />
            <div className={styles.pictureText}>
              <strong>Profile picture</strong>
              <span>Your team sees this next to your name.</span>
            </div>
            {user?.avatarUrl && (
              <button type="button" className={styles.action} onClick={removePicture} disabled={pictureBusy !== null}>
                {pictureBusy === "remove" ? "Removing…" : "Remove"}
              </button>
            )}
            <button
              type="button"
              className={styles.outlineBtn}
              onClick={picker.open}
              disabled={pictureBusy !== null}
              aria-busy={pictureBusy === "upload"}
            >
              {pictureBusy === "upload" ? "Uploading…" : "Change picture"}
            </button>
            {picker.element}
          </div>

          <div className={styles.field}>
            <TextInputWithInsideLabel
              label="Full name"
              required
              value={values.fullName}
              onChange={(e) => {
                const fullName = e.currentTarget.value;
                setValues((s) => ({ ...s, fullName }));
              }}
              maxLength={120}
              autoComplete="name"
              error={values.fullName.trim() || !(tried || saved.fullName) ? undefined : "Required"}
              disabled={saving}
            />
          </div>

          <div className={styles.fields} style={{ gap: 8 }}>
            <LockedField label="Work email" value={user?.email ?? ""} />
            <p className={styles.hint}>To change your email, contact admin</p>
          </div>

          <LockedField label="Role" value={role} />

          <Link href="/roles" className={styles.link}>
            Manage roles in Roles and Permission
          </Link>
        </div>
      </Section>

      <Section title="Preference" description="Only changes how Prune looks for you.">
        <div className={styles.card}>
          <div className={styles.row}>
            <div className={styles.field} data-kind="select">
              <SelectInputWithInsideLabel
                label="Timezone"
                data={zones}
                value={values.timezone}
                onChange={(v) => v && setValues((s) => ({ ...s, timezone: v }))}
                searchable
                allowDeselect={false}
                withAsterisk={false}
                limit={80}
                rightSection={<Image src={chevronIcon} alt="" width={24} height={24} />}
              />
            </div>
            <div className={styles.field} data-kind="select">
              <SelectInputWithInsideLabel
                label="Time format"
                data={formats}
                value={values.dateFormat}
                onChange={(v) => v && setValues((s) => ({ ...s, dateFormat: v }))}
                allowDeselect={false}
                withAsterisk={false}
                rightSection={<Image src={chevronIcon} alt="" width={24} height={24} />}
              />
            </div>
          </div>
        </div>
      </Section>

      <SaveBar count={changed} saving={saving} onDiscard={discard} onSave={save} />
    </div>
  );
}
