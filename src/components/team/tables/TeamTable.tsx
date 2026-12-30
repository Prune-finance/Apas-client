"use client";

import { useState } from "react";
import Image from "next/image";
import { Menu, TableTd, TableTr } from "@mantine/core";
import { IconMailForward, IconMailOff, IconUserCheck } from "@tabler/icons-react";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import {
  ROLE_DEFS,
  STATUS_LABEL,
  canDo,
  lastActive,
  memberName,
  memberRoleKey,
  memberStatus,
  roleTitle,
  type RoleKey,
} from "@/lib/data/team/roles";
import type { TeamMember } from "@/lib/data/team/types";
import chevronDown from "@/assets/icons/beneficiaries/chevron-down.svg";
import moreIcon from "@/assets/icons/beneficiaries/more.svg";
import slashIcon from "@/assets/icons/beneficiaries/slash-circle-01.svg";
import list from "@/components/beneficiaries/styles/list.module.scss";
import styles from "@/components/team/styles/team.module.scss";

const TABLE_HEAD = ["Member", "Role", "Status", "Last active", "Action"];
// Member gets the most room: an email can be long
const COLUMN_WIDTHS = ["36%", "15%", "15%", "18%", "16%"];

// shown with a capital first letter ("Marcia.cole12@mailinator.com"); the data is left as sent
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// two letters for the avatar: from the name, else the email's first part
// ("marcia.cole13@…" → "MC"), as on the Transactions table
const initials = (name: string | null, email: string) =>
  (name?.trim() || email.split("@")[0])
    .split(/[\s._+-]+/)
    .filter((w) => /[a-z0-9]/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

/** Their photo (avatarUrl), else their initials; a photo that won't load falls back too. */
function MemberAvatar({ member }: { member: TeamMember }) {
  const [failed, setFailed] = useState(false);
  const src = member.avatarUrl && !failed ? member.avatarUrl : null;
  return (
    <span className={styles.avatar} aria-hidden="true">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- a signed S3 link, not a static asset
        <img src={src} alt="" onError={() => setFailed(true)} />
      ) : (
        initials(memberName(member), member.email)
      )}
    </span>
  );
}

type Props = {
  rows: TeamMember[];
  loading: boolean;
  filtered: boolean;
  /** roles from GET /team/roles, so they can be picked */
  available: Partial<Record<RoleKey, unknown>>;
  busyId: string | null;
  onChangeRole: (member: TeamMember, role: RoleKey) => void;
  onResend: (member: TeamMember) => void;
  onCancelInvite: (member: TeamMember) => void;
  onDeactivate: (member: TeamMember) => void;
  onReactivate: (member: TeamMember) => void;
};

/**
 * Team members (Figma 16422:248374). What each row offers comes from the
 * member's `actions` (GET /team/members): the backend decides who may do what.
 */
