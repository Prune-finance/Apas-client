"use client";

import { Dispatch, SetStateAction, useState } from "react";
import { Loader, UnstyledButton } from "@mantine/core";
import { Dropzone, MIME_TYPES } from "@mantine/dropzone";
import { IconInfoCircle } from "@tabler/icons-react";
import { TextInputWithInsideLabel } from "@/ui/components/InputWithLabel";
import { parseError } from "@/lib/actions/auth";
import { deleteSendMoneyDocument, uploadSendMoneyDocument } from "@/lib/api/send-money";
import { rejectionMessage, UPLOAD_MAX_BYTES } from "@/lib/data/send-money/documents";
import useNotification from "@/lib/hooks/notification";
import { Icon } from "./Icon";
import styles from "@/components/send-money/styles/styles.module.scss";

// Figma: Document Details — empty (16007:180976), missing (16022:193369),
// uploaded (16022:192795), several files (16007:182102)

export const DOCUMENT_TYPES = ["Invoice", "Contract", "Purchase order", "Proforma invoice", "Other"];

export type PaymentDocument = {
  id: string;
  /** null for a file already on the draft being edited: see `stored` */
  file: File | null;
  /** a file already on the draft (it can't be uploaded again from here) */
  stored?: { name: string; size: number };
  type: string | null;
  number: string;
  /** Save → POST /send-money/documents: idle (not saved yet) → saving → saved, or failed */
  upload: "idle" | "uploading" | "uploaded" | "failed";
  /** the document id from the API, sent with the transfer */
  documentId: string | null;
  /** the type and number the stored copy was saved with */
  savedAs: { type: string; number: string } | null;
  uploadError?: string;
};

export const documentName = (doc: PaymentDocument) => doc.file?.name ?? doc.stored?.name ?? "Document";
export const documentSize = (doc: PaymentDocument) => doc.file?.size ?? doc.stored?.size ?? 0;

/** A file already on the draft, as a document on the form (its type and number can still change). */
export const storedDocument = (d: {
  id: string;
  kind: string | null;
  number: string | null;
  fileName: string;
  size: number;
}): PaymentDocument => {
  const type = d.kind ?? null;
  const number = d.number ?? "";
  return {
    id: `stored-${d.id}`,
    file: null,
    stored: { name: d.fileName, size: d.size },
    type,
    number,
    upload: "uploaded",
    documentId: d.id,
    savedAs: type ? { type, number } : null,
  };
};

export const isDocumentFilled = (doc: PaymentDocument) => !!doc.type && !!doc.number.trim();

/** Saved, and not changed since: the stored copy matches what is on screen. */
export const isDocumentSaved = (doc: PaymentDocument) =>
  doc.upload === "uploaded" &&
  !!doc.documentId &&
  doc.savedAs?.type === doc.type &&
  doc.savedAs?.number === doc.number.trim();

/** Ready to go with the transfer. */
export const isDocumentComplete = (doc: PaymentDocument) => isDocumentFilled(doc) && isDocumentSaved(doc);

/** The API's document kind: the chip label as shown, e.g. "Invoice" (as in the transfer sample). */
export const documentKind = (type: string) => type.trim();

