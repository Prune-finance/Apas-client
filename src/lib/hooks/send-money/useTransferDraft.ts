import { Dispatch, SetStateAction, useRef, useState } from "react";
import type { PaymentDocument } from "@/components/send-money/DocumentDetails";
import { createTransfer, DocumentProblem } from "@/lib/api/transfer-draft";
import type { Transfer, TransferRequest } from "@/lib/data/send-money/types";

/**
 * The saved draft (POST /send-money/transfers). The same details aren't sent
 * twice: the draft from last time is reused until something changes.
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

  const clear = () => {
    setDraft(null);
    setSignature(null);
  };

  return { draft, setDraft, save, clear };
}
