import type { Prisma } from '../generated/prisma/client.js';
import { profileInclude } from '../candidate/profile-sections.js';

export const resumeInclude = {
  candidateProfile: { select: profileInclude },
  experiences: { orderBy: [{ sortOrder: 'asc' }, { startDate: 'desc' }] },
  educations: { orderBy: [{ sortOrder: 'asc' }, { startDate: 'desc' }] },
  skills: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] },
  languages: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] },
  certifications: { orderBy: [{ sortOrder: 'asc' }, { issuedAt: 'desc' }] },
  portfolioLinks: { orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }] },
} satisfies Prisma.ResumeInclude;

export type ResumeWithSections = Prisma.ResumeGetPayload<{
  include: typeof resumeInclude;
}>;

// Structured resumes follow the profile even when an entire section is cleared.
// Uploaded files retain their own sections. Never expose the joined profile.
export function currentResume({
  candidateProfile: profile,
  ...resume
}: ResumeWithSections) {
  if (resume.storageKey || !profile) return resume;
  const resumeId = resume.id;
  return {
    ...resume,
    experiences: profile.experiences.map(
      ({ candidateProfileId: _owner, ...row }) => ({ ...row, resumeId }),
    ),
    educations: profile.educations.map(
      ({ candidateProfileId: _owner, ...row }) => ({ ...row, resumeId }),
    ),
    languages: profile.languages.map(
      ({ candidateProfileId: _owner, ...row }) => ({ ...row, resumeId }),
    ),
    portfolioLinks: profile.portfolioLinks.map(
      ({ candidateProfileId: _owner, ...row }) => ({ ...row, resumeId }),
    ),
    certifications: profile.certifications.map(
      ({ id, name, issuer, issuedAt, expiresAt }, sortOrder) => ({
        id,
        resumeId,
        name,
        issuer,
        issuedAt,
        expiresAt,
        url: null,
        sortOrder,
      }),
    ),
  };
}
