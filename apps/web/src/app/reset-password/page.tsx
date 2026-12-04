import { Suspense } from "react";

import { AcceptInviteScreen } from "../accept-invite/accept-invite-screen";

/** The link in a password-reset email. Same form as accepting an invitation. */
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <AcceptInviteScreen reset />
    </Suspense>
  );
}
