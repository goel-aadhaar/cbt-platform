import type { ConfigService } from '@nestjs/config';

import type { PrismaService } from '../../../database/prisma.service';
import { Role, UserStatus } from '../auth.types';
import type { MailService } from '../mail/mail.service';
import type { PasswordService } from '../password.service';
import { InvitationService } from './invitation.service';

const HOUR = 3_600_000;

function build(over: Record<string, unknown> = {}) {
  const user = {
    id: 'u1',
    name: 'Asha',
    email: 'asha@example.com',
    roles: [Role.STUDENT],
    status: UserStatus.ACTIVE,
    invitationTokenHash: null,
    invitationExpiresAt: null,
    institute: { name: 'Test', slug: 'test' },
    student: { rollNumber: '2600000001' },
    ...over,
  };
  const updateMany = jest.fn().mockResolvedValue({ count: 1 });
  const sessions = jest.fn().mockResolvedValue({ count: 1 });
  const prisma = {
    institute: { findUnique: jest.fn().mockResolvedValue({ id: 'i1' }) },
    student: { findUnique: jest.fn().mockResolvedValue({ user }) },
    user: {
      findUnique: jest.fn().mockResolvedValue(user),
      findFirst: jest.fn().mockResolvedValue(user),
      updateMany,
    },
    session: { updateMany: sessions },
    $transaction: (fn: (t: unknown) => Promise<unknown>) => fn(prisma),
  };
  (prisma as unknown as { raw: unknown }).raw = prisma;
  const mail = {
    sendPasswordReset: jest.fn().mockResolvedValue(undefined),
    sendInvitation: jest.fn().mockResolvedValue(undefined),
  };
  const service = new InvitationService(
    prisma as unknown as PrismaService,
    { hash: () => Promise.resolve('hashed') } as unknown as PasswordService,
    mail as unknown as MailService,
    {
      getOrThrow: () => ({
        inviteTtlHours: 72,
        frontendUrl: 'https://example.test',
      }),
    } as unknown as ConfigService,
  );
  return { service, mail, updateMany, sessions };
}

const student = { instituteSlug: ' Test ', rollNumber: '2600000001' };

describe('password reset', () => {
  it('emails a reset link to an active account', async () => {
    const { service, mail } = build();
    await service.requestPasswordReset(student);
    expect(mail.sendPasswordReset).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'asha@example.com',
        resetUrl: expect.stringContaining('/reset-password?token='),
      }),
    );
  });

  it('sends a fresh invitation to an account that never accepted', async () => {
    const { service, mail } = build({ status: UserStatus.PENDING });
    await service.requestPasswordReset(student);
    expect(mail.sendInvitation).toHaveBeenCalled();
    expect(mail.sendPasswordReset).not.toHaveBeenCalled();
  });

  it.each([
    ['a disabled account', { status: UserStatus.DISABLED }],
    ['a platform owner', { roles: [Role.SUPERADMIN] }],
    [
      'a link sent moments ago',
      { invitationExpiresAt: new Date(Date.now() + HOUR) },
    ],
  ])('stays silent for %s', async (_label, over) => {
    const { service, mail, updateMany } = build(over);
    await service.requestPasswordReset({ email: 'asha@example.com' });
    expect(updateMany).not.toHaveBeenCalled();
    expect(mail.sendPasswordReset).not.toHaveBeenCalled();
  });

  it('restores the old link when the email cannot be sent', async () => {
    const { service, mail, updateMany } = build();
    mail.sendPasswordReset.mockRejectedValue(new Error('provider down'));
    await service.requestPasswordReset(student);
    await new Promise(setImmediate);
    expect(updateMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: { invitationTokenHash: null, invitationExpiresAt: null },
      }),
    );
  });

  it('sets the password, clears the lockout and ends every session', async () => {
    const { service, updateMany, sessions } = build({
      invitationExpiresAt: new Date(Date.now() + HOUR),
    });
    await service.resetPassword('token', 'new-password');
    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          passwordHash: 'hashed',
          invitationTokenHash: null,
          lockedUntil: null,
        }),
      }),
    );
    expect(sessions).toHaveBeenCalled();
  });

  it.each([
    ['expired', { invitationExpiresAt: new Date(Date.now() - 1) }],
    [
      'for an unaccepted invitation',
      {
        status: UserStatus.PENDING,
        invitationExpiresAt: new Date(Date.now() + HOUR),
      },
    ],
  ])('refuses a link that is %s', async (_label, over) => {
    const { service, updateMany } = build(over);
    await expect(
      service.resetPassword('token', 'new-password'),
    ).rejects.toThrow('no longer valid');
    expect(updateMany).not.toHaveBeenCalled();
  });
});
