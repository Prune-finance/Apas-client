"use client";

import { UIEvent, useEffect, useRef, useState } from "react";
import { Loader, Modal, UnstyledButton } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { apiErrorMessage } from "@/lib/api/errors";
import { SavedBeneficiary } from "@/lib/data/beneficiaries/types";
import { fetchSavedBeneficiaries } from "@/lib/api/beneficiaries";
import { savedAccountLine, savedInitials, savedName } from "@/lib/data/beneficiaries/savedBeneficiary";
import { Icon } from "./Icon";
import styles from "@/components/send-money/styles/styles.module.scss";

// Figma: Saved Beneficiaries (16071:212102), list (16071:212110)

const PAGE_SIZE = 20;

export default function SavedBeneficiariesModal({
  opened,
  onClose,
  onPick,
  currency,
  picking,
}: {
  opened: boolean;
  onClose: () => void;
  /** the row clicked: the page loads its details and fills the form */
  onPick: (beneficiary: SavedBeneficiary) => void;
  /** the "to" currency: only its beneficiaries are listed */
  currency: string;
  /** the id being loaded after a pick */
  picking?: string | null;
}) {
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [items, setItems] = useState<SavedBeneficiary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

  // a fresh search every time it opens
  useEffect(() => {
    if (opened) setSearch("");
  }, [opened]);

  // page 1 when it opens, or the currency or search changes
  useEffect(() => {
    if (!opened || !currency) return;
    const id = ++request.current;
    setLoading(true);
    setError(null);
    fetchSavedBeneficiaries({ currency, search: debouncedSearch, page: 1, limit: PAGE_SIZE })
      .then((res) => {
        if (id !== request.current) return;
        setItems(res.items);
        setTotal(res.total);
        setPage(1);
      })
      .catch((err) => {
        if (id !== request.current) return;
        setItems([]);
        setTotal(0);
        setError(apiErrorMessage(err, "Couldn't load your beneficiaries"));
      })
      .finally(() => id === request.current && setLoading(false));
  }, [opened, currency, debouncedSearch]);

  const hasMore = items.length < total;

  const loadMore = () => {
    if (loading || loadingMore || !hasMore) return;
    const id = request.current;
    const next = page + 1;
    setLoadingMore(true);
    fetchSavedBeneficiaries({ currency, search: debouncedSearch, page: next, limit: PAGE_SIZE })
      .then((res) => {
        if (id !== request.current) return;
        setItems((list) => [...list, ...res.items.filter((b) => !list.some((x) => x.id === b.id))]);
        setTotal(res.total);
        setPage(next);
      })
      .catch(() => {
        // the next scroll tries again
      })
      .finally(() => setLoadingMore(false));
  };

  // the next page when the list is scrolled near its end
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 120) loadMore();
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      size={568}
      radius={16}
      padding={0}
      withCloseButton={false}
      aria-labelledby="saved-beneficiaries-title"
      classNames={{ content: styles.bankModal, body: styles.savedBody }}
    >
      <div className={styles.bankHeader}>
        <div className={styles.bankHeading}>
          <h2 id="saved-beneficiaries-title" className={styles.bankTitle}>Beneficiaries</h2>
          <p className={styles.bankSub}>See your saved beneficiaries here</p>
        </div>
        <UnstyledButton className={styles.bankClose} onClick={onClose} aria-label="Close">
          <Icon name="cancel" />
        </UnstyledButton>
      </div>

      <label className={styles.savedSearch}>
        <Icon name="search" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          placeholder="Find beneficiary"
          aria-label="Find beneficiary"
          data-autofocus
        />
      </label>

      {loading && !items.length ? (
        <div className={styles.authState}>
          <Loader size="sm" color="#97ad05" />
        </div>
      ) : error ? (
        <p className={styles.authMessage} data-tone="danger" role="alert">{error}</p>
      ) : !items.length ? (
        <p className={styles.authMessage}>
          {debouncedSearch.trim()
            ? `No ${currency} beneficiary matches “${debouncedSearch.trim()}”.`
            : `You have no saved ${currency} beneficiaries yet.`}
        </p>
      ) : (
        <div
          className={styles.savedList}
          onScroll={onScroll}
          aria-busy={loading || undefined}
          data-loading={loading || undefined}
        >
          {items.map((b) => (
            <UnstyledButton
              key={b.id}
              className={styles.savedRow}
              onClick={() => onPick(b)}
              disabled={!!picking}
              data-picking={picking === b.id || undefined}
            >
              <span className={styles.savedAvatar} aria-hidden="true">{savedInitials(b)}</span>
              <span className={styles.savedText}>
                <span className={styles.savedName}>{savedName(b)}</span>
                <span className={styles.savedMeta}>{savedAccountLine(b)}</span>
              </span>
              {picking === b.id ? (
                <Loader size={20} color="#97ad05" />
              ) : (
                <CountryFlag
                  code={currencyFlagCode(b.Currency?.symbol ?? currency, b.countryCode)}
                  size={24}
                  round
                />
              )}
            </UnstyledButton>
          ))}
          {loadingMore && (
            <div className={styles.authState}>
              <Loader size="xs" color="#97ad05" />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
