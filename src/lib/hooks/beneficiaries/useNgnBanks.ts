import { useEffect, useState } from "react";
import { fetchNgnBanks } from "@/lib/api/beneficiaries";
import { NgnBank } from "@/lib/data/beneficiaries/types";

/** The NGN banks for the bank picker, fetched once when NGN is the "to" currency. */
export function useNgnBanks(enabled: boolean) {
  const [banks, setBanks] = useState<NgnBank[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || banks.length) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchNgnBanks()
      .then(({ data }) => {
        if (cancelled) return;
        const raw = data?.data as unknown;
        const list = (
          Array.isArray(raw)
            ? raw
            : ((raw as { banks?: unknown[]; data?: unknown[] })?.banks ??
              (raw as { data?: unknown[] })?.data ??
              [])
        ) as Record<string, unknown>[];
        const read = (b: Record<string, unknown>, ...keys: string[]) => {
          for (const k of keys)
            if (typeof b[k] === "string" && b[k]) return b[k] as string;
          return "";
        };
        setBanks(
          list
            .map((b) => ({
              code: read(b, "bankCode", "code"),
              name: read(b, "bankName", "name"),
            }))
            .filter((b) => b.code && b.name)
            .sort((a, b) => a.name.localeCompare(b.name)),
        );
      })
      .catch(() => !cancelled && setError("Couldn't load the banks"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [enabled, banks.length]);

  return { banks, loading, error };
}
