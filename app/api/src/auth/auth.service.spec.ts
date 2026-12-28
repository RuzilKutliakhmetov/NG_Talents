import { describe, expect, it, vi } from 'vitest';
import { validateSync } from 'class-validator';
import { RegisterDto } from './dto/register.dto.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './services/password.service.js';

describe('AuthService', () => {
  const user = {
    id: 'user-id',
    email: 'person@example.com',
    phone: null,
    passwordHash: 'hash',
    firstName: 'First',
    lastName: 'Last',
    middleName: null,
    role: 'CANDIDATE',
    status: 'ACTIVE',
    emailVerifiedAt: null,
    phoneVerifiedAt: null,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it.each(['ADMIN', 'MODERATOR', 'unknown', null])(
    'rejects role %s',
    (role) => {
      const dto = Object.assign(new RegisterDto(), { role });
      expect(validateSync(dto).some((e) => e.property === 'role')).toBe(true);
    },
  );

  it.each([undefined, 'CANDIDATE', 'EMPLOYER'] as const)(
    'registers with role %s',
    async (role) => {
      const prisma = {
        user: {
          findFirst: vi.fn().mockResolvedValue(null),
          create: vi
            .fn()
            .mockResolvedValue({ ...user, role: role ?? user.role }),
        },
      };
      const passwords = { hash: vi.fn().mockResolvedValue('argon-hash') };
      const service = new AuthService(
        prisma as never,
        passwords as unknown as PasswordService,
        {} as never,
        {} as never,
        {} as never,
      );
      const result = await service.register({
        role,
        email: ' Person@Example.com ',
        password: 'password123',
        firstName: ' First ',
        lastName: ' Last ',
      });
      const data = prisma.user.create.mock.calls[0][0].data;
      expect(data.role).toBe(role ?? 'CANDIDATE');
      if (role === 'EMPLOYER') {
        expect(data).not.toHaveProperty('candidateProfile');
      } else {
        expect(data.candidateProfile).toEqual({ create: {} });
      }
      expect(result).not.toHaveProperty('passwordHash');
    },
  );

  it('rejects invalid credentials without revealing which field failed', async () => {
    const prisma = { user: { findUnique: vi.fn().mockResolvedValue(null) } };
    const service = new AuthService(
      prisma as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );
    await expect(
      service.login({ email: 'missing@example.com', password: 'bad' }),
    ).rejects.toMatchObject({ response: { code: 'AUTH_INVALID_CREDENTIALS' } });
  });
});
