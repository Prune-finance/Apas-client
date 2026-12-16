"use client";

import { useState } from "react";
import dayjs from "dayjs";
import { Box, Flex, Skeleton, Text } from "@mantine/core";

import { ChangeStatus, formatRate, usePairChanges } from "@/lib/hooks/rates";
import EmptyTable from "@/ui/components/EmptyTable";
import PaginationComponent from "@/ui/components/Pagination";
import classes from "@/ui/section/rate/styles.module.scss";

// Rate History badge per the integration guide
const changeBadge: Record<ChangeStatus, { label: string; bg: string; fg: string }> = {
  LIVE: { label: "Enabled", bg: "#E8FAF0", fg: "#12B76A" },
  SCHEDULED: { label: "Scheduled", bg: "#FAFFE6", fg: "#8AA600" },
  PENDING_APPROVAL: { label: "Pending", bg: "#FFFAE6", fg: "#B86E00" },
  SUPERSEDED: { label: "Disabled", bg: "#EAECF0", fg: "#667085" },
  REJECTED: { label: "Rejected", bg: "#FFF3F0", fg: "#DB340B" },
};

export const DotBadge = ({ label, bg, fg }: { label: string; bg: string; fg: string }) => (
  <span className={classes.dotBadge} style={{ background: bg, color: fg }}>
    <span className={classes.dot} />
    {label}
  </span>
);

export const fmtDateTime = (iso?: string | null) => (iso ? dayjs(iso).format("DD MMM YYYY, HH:mm") : "-");

/** A pair's rate changes, paged; a pending one opens its review. */
export default function ChangesCard({ pairId, version, title, onReview, withStatus }: {
  pairId: string;
  version: number;
  title: string;
  onReview: (id: string) => void;
  withStatus?: boolean;
}) {
  const [active, setActive] = useState(1);
  const [limit, setLimit] = useState<string | null>("10");
  const { changes, meta, loading } = usePairChanges(pairId, active, Number(limit ?? 10), version);

  const period = (c: (typeof changes)[number]) => {
    const from = c.effectiveFrom ?? c.activatedAt;
    const start = from ? dayjs(from).format("DD MMM HH:mm") : "On approval";
    const end =
      c.status === "LIVE" ? "Present"
        : c.status === "SUPERSEDED" ? (c.effectiveTo ? dayjs(c.effectiveTo).format("DD MMM HH:mm") : "-")
        : c.status === "REJECTED" ? "Never Live"
        : "Pending";
    return `${start} → ${end}`;
  };

  return (
    <Box className={classes.recentCard}>
      <Text className={classes.recentTitle}>{title}</Text>
      {loading && !changes.length ? (
        <Flex direction="column" gap={16} px={16}>{[0, 1, 2].map((i) => <Skeleton key={i} h={40} radius={8} />)}</Flex>
      ) : (
        <Box style={{ overflowX: "auto" }}>
          {/* Figma: 42px header, 12px/8px cells, fixed 118px rate columns */}
          <table className={classes.changesTable}>
            <thead>
              <tr>
                <th>Date</th>
                <th className={classes.colRate}>Previous</th>
                <th className={classes.colRate}>New rate</th>
                <th className={classes.colRate}>Adjustment</th>
                <th className={classes.colRate}>Final rate</th>
                {withStatus && <th>Status</th>}
                <th>Effective Period</th>
                <th>Admin</th>
              </tr>
            </thead>
            <tbody>
              {changes.map((c) => {
                const reviewable = c.status === "PENDING_APPROVAL";
                const b = changeBadge[c.status];
                return (
                  <tr key={c.id} data-clickable={reviewable || undefined} onClick={() => reviewable && onReview(c.id)}>
                    <td>{fmtDateTime(c.submittedBy?.at)}</td>
                    <td className={classes.muted}>{formatRate(c.previous?.finalRate)}</td>
                    <td className={classes.strong}>{formatRate(c.baseRate)}</td>
                    <td>{c.adjustment.label ?? "-"}</td>
                    <td className={classes.strong}>{formatRate(c.finalRate)}</td>
                    {withStatus && <td>{b && <DotBadge {...b} />}</td>}
                    <td>{period(c)}</td>
                    <td>{c.submittedBy?.name ?? "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <EmptyTable rows={changes} loading={loading} title="No rate changes yet" text="Rate changes for this pair will appear here." />
        </Box>
      )}
      <Box px={16}>
        <PaginationComponent active={active} setActive={setActive} limit={limit} setLimit={setLimit}
          total={Math.max(1, meta?.totalPages ?? 1)} />
      </Box>
    </Box>
  );
}
