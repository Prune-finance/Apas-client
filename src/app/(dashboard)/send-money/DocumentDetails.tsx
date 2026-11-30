"use client";

import { UnstyledButton } from "@mantine/core";
import { Dropzone, MIME_TYPES } from "@mantine/dropzone";
import { IconInfoCircle } from "@tabler/icons-react";
import { TextInputWithInsideLabel } from "@/ui/components/InputWithLabel";
import { Icon } from "./Icon";
import styles from "./styles.module.scss";

// Figma: Document Details — empty (16007:180976), missing (16022:193369),
// uploaded (16022:192795), several files (16007:182102)

export const DOCUMENT_TYPES = ["Invoice", "Contract", "Purchase order", "Proforma invoice", "Other"];

export type PaymentDocument = {
  id: string;
  file: File;
  type: string | null;
  number: string;
};

export const isDocumentComplete = (doc: PaymentDocument) => !!doc.type && !!doc.number.trim();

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
  return (
    <Dropzone
      className={styles.dropzone}
      data-error={error || undefined}
      onDrop={(files) => files[0] && onFile(files[0])}
      accept={[MIME_TYPES.jpeg, MIME_TYPES.png, MIME_TYPES.pdf]}
      multiple={false}
    >
      <div className={styles.dropInner}>
        <Icon name="upload-cloud" />
        <span className={styles.dropText}>
          Drag &amp; drop file to Upload or <span>Browse</span>
        </span>
        <span className={styles.dropFormats}>Supported formats: JPEG, PNG, PDF</span>
      </div>
    </Dropzone>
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
  onChange: (docs: PaymentDocument[]) => void;
  expandedId: string | null;
  onExpand: (id: string | null) => void;
  adding: boolean;
  onAdding: (adding: boolean) => void;
  /** Shown after Continue when no document is added or one is missing its type/number */
  error: string | null;
}) {
  const update = (id: string, patch: Partial<PaymentDocument>) =>
    onChange(documents.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const addFile = (file: File) => {
    const id = `${Date.now()}-${file.name}`;
    onChange([...documents, { id, file, type: null, number: "" }]);
    onExpand(id);
    onAdding(false);
  };

  const remove = (id: string) => {
    const rest = documents.filter((d) => d.id !== id);
    onChange(rest);
    if (expandedId === id) onExpand(null);
  };

  const showUpload = documents.length === 0 || adding;

  return (
    <section
      className={`${styles.card} ${styles.docCard}`}
      data-error={error ? true : undefined}
      aria-labelledby="document-title"
    >
      <div className={styles.docHead}>
        <div className={styles.docTitleRow}>
          <h2 id="document-title" className={styles.cardTitle}>Document Details</h2>
          <span className={`${styles.badge} ${styles.badgeRequired}`}>Required</span>
        </div>
        <p className={styles.docHint}>Upload an invoice, contract or purchase order that matches the payment</p>
        {error && (
          <span className={styles.docError} role="alert">
            <IconInfoCircle size={12} aria-hidden="true" /> {error}
          </span>
        )}
      </div>

      {documents.map((doc) => {
        const open = doc.id === expandedId;
        const done = isDocumentComplete(doc);
        return (
          <div key={doc.id} className={styles.docItem}>
            <div className={styles.fileRow}>
              <UnstyledButton
                className={styles.fileMain}
                onClick={() => onExpand(open ? null : doc.id)}
                aria-expanded={open}
              >
                <FileIcon name={doc.file.name} />
                <span className={styles.fileText}>
                  <span className={styles.fileName}>{doc.file.name}</span>
                  <span className={styles.fileMeta}>
                    <Icon name="check-circle" />
                    {open || !done
                      ? `${fileSize(doc.file.size)} · Uploaded`
                      : `${doc.type}, ${doc.number}`}
                  </span>
                </span>
              </UnstyledButton>
              {open ? (
                <UnstyledButton className={styles.fileAction} onClick={() => remove(doc.id)} aria-label={`Remove ${doc.file.name}`}>
                  <Icon name="trash" />
                </UnstyledButton>
              ) : (
                <UnstyledButton className={styles.fileAction} onClick={() => onExpand(doc.id)} aria-label={`Edit ${doc.file.name}`}>
                  <Icon name="chevron-down-lg" />
                </UnstyledButton>
              )}
            </div>

            {open && (
              <>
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
                  onChange={(e) => update(doc.id, { number: e.currentTarget.value })}
                />
              </>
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
