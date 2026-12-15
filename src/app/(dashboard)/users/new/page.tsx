"use client";

import { Suspense } from "react";

import NewUserForm from "@/components/users/forms/NewUserForm";

export default function RolesSuspense() {
  return (
    <Suspense>
      <NewUserForm />
    </Suspense>
  );
}
