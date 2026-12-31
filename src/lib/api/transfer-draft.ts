import { isAxiosError } from "axios";
import type { PaymentDocument } from "@/components/send-money/DocumentDetails";
import type { Transfer, TransferRequest } from "@/lib/data/send-money/types";
import { apiErrorMessage } from "./errors";
import { saveTransferDraft, uploadSendMoneyDocument } from "./send-money";

/** A document that has to be saved again before the transfer can be. */
export class DocumentProblem extends Error {
  constructor(
    message: string,
    /** the documents it is about (their id on screen) */
    readonly documentIds: string[],
  ) {
    super(message);
  }
}

/** 400 "One of the files is already used on another transfer. Upload it again for this one" */
export const isFileAlreadyUsed = (err: unknown) =>
  isAxiosError(err) &&
  err.response?.status === 400 &&
  /already used on another transfer/i.test(apiErrorMessage(err, ""));

/** 400 "We couldn't find one of the files. Upload it again" */
export const isFileMissing = (err: unknown) =>
  isAxiosError(err) &&
  err.response?.status === 400 &&
  /couldn.t find one of the files|upload it again/i.test(apiErrorMessage(err, ""));

/**
 * POST /send-money/transfers. An uploaded file belongs to one transfer only, so
 * files already sent with an earlier one (e.g. the draft was saved, then the
 * amount changed) are uploaded again first. If the API still says a file is
 * used, every file not just uploaded is, and the transfer is sent once more.
 * The earlier copies are left alone: they belong to the earlier transfer.
 */
export async function createTransfer({
  documents,
  usedIds,
  request,
  onUploaded,
}: {
  documents: PaymentDocument[];
  /** API ids of the documents sent with transfers saved before */
  usedIds: ReadonlySet<string>;
  request: (documents: PaymentDocument[]) => TransferRequest;
  /** a document was uploaded again and has a new API id */
  onUploaded: (id: string, documentId: string) => void;
}): Promise<{ transfer: Transfer; body: TransferRequest }> {
  const fresh = new Set<string>();

  const uploadAgain = (docs: PaymentDocument[], needed: (d: PaymentDocument) => boolean) =>
    Promise.all(
      docs.map(async (doc) => {
        if (!needed(doc)) return doc;
        // a file from an earlier draft has no copy here to upload again
        if (!doc.file) throw new DocumentProblem("Remove this file and upload it again", [doc.id]);
        const file = doc.file;
        try {
          const { id } = await uploadSendMoneyDocument(file, "SUPPORTING", {
            kind: doc.type!.trim(),
            number: doc.number.trim(),
          });
          fresh.add(doc.id);
          onUploaded(doc.id, id);
          return { ...doc, documentId: id };
        } catch (err) {
          throw new DocumentProblem(apiErrorMessage(err, "Couldn't save the document"), [doc.id]);
        }
      }),
    );

  const send = async (docs: PaymentDocument[]) => {
    const body = request(docs);
    return { transfer: await saveTransferDraft(body), body };
  };

  let docs = await uploadAgain(documents, (d) => usedIds.has(d.documentId!));
  try {
    return await send(docs);
  } catch (err) {
    if (!isFileAlreadyUsed(err)) throw err;
    const stale = docs.filter((d) => !fresh.has(d.id));
    // all of them are new copies already: trying again would fail the same way
    if (!stale.length) throw new DocumentProblem(apiErrorMessage(err), docs.map((d) => d.id));
    docs = await uploadAgain(docs, (d) => !fresh.has(d.id));
  }
  try {
    return await send(docs);
  } catch (err) {
    if (!isFileAlreadyUsed(err)) throw err;
    throw new DocumentProblem(apiErrorMessage(err), docs.map((d) => d.id));
  }
}
