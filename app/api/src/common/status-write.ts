import { ConflictException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';

// A guarded update that matched no row lost the race. Leave unrelated errors intact.
export function statusConflict(entity: 'APPLICATION' | 'VACANCY') {
  return (error: unknown): never => {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new ConflictException({
        code: entity + '_STATUS_CONFLICT',
        message:
          'Данные уже изменились. Проверьте текущий статус перед повторным действием.',
      });
    }
    throw error;
  };
}
