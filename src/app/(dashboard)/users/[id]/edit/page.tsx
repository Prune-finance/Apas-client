"use client";

import { Suspense } from "react";

import EditUserForm from "@/components/users/forms/EditUserForm";

export default function RolesSuspense() {
  return (
    <Suspense>
      <EditUserForm />
    </Suspense>
  );
}
