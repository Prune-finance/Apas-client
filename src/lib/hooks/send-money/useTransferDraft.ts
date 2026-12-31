import { Dispatch, SetStateAction, useRef, useState } from "react";
import type { PaymentDocument } from "@/components/send-money/DocumentDetails";
import { createTransfer, DocumentProblem, isFileMissing } from "@/lib/api/transfer-draft";
import { updateTransferDraft } from "@/lib/api/send-money";
import { apiErrorMessage } from "@/lib/api/errors";
import { transferChanges } from "@/lib/data/send-money/transferChanges";
import type { Transfer, TransferRequest } from "@/lib/data/send-money/types";

/**
 * The saved draft (POST /send-money/transfers). The same details aren't sent
 * twice: the draft from last time is reused until something changes. Once
 * there is a draft (saved here, or opened to edit), changes go to it with
 * PATCH /send-money/transfers/:id, only what changed.
 */
export function useTransferDraft(
  documents: PaymentDocument[],
  setDocuments: Dispatch<SetStateAction<PaymentDocument[]>>,
) {
  const [draft, setDraft] = useState<Transfer | null>(null);
  // what the draft was saved with
  const [signature, setSignature] = useState<string | null>(null);
  // a file can go with one transfer only: the ones already sent with one
  const usedIds = useRef(new Set<string>());

  const save = async (request: (documents: PaymentDocument[]) => TransferRequest) => {
    if (draft && signature === JSON.stringify(request(documents))) return draft;
    if (draft?.status?.toUpperCase() === "DRAFT") return update(draft, request(documents));
    try {
      const { transfer, body } = await createTransfer({
        documents,
        usedIds: usedIds.current,
        request,
        onUploaded: (id, documentId) =>
          setDocuments((docs) => docs.map((d) => (d.id === id ? { ...d, documentId } : d))),
      });
      body.documents.forEach((d) => usedIds.current.add(d.id));
      setDraft(transfer);
      setSignature(JSON.stringify(body));
      return transfer;
    } catch (err) {
      // the message stays on the document, with Save ready to upload it again.
      // Its old id is dropped, not deleted: that copy may be another transfer's.
      if (err instanceof DocumentProblem)
        setDocuments((docs) =>
          docs.map((d) =>
            err.documentIds.includes(d.id)
              ? { ...d, upload: "failed", documentId: null, savedAs: null, uploadError: err.message }
              : d,
          ),
        );
      throw err;
    }
  };

  // PATCH the draft with what changed (nothing changed: nothing is sent)
  const update = async (saved: Transfer, body: TransferRequest) => {
    const changes = transferChanges(body, saved);
    if (!Object.keys(changes).length) {
      setSignature(JSON.stringify(body));
      return saved;
    }
    try {
      const transfer = await updateTransferDraft(saved.id, changes);
      body.documents.forEach((d) => usedIds.current.add(d.id));
      setDraft(transfer);
      setSignature(JSON.stringify(body));
      return transfer;
    } catch (err) {
      // 400 "We couldn't find one of the files. Upload it again": the files
      // added since the draft was saved, else all of them
      if (changes.documents && isFileMissing(err)) {
        const before = new Set((saved.documents ?? []).map((d) => d.id));
        const added = documents.filter((d) => d.documentId && !before.has(d.documentId));
        const affected = (added.length ? added : documents).map((d) => d.id);
        const message = apiErrorMessage(err);
        setDocuments((docs) =>
          docs.map((d) =>
            affected.includes(d.id)
              ? { ...d, upload: "failed", documentId: null, savedAs: null, uploadError: message }
              : d,
          ),
        );
        throw new DocumentProblem(message, affected);
      }
      throw err;
    }
  };

  const clear = () => {
    setDraft(null);
    setSignature(null);
  };

  return { draft, setDraft, save, clear };
}
