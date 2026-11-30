"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Badge,
  Box,
  Flex,
  Group,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
} from "@mantine/core";
import { IconShieldCheck } from "@tabler/icons-react";

import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import { SearchInput } from "@/ui/components/Inputs";
import useNotification from "@/lib/hooks/notification";
import { parseError } from "@/lib/actions/auth";
import {
  AdminAccess,
  adminRolesApi,
  formatCategory,
  groupPermissionsByCategory,
  isRoleActive,
  isSuperAdminRole,
  useAdminAccessById,
  useAdminPermissions,
} from "@/lib/hooks/adminRoles";
import styles from "./styles.module.scss";

/**
 * Admin → Access (guide section 6): special access for one admin on top of
 * their roles. Each privilege is "Role default" (in neither list), "Allow"
 * (granted) or "Deny" (revoked). A revoke always wins. Saving sends both
 * lists, i.e. the full state of the screen.
 */
type Choice = "default" | "allow" | "deny";

const CHOICES = [
  { value: "default", label: "Role default" },
  { value: "allow", label: "Allow" },
  { value: "deny", label: "Deny" },
];

function choicesFrom(access: AdminAccess | null | undefined) {
  const map: Record<string, Choice> = {};
  access?.overrides?.granted.forEach((o) => (map[o.id] = "allow"));
  access?.overrides?.revoked.forEach((o) => (map[o.id] = "deny"));
  return map;
}

