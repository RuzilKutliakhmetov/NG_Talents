import { EventEmitter } from 'node:events';
import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  readonly revocations = new EventEmitter();

  private hash(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }
  private days() {
    return this.config.getOrThrow<number>('auth.refreshExpiresInDays');
  }

  async create(userId: string, userAgent?: string, ipAddress?: string) {
    const id = randomBytes(16).toString('hex');
    const token = `${id}.${randomBytes(64).toString('base64url')}`;
    const expiresAt = new Date(Date.now() + this.days() * 86400000);
    await this.prisma.session.create({
      data: {
        id: this.uuidFromHex(id),
        userId,
        refreshTokenHash: this.hash(token),
        userAgent,
        ipAddress,
        expiresAt,
      },
    });
    return { id: this.uuidFromHex(id), token, expiresAt };
  }

  async rotate(token: string) {
    const id = token.split('.')[0];
    if (!/^[a-f0-9]{32}$/.test(id)) return { kind: 'invalid' as const };
    const session = await this.prisma.session.findUnique({
      where: { id: this.uuidFromHex(id) },
      include: { user: true },
    });
    if (!session) return { kind: 'invalid' as const };
    const hash = this.hash(token);
    const now = new Date();
    if (session.expiresAt <= now) {
      await this.invalidate(session.id, session.userId);
      return { kind: 'expired' as const };
    }
    if (session.refreshTokenHash !== hash) {
      if (session.previousRefreshTokenHash !== hash)
        return { kind: 'invalid' as const };
      // Never issue a token to the losing tab. It must retry with the updated cookie.
      if (
        session.lastUsedAt &&
        now.getTime() - session.lastUsedAt.getTime() < 10000
      )
        return { kind: 'conflict' as const };
      await this.invalidate(session.id, session.userId);
      return { kind: 'reused' as const };
    }
    const next = `${id}.${randomBytes(64).toString('base64url')}`;
    const expiresAt = new Date(Date.now() + this.days() * 86400000);
    const changed = await this.prisma.session.updateMany({
      where: { id: session.id, refreshTokenHash: hash, expiresAt: { gt: now } },
      data: {
        previousRefreshTokenHash: hash,
        refreshTokenHash: this.hash(next),
        lastUsedAt: new Date(),
        expiresAt,
      },
    });
    if (!changed.count) return { kind: 'conflict' as const };
    return { kind: 'ok' as const, session, token: next, expiresAt };
  }

  async invalidate(id: string, userId: string) {
    const deleted = await this.prisma.session.deleteMany({
      where: { id, userId },
    });
    if (deleted.count) this.revocations.emit('disconnect', 'session:' + id);
  }

  async invalidateAll(userId: string) {
    await this.prisma.session.deleteMany({ where: { userId } });
    this.revocations.emit('disconnect', 'sessions:' + userId);
  }

  private uuidFromHex(value: string) {
    return `${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`;
  }
}