export default function TeamTable({
  rows,
  loading,
  filtered,
  available,
  busyId,
  onChangeRole,
  onResend,
  onCancelInvite,
  onDeactivate,
  onReactivate,
}: Props) {
  // the row whose menu is open stays grey, as on Beneficiaries
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const tableRows = rows.map((u) => {
    const status = memberStatus(u);
    const isMe = u.isYou;
    const name = memberName(u) || u.email;
    const role = roleTitle(u);
    const roleKey = memberRoleKey(u);
    const when = lastActive(u);
    const dim = status === "deactivated" ? styles.dim : undefined;
    const busy = busyId === u.id;
    const canChangeRole = canDo(u, "CHANGE_ROLE");
    const canResend = canDo(u, "RESEND_INVITE");
    const canCancel = canDo(u, "CANCEL_INVITE");
    const canDeactivate = canDo(u, "DEACTIVATE");
    const canReactivate = canDo(u, "REACTIVATE");
    const hasMenu = canResend || canCancel || canDeactivate || canReactivate;

    return (
      <TableTr key={u.id} data-active={menuFor === u.id || undefined}>
        <TableTd className={dim}>
          <span className={styles.member}>
            <MemberAvatar key={u.avatarUrl ?? ""} member={u} />
            <span className={styles.memberText}>
              <span className={styles.memberName}>
                <strong>{capitalize(name)}</strong>
                {isMe && <span className={styles.you}>You</span>}
              </span>
              {name !== u.email && <span>{capitalize(u.email)}</span>}
            </span>
          </span>
        </TableTd>

        <TableTd className={dim}>
          {canChangeRole ? (
            <Menu
              position="bottom-start"
              offset={4}
              withinPortal
              classNames={{ dropdown: list.menu, item: list.menuItem }}
            >
              <Menu.Target>
                <button
                  type="button"
                  className={`${styles.roleBtn} ${list.focusRing}`}
                  disabled={busy}
                  aria-label={`Change ${name}'s role, now ${role}`}
                >
                  {role}
                  <Image src={chevronDown} alt="" width={20} height={20} />
                </button>
              </Menu.Target>
              <Menu.Dropdown>
                {ROLE_DEFS.map((r) => (
                  <Menu.Item
                    key={r.key}
                    disabled={r.key === roleKey || !available[r.key]}
                    onClick={() => onChangeRole(u, r.key)}
                  >
                    {r.title}
                  </Menu.Item>
                ))}
              </Menu.Dropdown>
            </Menu>
          ) : (
            role
          )}
        </TableTd>

        <TableTd>
          <span className={styles.status} data-status={status}>
            {STATUS_LABEL[status]}
          </span>
        </TableTd>

        <TableTd className={dim}>
          <span className={styles.when}>
            <span>{when.main}</span>
            {when.sub && <span data-danger={when.subDanger || undefined}>{when.sub}</span>}
          </span>
        </TableTd>

        <TableTd>
          {hasMenu && (
            <span className={styles.rowActions}>
              {canResend && (
                <button type="button" className={`${styles.linkBtn} ${list.focusRing}`} disabled={busy} onClick={() => onResend(u)}>
                  Resend
                </button>
              )}
              {canReactivate && (
                <button
                  type="button"
                  className={`${styles.linkBtn} ${list.focusRing}`}
                  disabled={busy}
                  onClick={() => onReactivate(u)}
                >
                  Reactivate
                </button>
              )}
              <Menu
                position="bottom-end"
                offset={4}
                withinPortal
                onOpen={() => setMenuFor(u.id)}
                onClose={() => setMenuFor((id) => (id === u.id ? null : id))}
                classNames={{ dropdown: list.menu, item: list.menuItem }}
              >
                <Menu.Target>
                  <button type="button" className={`${styles.dots} ${list.focusRing}`} aria-label={`Actions for ${name}`}>
                    <Image src={moreIcon} alt="" width={16} height={16} />
                  </button>
                </Menu.Target>
                <Menu.Dropdown>
                  {canResend && (
                    <Menu.Item
                      leftSection={<IconMailForward size={20} stroke={1.5} color="#1D2939" />}
                      onClick={() => onResend(u)}
                    >
                      Resend invite
                    </Menu.Item>
                  )}
                  {canCancel && (
                    <Menu.Item
                      className={list.menuItemDanger}
                      leftSection={<IconMailOff size={20} stroke={1.5} color="#D92D20" />}
                      onClick={() => onCancelInvite(u)}
                    >
                      Cancel invite
                    </Menu.Item>
                  )}
                  {canDeactivate && (
                    <Menu.Item
                      className={list.menuItemDanger}
                      leftSection={<Image src={slashIcon} alt="" width={20} height={20} />}
                      onClick={() => onDeactivate(u)}
                    >
                      Deactivate
                    </Menu.Item>
                  )}
                  {canReactivate && (
                    <Menu.Item
                      leftSection={<IconUserCheck size={20} stroke={1.5} color="#1D2939" />}
                      onClick={() => onReactivate(u)}
                    >
                      Reactivate
                    </Menu.Item>
                  )}
                </Menu.Dropdown>
              </Menu>
            </span>
          )}
        </TableTd>
      </TableTr>
    );
  });

  return (
    <>
      <TableComponent
        head={TABLE_HEAD}
        columnWidths={COLUMN_WIDTHS}
        rows={tableRows}
        loading={loading}
        className={`${list.table} ${styles.teamTable}`}
        verticalSpacing={0}
      />
      <EmptyTable
        rows={tableRows}
        loading={loading}
        title={filtered ? "No one matches" : "No teammates yet"}
        text={filtered ? "Try another search or status." : "Invite teammates and they'll show here."}
      />
    </>
  );
}
