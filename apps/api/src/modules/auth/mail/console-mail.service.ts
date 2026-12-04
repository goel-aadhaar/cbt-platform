import { Injectable, Logger } from '@nestjs/common';
import { STUDENT_LOGIN_FIELD } from '@drsk/shared';

import {
  ContactMessageEmail,
  InvitationEmail,
  MailService,
  OtpEmail,
  PasswordResetEmail,
  WelcomeEmail,
} from './mail.service';

/**
 * Dev mail adapter — logs the message instead of sending.
 * Lets us build and test the invitation and OTP flows with no AWS dependency.
 */
@Injectable()
export class ConsoleMailService extends MailService {
  private readonly logger = new Logger(ConsoleMailService.name);

  sendInvitation(email: InvitationEmail): Promise<void> {
    this.logger.log(
      `📧 Invitation → ${email.name} <${email.to}> as ${email.role}` +
        (email.institute ? ` @ ${email.institute}` : '') +
        ` | accept: ${email.inviteUrl}`,
    );
    return Promise.resolve();
  }

  sendPasswordReset(email: PasswordResetEmail): Promise<void> {
    this.logger.log(
      `🔑 Password reset → ${email.name} <${email.to}> | reset: ${email.resetUrl}`,
    );
    return Promise.resolve();
  }

  /**
   * The code is printed because there is no mail provider in development —
   * that is the whole point of this adapter. In production the SES adapter
   * sends it and logs nothing, so a real code never reaches a log file.
   */
  sendLoginOtp(email: OtpEmail): Promise<void> {
    this.logger.log(
      `🔐 Login code → ${email.name} <${email.to}> | code: ${email.code} ` +
        `(expires in ${email.expiresInMinutes} min)`,
    );
    return Promise.resolve();
  }

  sendWelcome(email: WelcomeEmail): Promise<void> {
    this.logger.log(
      `🎉 Welcome → ${email.name} <${email.to}> as ${email.role}` +
        (email.institute ? ` @ ${email.institute}` : '') +
        (email.rollNumber
          ? ` | ${STUDENT_LOGIN_FIELD.rollNumber.label}: ${email.rollNumber}`
          : '') +
        ` | sign in: ${email.loginUrl}`,
    );
    return Promise.resolve();
  }

  sendContactMessage(email: ContactMessageEmail): Promise<void> {
    this.logger.log(
      `📨 Contact form → ${email.name} <${email.email}>` +
        (email.organization ? ` (${email.organization})` : '') +
        ` | ${email.message}`,
    );
    return Promise.resolve();
  }
}
