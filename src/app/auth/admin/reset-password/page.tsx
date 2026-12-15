"use client";

import { Suspense } from "react";

import AdminResetPasswordForm from "@/components/auth/forms/AdminResetPasswordForm";

export default function AdminResetPasswordSuspense() {
  return (
    <Suspense>
      <AdminResetPasswordForm />
    </Suspense>
  );
}