export default function AdminAccessPanel({
  adminId,
  canEdit,
}: {
  adminId: string;
  /** may change this admin's overrides (the API allows a Super Admin only) */
  canEdit: boolean;
}) {
  const { permissions, loading: loadingPermissions } = useAdminPermissions();
  const { access: fetched, loading: loadingAccess } = useAdminAccessById(adminId);
  const { handleSuccess, handleError } = useNotification();

  // the last known server state: from GET, then from each save's response
  const [access, setAccess] = useState<AdminAccess | null>(null);
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!fetched) return;
    setAccess(fetched);
    setChoices(choicesFrom(fetched));
  }, [fetched]);

  // privilege id -> titles of the active roles that switch it on
  const onViaRoles = useMemo(() => {
    const map = new Map<string, string[]>();
    (access?.roles ?? []).filter(isRoleActive).forEach((role) =>
      role.permissions?.forEach((p) =>
        p.privileges?.forEach((pr) =>
          map.set(pr.id, [...(map.get(pr.id) ?? []), role.title])
        )
      )
    );
    return map;
  }, [access]);

  // overrides whose permission is switched off: shown, but can't be changed
  const inactive = useMemo(() => {
    const set = new Set<string>();
    [...(access?.overrides?.granted ?? []), ...(access?.overrides?.revoked ?? [])]
      .filter((o) => !o.active)
      .forEach((o) => set.add(o.id));
    return set;
  }, [access]);

  const effective = useMemo(() => new Set(access?.privileges ?? []), [access]);

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (permissions ?? [])
      .filter((p) => p.privileges?.length)
      .filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.privileges.some(
            (pr) =>
              pr.title.toLowerCase().includes(q) ||
              pr.action.toLowerCase().includes(q)
          )
      );
    return groupPermissionsByCategory(list);
  }, [permissions, search]);

  const saved = useMemo(() => choicesFrom(access), [access]);
  const listOf = (map: Record<string, Choice>, c: Choice) =>
    Object.keys(map).filter((id) => map[id] === c);
  const granted = listOf(choices, "allow");
  const revoked = listOf(choices, "deny");
  const dirty =
    granted.sort().join() !== listOf(saved, "allow").sort().join() ||
    revoked.sort().join() !== listOf(saved, "deny").sort().join();

  const setChoice = (id: string, c: Choice) =>
    setChoices((prev) => {
      const next = { ...prev };
      if (c === "default") delete next[id];
      else next[id] = c;
      return next;
    });

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await adminRolesApi.setPrivilegeOverrides(adminId, {
        granted,
        revoked,
      });
      if (data?.data) {
        setAccess(data.data);
        setChoices(choicesFrom(data.data));
      }
      handleSuccess(
        "Access updated",
        granted.length || revoked.length
          ? `${granted.length} allowed, ${revoked.length} denied on top of their roles`
          : "Special access cleared; their roles decide again"
      );
    } catch (error) {
      handleError("Couldn't update access", parseError(error));
    } finally {
      setSaving(false);
    }
  };

  if (loadingAccess || loadingPermissions || (!access && !!fetched)) {
    return (
      <Stack mt={24}>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} height={70} />
        ))}
      </Stack>
    );
  }

  if (!access) {
    return (
      <Text fz={12} c="#667085" ta="center" py={40}>
        Couldn&apos;t load this admin&apos;s access.
      </Text>
    );
  }

  // privileges are adjusted on top of roles: with no role (and nothing set
  // yet) there is nothing to manage
  const hasOverrides =
    !!access.overrides?.granted.length || !!access.overrides?.revoked.length;
  if (!isSuperAdminRole(access.role) && !access.roles.length && !hasOverrides) {
    return (
      <Flex className={styles.access__super} gap={12} align="center" mt={24}>
        <IconShieldCheck size={22} color="#98A2B3" />
        <Box>
          <Text fz={14} fw={600} c="#344054">
            No role yet
          </Text>
          <Text fz={12} c="#667085">
            Give this admin a role with &quot;Assign Role&quot; first, then adjust
            single privileges here.
          </Text>
        </Box>
      </Flex>
    );
  }

  // a Super Admin has every privilege; roles and overrides don't apply
  if (isSuperAdminRole(access.role)) {
    return (
      <Flex className={styles.access__super} gap={12} align="center" mt={24}>
        <IconShieldCheck size={22} color="var(--prune-primary-700)" />
        <Box>
          <Text fz={14} fw={600} c="#344054">
            Has every privilege
          </Text>
          <Text fz={12} c="#667085">
            This admin is a Super Admin. Roles and special access don&apos;t apply.
          </Text>
        </Box>
      </Flex>
    );
  }

  return (
    <Box mt={24}>
      <Group gap={8} mb={20}>
        <Text fz={12} c="#667085">
          Roles:
        </Text>
        {access.roles.length ? (
          access.roles.map((r) => (
            <Badge
              key={r.id}
              variant="light"
              color={isRoleActive(r) ? "var(--prune-primary-700)" : "gray"}
              tt="none"
              fw={500}
              title={isRoleActive(r) ? undefined : "Deactivated: gives nothing"}
            >
              {r.title}
              {!isRoleActive(r) && " (off)"}
            </Badge>
          ))
        ) : (
          <Text fz={12} c="#98A2B3">
            None
          </Text>
        )}
      </Group>

      <Group justify="space-between" align="flex-end" mb={20} wrap="wrap">
        <Box maw={560}>
          <Text fz={16} fw={600}>
            Special access
          </Text>
          <Text fz={12} c="#98A2B3">
            Give or take away single privileges for this admin only, on top of
            their roles. Deny always wins.{" "}
            <Text span fz={12} fw={600} c="#475467">
              {granted.length} allowed · {revoked.length} denied
            </Text>
          </Text>
        </Box>
        <SearchInput
          search={search}
          setSearch={setSearch}
          placeholder="Search privileges..."
        />
      </Group>

      {!Object.keys(grouped).length ? (
        <Text fz={12} c="#667085" ta="center" py={40}>
          {search ? "No privilege matches your search." : "No privileges available."}
        </Text>
      ) : (
        <Stack gap={20}>
          {Object.entries(grouped).map(([category, perms]) => (
            <Box key={category} className={styles.category}>
              <div className={styles.category__header}>
                <Text fz={13} fw={600} c="#344054">
                  {formatCategory(category)}
                </Text>
              </div>

              {perms.map((p) => (
                <Box key={p.id} className={styles.access__permission}>
                  <Text fz={13} fw={600} c="#344054" mb={4}>
                    {p.title}
                  </Text>

                  {p.privileges.map((pr) => {
                    const roles = onViaRoles.get(pr.id);
                    const choice = choices[pr.id] ?? "default";
                    const isOn = effective.has(pr.action);
                    const disabled = !canEdit || inactive.has(pr.id);

                    return (
                      <div
                        key={pr.id}
                        className={styles.access__row}
                        data-changed={choice !== (saved[pr.id] ?? "default") || undefined}
                      >
                        <Box className={styles.access__info}>
                          <Text fz={12} fw={500} c="#344054">
                            {pr.title}
                          </Text>
                          <Text fz={11} c="#98A2B3">
                            {roles?.length ? `On via ${roles.join(", ")}` : "Off"}
                            {inactive.has(pr.id) && " · permission switched off"}
                          </Text>
                        </Box>

                        <Group gap={12} wrap="nowrap" className={styles.access__controls}>
                          <SegmentedControl
                            size="xs"
                            radius="xl"
                            data={CHOICES}
                            value={choice}
                            disabled={disabled}
                            onChange={(v) => setChoice(pr.id, v as Choice)}
                            aria-label={`${pr.title} access`}
                            classNames={{ root: styles.access__segment }}
                            data-choice={choice}
                          />
                          <Badge
                            variant="light"
                            color={isOn ? "#12B76A" : "gray"}
                            w={44}
                            tt="none"
                            fw={500}
                            title="What this admin can do now"
                          >
                            {isOn ? "On" : "Off"}
                          </Badge>
                        </Group>
                      </div>
                    );
                  })}
                </Box>
              ))}
            </Box>
          ))}
        </Stack>
      )}

      {canEdit && (
        <Flex mt={32} justify="flex-end" gap={15}>
          <SecondaryBtn
            text="Reset"
            action={() => setChoices(saved)}
            disabled={!dirty || saving}
          />
          <PrimaryBtn
            text="Save access"
            action={save}
            loading={saving}
            disabled={!dirty}
          />
        </Flex>
      )}
    </Box>
  );
}
