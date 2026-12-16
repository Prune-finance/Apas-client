"use client";

import { Suspense } from "react";

import ResetPasswordForm from "@/components/auth/forms/ResetPasswordForm";

export default function UserResetPasswordSuspense() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
