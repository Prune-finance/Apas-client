import { useEffect, useRef } from "react";

import { fetchSavedBeneficiary } from "@/lib/api/beneficiaries";
import { apiErrorMessage } from "@/lib/api/errors";
import type { SavedBeneficiary } from "@/lib/data/beneficiaries/types";
import { savedCurrency, savedName } from "@/lib/data/beneficiaries/savedBeneficiary";

/**
 * "Send" on the beneficiaries pages links to /send-money?to=<currency>&beneficiary=<id>.
 * Once the currencies have loaded, GET /beneficiaries/:id and fill the form with it
 * (once; a beneficiary in another currency than the one picked isn't filled).
 */
export function useLinkedBeneficiary({
  beneficiaryId,
  ready,
  receiveCurrency,
  waitForBanks,
  onFill,
  onError,
}: {
  /** the link's ?beneficiary= */
  beneficiaryId: string | null;
  /** false while the page is still picking its currencies */
  ready: boolean;
  receiveCurrency: string | null;
  /** true while a list it needs to fill the form (the NGN banks) is still loading */
  waitForBanks: boolean;
  onFill: (saved: SavedBeneficiary, currency: string) => void;
  onError: (message: string) => void;
}) {
  // the id already filled in, so it's done once per link
  const done = useRef<string | null>(null);

  useEffect(() => {
    const id = beneficiaryId;
    if (!id || done.current === id || !ready || waitForBanks) return;
    done.current = id;
    const currency = receiveCurrency;
    if (!currency) return;
    fetchSavedBeneficiary(id)
      .then((saved) => {
        const theirs = savedCurrency(saved);
        if (theirs && theirs !== currency)
          return onError(`${savedName(saved)} is paid in ${theirs}, which can't be sent to from here right now.`);
        onFill(saved, currency);
      })
      .catch((err) => onError(apiErrorMessage(err, "We couldn't load that beneficiary")));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the currencies are in
  }, [beneficiaryId, ready, receiveCurrency, waitForBanks]);
}
