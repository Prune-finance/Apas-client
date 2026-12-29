"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { TextInputProps } from "@mantine/core";

import styles from "@/components/settings/styles/account.module.scss";
import lockIcon from "@/assets/icons/settings/lock-field.svg";
import { TextInputWithInsideLabel } from "@/ui/components/InputWithLabel";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";

/** A settings section: its title and note on the left, the content on the right. */
export function Section({
  title,
  description,
  children,
  bodyClassName,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  bodyClassName?: string;
}) {
  return (
    <section className={styles.section} aria-label={title}>
      <div className={styles.sectionText}>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <div className={[styles.sectionBody, bodyClassName].filter(Boolean).join(" ")}>{children}</div>
    </section>
  );
}

/** A field that can't be changed here (verified details, email, role): grey, with a lock. */
export function LockedField({ label, value, ...props }: { label: string; value: string } & TextInputProps) {
  return (
    <div className={styles.field}>
      <TextInputWithInsideLabel
        label={label}
        value={value || "—"}
        disabled
        readOnly
        withAsterisk={false}
        fitText={false}
        rightSection={<Image src={lockIcon} alt="" width={24} height={24} />}
        aria-readonly
        {...props}
      />
    </div>
  );
}

/** "OD" for "Odafe David"; "1L" for "1905 Logistics". */
export function initials(name?: string | null) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** The round picture: an image when there is one, else the initials. */
export function Avatar({ src, name }: { src?: string | null; name?: string | null }) {
  return (
    <span className={styles.avatar} aria-hidden>
      {/* a blob: preview or the API's URL, so a plain img */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" /> : initials(name)}
    </span>
  );
}

/** Picks a PNG or JPG for a logo / profile picture and hands back a preview URL. */
export function usePicturePicker(onPick: (file: File, previewUrl: string) => void, onError: (msg: string) => void) {
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);

  // let go of the preview URLs on the way out
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const element = (
    <input
      ref={input}
      type="file"
      accept="image/png,image/jpeg"
      hidden
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (!["image/png", "image/jpeg"].includes(file.type)) return onError("Choose a PNG or JPG image.");
        if (file.size > 5 * 1024 * 1024) return onError("Choose an image under 5 MB.");
        const url = URL.createObjectURL(file);
        // the API wants at least 200 x 200 pixels
        const img = new window.Image();
        img.onload = () => {
          if (img.naturalWidth < 200 || img.naturalHeight < 200) {
            URL.revokeObjectURL(url);
            return onError("Choose an image at least 200 by 200 pixels.");
          }
          urls.current.push(url);
          onPick(file, url);
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          onError("We couldn't read that image. Try another PNG or JPG.");
        };
        img.src = url;
      }}
    />
  );

  return { open: () => input.current?.click(), element };
}

/** The bar along the bottom while there are unsaved changes (Figma "Buton" 16473:191870). */
export function SaveBar({
  count,
  saving,
  onDiscard,
  onSave,
}: {
  count: number;
  saving?: boolean;
  onDiscard: () => void;
  onSave: () => void;
}) {
  if (count <= 0) return null;
  return (
    <div className={styles.saveBar} role="region" aria-label="Unsaved changes">
      <span className={styles.unsaved} aria-live="polite">
        {count} unsaved {count === 1 ? "change" : "changes"}
      </span>
      <SecondaryBtn
        text="Discard"
        action={onDiscard}
        disabled={saving}
        h={40}
        px={18}
        fz={14}
        fw={500}
        c="var(--prune-text-gray-700)"
        bg="var(--prune-text-gray-100)"
        style={{ borderColor: "var(--prune-gray-200)", boxShadow: "0 1px 2px 0 rgba(16, 24, 40, 0.05)" }}
      />
      <PrimaryBtn text="Save changes" action={onSave} loading={saving} h={40} w={160} fz={16} fw={500} c="#101828" />
    </div>
  );
}
