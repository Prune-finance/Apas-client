"use client";

import { Box, Divider, Drawer, Text } from "@mantine/core";
import { closeButtonProps } from "@/app/admin/(dashboard)/businesses/[id]/(tabs)/utils";
import { AdminData } from "@/lib/hooks/admins";
import AdminAccessPanel from "../AdminAccessPanel";

/**
 * "Manage Privileges" from the User Management table: allow or deny single
 * privileges for one admin on top of their roles
 * (PATCH /admin/roles/admins/:adminId/privileges).
 */
export default function AdminPrivilegesDrawer({
  admin,
  opened,
  close,
}: {
  admin: AdminData | null;
  opened: boolean;
  close: () => void;
}) {
  return (
    <Drawer
      opened={opened}
      onClose={close}
      title={
        <Box pl={28}>
          <Text fz={20} fw={600}>
            Manage Privileges
          </Text>
          {admin && (
            <Text fz={12} c="#667085">
              {`${admin.firstName ?? ""} ${admin.lastName ?? ""}`.trim()} · {admin.email}
            </Text>
          )}
        </Box>
      }
      closeButtonProps={{ ...closeButtonProps, mr: 20 }}
      padding={0}
      position="right"
      size={680}
    >
      <Divider color="#F2F4F7" />
      {/* mount only while open so each opening loads fresh access */}
      {opened && admin && (
        <Box px={28} pb={28}>
          <AdminAccessPanel adminId={admin.id} canEdit />
        </Box>
      )}
    </Drawer>
  );
}
