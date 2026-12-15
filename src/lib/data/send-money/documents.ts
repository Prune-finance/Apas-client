// Upload limits for /send-money/documents.
/** The API's limits for /send-money/documents, checked before uploading too. */
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

export const UPLOAD_TYPE_ERROR = "Upload a PDF, PNG or JPG file";

export const UPLOAD_SIZE_ERROR = "The file must be 5MB or smaller";

/** The same message the API gives, for a file the drop area turned away. */
export const rejectionMessage = (codes: string[]) =>
  codes.includes("file-too-large") ? UPLOAD_SIZE_ERROR : UPLOAD_TYPE_ERROR;
