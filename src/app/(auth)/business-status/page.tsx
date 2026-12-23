import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthFrame } from "@/features/auth/components/auth-frame";
import { BusinessStatusCard } from "@/features/auth/components/business-status-card";
import { BUSINESS_STATUS_PATH, landingPath } from "@/lib/auth/return-to";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Business status" };

/**
 * Where staff of a pending or suspended business wait instead of the desk. Anyone else (super
 * admins, staff whose business is active, a temporary password) is sent on to where they belong.
 *
 * It redirects **only** when `landingPath` names a different page. Sending this page to itself
 * would loop forever: the router follows the redirect, renders the page again, and redirects
 * again, so the browser fetches `/business-status?_rsc=…` without end and nothing ever paints.
 * An account with no business lands here too (`landingPath` sends every non-super-admin whose
 * business isn't active), and the card explains that instead.
 */
export default async function BusinessStatusPage() {
  const user = await requireUser();
  const elsewhere = landingPath(user);
  if (elsewhere !== BUSINESS_STATUS_PATH) redirect(elsewhere);
  return (
    <AuthFrame>
      <BusinessStatusCard business={user.business} />
    </AuthFrame>
  );
}
