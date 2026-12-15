"use client";

import { Suspense } from "react";

import NewEligibilityForm from "@/components/admin/eligibility-center/forms/NewEligibilityForm";

export default function EligibilityCenterNewSus() {
  return (
    <Suspense>
      <NewEligibilityForm />
    </Suspense>
  );
}
