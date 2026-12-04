export interface InvitationEmail {
  to: string;
  name: string;
  role: string;
  /** Fully-built accept-invite URL (frontend link with the raw token). */
  inviteUrl: string;
  /** Institute name, when applicable (absent for superadmin invites). */
  institute?: string;
}

export interface PasswordResetEmail {
  to: string;
  name: string;
  /** Fully-built reset-password URL (frontend link with the raw token). */
  resetUrl: string;
  /** Minutes until the link stops working, so the message can say so. */
  expiresInMinutes: number;
}

export interface OtpEmail {
  to: string;
  name: string;
  /** The plaintext 6-digit code. Only ever held in memory, never persisted. */
  code: string;
  /** Minutes until it stops working, so the message can say so. */
  expiresInMinutes: number;
}

export interface WelcomeEmail {
  to: string;
  name: string;
  role: string;
  /** Institute name, when applicable (absent for superadmin accounts). */
  institute?: string;
  /**
   * The institute's slug, which the student sign-in form asks for under the
   * label "Institute ID".
   *
   * Student-only, like rollNumber: staff sign in with their email address and
   * are never asked for it, so including it there would be noise on a screen
   * that has no field to put it in.
   */
  instituteSlug?: string;
  /** Present only for a student account. */
  rollNumber?: string;
  /** Fully-built sign-in URL (role-appropriate: student vs staff). */
  loginUrl: string;
}

/** A visitor's submission of the public site's contact form. */
export interface ContactMessageEmail {
  name: string;
  /** The visitor's own address — set as Reply-To so answering is one click. */
  email: string;
  organization?: string;
  message: string;
}

/**
 * Mail port (abstract class used as the DI token). Concrete adapters:
 *   - ConsoleMailService — dev: logs the message + invite link / OTP.
 *   - SesMailService     — prod: AWS SES (added once credentials exist).
 * Following the platform's "port + adapter" pattern (contract §2.6).
 */
export abstract class MailService {
  abstract sendInvitation(email: InvitationEmail): Promise<void>;
  abstract sendLoginOtp(email: OtpEmail): Promise<void>;
  abstract sendPasswordReset(email: PasswordResetEmail): Promise<void>;
  /** Sent once, right after the invitee sets their password and activates. */
  abstract sendWelcome(email: WelcomeEmail): Promise<void>;
  /** Delivers a public contact-form submission to the business inbox. */
  abstract sendContactMessage(email: ContactMessageEmail): Promise<void>;
}
