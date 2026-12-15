"use client";

import { Suspense } from "react";

import EditRoleForm from "@/components/roles/forms/EditRoleForm";

export default function RolesSuspense() {
  return (
    <Suspense>
      <EditRoleForm />
    </Suspense>
  );
}
