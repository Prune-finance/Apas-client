"use client";

import { Suspense } from "react";

import NewRoleForm from "@/components/roles/forms/NewRoleForm";

export default function RolesSuspense() {
  return (
    <Suspense>
      <NewRoleForm />
    </Suspense>
  );
}
