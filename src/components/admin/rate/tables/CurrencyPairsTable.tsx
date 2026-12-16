"use client";

import Link from "next/link";
import { ActionIcon, Badge, Box, Group, Menu, Switch, TableTd, TableTr, Text } from "@mantine/core";
import dayjs from "dayjs";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { formatRate, PairStatus, RatePairRow } from "@/lib/hooks/rates";
import classes from "@/ui/section/rate/styles.module.scss";
import { Can } from "@/lib/hooks/privileges";

/** Currency pairs with their rates, status and actions. */
export default function CurrencyPairsTable({ pairs, loading, can, toggle, toggling, setRateTarget, setReviewId }: {
  pairs: RatePairRow[];
  loading: boolean;
  can: (action: string) => boolean;
  toggle: (row: RatePairRow) => void;
  toggling: string | null;
  setRateTarget: (row: RatePairRow | null) => void;
  setReviewId: (id: string | null) => void;
}) {
  return (
    <>
      <TableComponent loading={loading} head={["ON/OFF", "Currency Pair", "Base Rate", "Adjustment", "Final Rate", "Status", "Effective from", "Actions"]} columnWidths={["7%", "26%", "11%", "11%", "11%", "12%", "12%", "10%"]} className={classes.table} rows={pairs.map(row => {
        // `rate` is the latest change, which may still be pending or scheduled;
        // `liveFinalRate` is what transactions use right now
        const rate = row.rate;
        const adjustment = rate?.adjustment;
        const proposed = rate && rate.status !== "LIVE";
        const proposedNote = rate?.status === "SCHEDULED" ? "Scheduled" : "Proposed";
        return <TableTr key={row.id}>
          <TableTd>
            <Switch aria-label={`${row.enabled ? "Disable" : "Enable"} ${row.code}`} checked={row.enabled}
              disabled={toggling === row.id || !can("rates.manage-pairs")} onChange={() => toggle(row)} color="var(--prune-primary-600)" size="md" classNames={{ track: classes.switchTrack }} />
          </TableTd>
          <TableTd>
            <Link href={`/admin/rate/${row.id}`} style={{ color: "inherit", textDecoration: "none" }}>
            <Group gap={8} wrap="nowrap">
              <span className={classes.flags}>
                {<CountryFlag code={currencyFlagCode(row.baseCurrency.code, row.baseCurrency.countryCode)} size={24} round style={roundFlag} />}
                {<CountryFlag code={currencyFlagCode(row.targetCurrency.code, row.targetCurrency.countryCode)} size={24} round style={roundFlag} />}
              </span>
              <Box>
                <Text fz={14} lh={1}>{row.code}</Text>
                <Text fz={12} lh={1.5} c="var(--prune-text-gray-500)">
                  {row.liveFinalRate ? `${formatRate(row.liveFinalRate)} ${row.quote}` : row.quote}
                </Text>
              </Box>
            </Group>
            </Link>
          </TableTd>
          {/* Rates are strings from the API — shown as-is, never recalculated */}
          <TableTd>
            <Text fz={14} lh={1}>{rate ? formatRate(rate.baseRate) : "—"}</Text>
            {proposed && <Text fz={12} mt={4} c="var(--prune-text-gray-500)">{proposedNote}</Text>}
          </TableTd>
          <TableTd>
            {!adjustment?.label ? "None" : (
              <Badge className={classes.badge}
                bg={adjustment.type === "MARKDOWN" ? "#FFF3F0" : "#E8FAF0"}
                c={adjustment.type === "MARKDOWN" ? "#DB340B" : "#12B76A"}>
                {adjustment.label}
              </Badge>
            )}
          </TableTd>
          <TableTd>
            <Text fz={14} fw={700} lh={1}>{row.liveFinalRate ? formatRate(row.liveFinalRate) : "—"}</Text>
            {proposed && <Text fz={12} mt={4} c="var(--prune-text-gray-500)">{proposedNote}: {formatRate(rate.finalRate)}</Text>}
          </TableTd>
          <TableTd>
            <Badge className={classes.badge} bg={statusColors[row.status]?.[0]} c={statusColors[row.status]?.[1]}>
              {statusLabel(row.status)}
            </Badge>
          </TableTd>
          <TableTd>
            <Text fz={14} lh={1}>
              {rate ? (rate.effectiveFrom ? dayjs(rate.effectiveFrom).format("DD MMM YYYY") : "On approval") : "—"}
            </Text>
            {rate?.submittedBy?.name && <Text fz={12} mt={4} c="var(--prune-text-gray-500)">by {rate.submittedBy.name}</Text>}
          </TableTd>
          <TableTd>
            <Menu position="bottom-end" withinPortal>
              <Menu.Target>
                <ActionIcon variant="transparent" w="100%" h={40} aria-label={`Actions for ${row.code}`}><Asset name="more" /></ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                {/* Only one pending change per pair: offer Review instead of Set/Edit rate */}
                {row.pendingChangeId
                  ? (
                    <Can any={["rates.approve-change", "rates.set-rate"]}>
                      <Menu.Item onClick={() => setReviewId(row.pendingChangeId)}>Review pending change</Menu.Item>
                    </Can>
                  ) : (
                    <Can do="rates.set-rate">
                      <Menu.Item onClick={() => setRateTarget(row)}>{row.rate ? "Edit rate" : "Set rate"}</Menu.Item>
                    </Can>
                  )}
                <Menu.Item component={Link} href={`/admin/rate/${row.id}`}>View pair</Menu.Item>
                {/* A pair with no rate can't be enabled yet */}
                {(row.enabled || row.rate) && (
                  <Can do="rates.manage-pairs">
                    <Menu.Item onClick={() => toggle(row)}>{row.enabled ? "Disable" : "Enable"} pair</Menu.Item>
                  </Can>
                )}
              </Menu.Dropdown>
            </Menu>
          </TableTd>
        </TableTr>;
      })} />
      <EmptyTable rows={pairs} loading={loading} title="No currency pairs found" text="Try another search or clear your filters." />
    </>
  );
}

export const statusColors: Record<PairStatus, [string, string]> = {
  ENABLED: ["#E8FAF0", "#12B76A"], DISABLED: ["#EAECF0", "#667085"],
  PENDING: ["#FFFAE6", "#B86E00"], SCHEDULED: ["#FAFFE6", "#8AA600"],
};
// Figma flag group (15677:340996): 24px circles with a 2px white ring, the second overlapping by 4px
const roundFlag = { width: 24, height: 24, borderRadius: "50%", boxShadow: "0 0 0 2px #fff", background: "#fff" };

export const statusLabel = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

function Asset({ name }: { name: string }) {
  // SVGs retain their intrinsic Figma dimensions.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/rate/${name}.svg`} alt="" aria-hidden="true" />;
}