export const fileSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)}mb` : `${Math.max(1, Math.round(bytes / 1024))}kb`;

const extension = (name: string) => (name.split(".").pop() ?? "").toUpperCase().slice(0, 4);

export function FileIcon({ name }: { name: string }) {
  return (
    <span className={styles.fileIcon} aria-hidden="true">
      <span className={styles.filePage}><Icon name="file-page" /></span>
      <span className={styles.fileBadge}><Icon name="file-badge" /></span>
      <span className={styles.fileExt}>{extension(name)}</span>
    </span>
  );
}

function Upload({ error, onFile }: { error: boolean; onFile: (file: File) => void }) {
  // a file turned away before upload (wrong type or over 5MB)
  const [rejected, setRejected] = useState<string | null>(null);
  return (
    <>
    <Dropzone
      className={styles.dropzone}
      data-error={error || !!rejected || undefined}
      onDrop={(files) => {
        setRejected(null);
        if (files[0]) onFile(files[0]);
      }}
      onReject={(rejections) =>
        setRejected(rejectionMessage(rejections[0]?.errors.map((e) => e.code) ?? []))
      }
      accept={[MIME_TYPES.jpeg, MIME_TYPES.png, MIME_TYPES.pdf]}
      maxSize={UPLOAD_MAX_BYTES}
      multiple={false}
    >
      <div className={styles.dropInner}>
        <Icon name="upload-cloud" />
        <span className={styles.dropText}>
          Drag &amp; drop file to Upload or <span>Browse</span>
        </span>
        <span className={styles.dropFormats}>Supported formats: JPEG, PNG, PDF · 5MB max</span>
      </div>
    </Dropzone>
    {rejected && (
      <span className={styles.docError} role="alert">
        <IconInfoCircle size={12} aria-hidden="true" /> {rejected}
      </span>
    )}
    </>
  );
}

export default function DocumentDetails({
  documents,
  onChange,
  expandedId,
  onExpand,
  adding,
  onAdding,
  error,
}: {
  documents: PaymentDocument[];
  onChange: Dispatch<SetStateAction<PaymentDocument[]>>;
  expandedId: string | null;
  onExpand: (id: string | null) => void;
  adding: boolean;
  onAdding: (adding: boolean) => void;
  /** Shown after Continue when no document is added or one is missing its type/number */
  error: string | null;
}) {
  const { handleError } = useNotification();

  // functional updates: a save finishes after other changes may have happened
  const update = (id: string, patch: Partial<PaymentDocument>) =>
    onChange((docs) => docs.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  // Save: POST /send-money/documents with the file, its type and number
  const save = async (doc: PaymentDocument) => {
    if (!isDocumentFilled(doc) || doc.upload === "uploading") return;
    const type = doc.type!;
    const number = doc.number.trim();
    const previous = doc.documentId;
    if (!doc.file) {
      // already on the draft: its new type and number go with the draft's changes
      if (!doc.documentId) {
        update(doc.id, { upload: "failed", uploadError: "Remove this file and upload it again" });
        return;
      }
      update(doc.id, { upload: "uploaded", savedAs: { type, number }, number, uploadError: undefined });
      if (expandedId === doc.id) onExpand(null);
      return;
    }
    const file = doc.file;
    update(doc.id, { upload: "uploading", uploadError: undefined });
    try {
      const saved = await uploadSendMoneyDocument(file, "SUPPORTING", {
        kind: documentKind(type),
        number,
      });
      update(doc.id, {
        upload: "uploaded",
        documentId: saved.id,
        savedAs: { type, number },
        number,
      });
      // saved again after an edit: the old copy is no longer needed
      if (previous && previous !== saved.id) deleteSendMoneyDocument(previous).catch(() => {});
      if (expandedId === doc.id) onExpand(null);
    } catch (err) {
      update(doc.id, {
        // a copy saved before stays valid; this attempt failed
        upload: "failed",
        uploadError: parseError(err) || "Couldn't save the document",
      });
    }
  };

  const addFile = (file: File) => {
    const id = `${Date.now()}-${file.name}`;
    onChange((docs) => [
      ...docs,
      { id, file, type: null, number: "", upload: "idle", documentId: null, savedAs: null },
    ]);
    onExpand(id);
    onAdding(false);
  };

  // take it off the list at once; if the API had stored it, delete it there too.
  // A file already on the draft is left alone: saving the draft takes it off.
  const remove = (id: string) => {
    const doc = documents.find((d) => d.id === id);
    onChange((docs) => docs.filter((d) => d.id !== id));
    if (expandedId === id) onExpand(null);
    if (doc?.documentId && !doc.stored)
      deleteSendMoneyDocument(doc.documentId).catch((err) =>
        handleError("Couldn't remove the document", parseError(err))
      );
  };

  const showUpload = documents.length === 0 || adding;
  const needsDetails = documents.filter((d) => !isDocumentComplete(d)).length;

  return (
    <section
      className={`${styles.card} ${styles.docCard}`}
      data-error={error ? true : undefined}
      aria-labelledby="document-title"
    >
      <div className={styles.docHead}>
        <div className={styles.docTitleRow}>
          <h2 id="document-title" className={styles.cardTitle}>Document Details</h2>
          <span
            className={`${styles.badge} ${styles.badgeRequired} ${needsDetails ? styles.desktopOnly : ""}`}
            data-error={error ? true : undefined}
          >
            Required
          </span>
          {/* phones: how many files still need their type, number or Save (Figma 16108:180853) */}
          {needsDetails > 0 && (
            <span className={`${styles.badge} ${styles.badgeRequired} ${styles.badgeIcon} ${styles.mobileOnly}`}>
              <Icon name="circle-warning-amber" />
              {needsDetails} needs details
            </span>
          )}
        </div>
        <p className={styles.docHint}>Upload an invoice, contract or purchase order that matches the payment</p>
      </div>

      {/* Figma 16022:193550: its own row between the description and the upload area */}
      {error && (
        <span className={`${styles.docError} ${styles.docErrorRow}`} role="alert">
          <Icon name="circle-warning" /> {error}
        </span>
      )}

      {documents.map((doc) => {
        const open = doc.id === expandedId;
        const saved = isDocumentComplete(doc);
        const saving = doc.upload === "uploading";
        // Figma 16022:194589: the red pill until the document is saved
        const status = saving
          ? null
          : doc.upload === "failed"
            ? doc.uploadError
            : !isDocumentFilled(doc)
              ? "Choose a type and add its number"
              : !saved
                ? "Save this document"
                : null;

        return (
          <div key={doc.id} className={styles.docEntry} data-open={open || undefined}>
            <UnstyledButton
              className={styles.docEntryHead}
              onClick={() => onExpand(open ? null : doc.id)}
              aria-expanded={open}
              aria-label={`${documentName(doc)}: ${open ? "collapse" : "expand"}`}
            >
              <span className={styles.fileMain}>
                <FileIcon name={documentName(doc)} />
                <span className={styles.fileText}>
                  <span className={styles.fileName} title={documentName(doc)}>{documentName(doc)}</span>
                  {saving ? (
                    <span className={styles.fileMeta}>
                      <Loader size={12} color="#97ad05" />
                      {fileSize(documentSize(doc))} · Saving…
                    </span>
                  ) : status ? (
                    <span className={styles.docPill} role={doc.upload === "failed" ? "alert" : undefined}>
                      <Icon name="circle-warning" />
                      {status}
                    </span>
                  ) : (
                    <span className={styles.fileMeta}>
                      <Icon name="check-circle" />
                      {`${doc.type}, ${doc.number}`}
                    </span>
                  )}
                </span>
              </span>
              <span className={styles.fileAction}>
                <Icon name={open ? "chevron-up-lg" : "chevron-down-lg"} />
              </span>
            </UnstyledButton>

            {open && (
              <div className={styles.docBody}>
                <div className={styles.docTypes}>
                  <span className={styles.docTypesLabel}>What is this document?</span>
                  <div className={styles.chips} role="radiogroup" aria-label="Document type">
                    {DOCUMENT_TYPES.map((type) => {
                      const selected = doc.type === type;
                      return (
                        <UnstyledButton
                          key={type}
                          role="radio"
                          aria-checked={selected}
                          className={styles.chip}
                          data-selected={selected || undefined}
                          disabled={saving}
                          onClick={() => update(doc.id, { type })}
                        >
                          {selected && <Icon name="chip-check" />}
                          {type}
                        </UnstyledButton>
                      );
                    })}
                  </div>
                </div>
                <TextInputWithInsideLabel
                  label="Invoice / document number"
                  value={doc.number}
                  disabled={saving}
                  onChange={(e) => update(doc.id, { number: e.currentTarget.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      save(doc);
                    }
                  }}
                />
                <div className={styles.docFooter}>
                  <button
                    type="button"
                    className={styles.docRemove}
                    onClick={() => remove(doc.id)}
                    disabled={saving}
                  >
                    <Icon name="trash-muted" />
                    Remove file
                  </button>
                  <button
                    type="button"
                    className={styles.docSave}
                    data-saved={saved || undefined}
                    onClick={() => save(doc)}
                    disabled={saving || !isDocumentFilled(doc) || saved}
                  >
                    {saving ? <Loader size={14} color="#758604" /> : <Icon name="save-check" />}
                    {saving ? "Saving…" : saved ? "Saved" : "Save"}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {showUpload && <Upload error={!!error && documents.length === 0} onFile={addFile} />}

      {documents.length > 0 && !adding && (
        <button type="button" className={styles.linkBtn} onClick={() => onAdding(true)}>
          <Icon name="plus" />
          Add another file
        </button>
      )}
    </section>
  );
}
