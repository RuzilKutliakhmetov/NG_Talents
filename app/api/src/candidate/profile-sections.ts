import type { Prisma } from '../generated/prisma/client.js';

export const profileInclude = {
  experiences: { orderBy: [{ sortOrder: 'asc' }, { startDate: 'desc' }] },
  educations: { orderBy: [{ sortOrder: 'asc' }, { startDate: 'desc' }] },
  certifications: { orderBy: { expiresAt: 'asc' } },
  languages: { orderBy: { sortOrder: 'asc' } },
  portfolioLinks: { orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.CandidateProfileInclude;
