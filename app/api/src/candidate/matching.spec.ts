import { it, expect, vi } from 'vitest';
import { match } from './matching.js';
import { RecommendationsController } from './recommendations.controller.js';

const resume = {
  id: 'mine',
  desiredPosition: 'Инженер',
  skills: [{ name: 'SQL' }],
  candidateProfile: {
    experiences: [],
    educations: [],
    certifications: [{ type: 'NAKS', expiresAt: new Date(0) }],
  },
};
const job = {
  id: 'job',
  title: 'инженер',
  employer: { legalName: 'Компания' },
  locationRegion: 'OTHER',
  employmentType: 'SHIFT',
  workFormat: 'REMOTE',
  requirements: [{ type: 'SKILL', name: 'sql', required: true }],
  certifications: [{ type: 'NAKS', required: true }],
};
it('scores confirmed criteria and flags expired certificates', () => {
  expect(match(resume as never, job as never)).toMatchObject({
    score: 50,
    missing: ['NAKS'],
  });
});
it('keeps recommendations scoped and excludes active applications', async () => {
  const findMany = vi.fn().mockResolvedValue([job]);
  const service = new RecommendationsController({
    resume: { findMany: async () => [resume], findFirst: async () => resume },
    vacancy: { findMany },
  } as never);
  const result = await service.list({ sub: 'person' }, {});
  expect(result.items[0].score).toBe(50);
  expect(findMany.mock.calls[0][0].where).toMatchObject({
    status: 'PUBLISHED',
    hiddenBy: { none: { userId: 'person' } },
    applications: { none: { candidateId: 'person' } },
  });
});
it('rejects another candidate’s resume', async () => {
  const findFirst = vi.fn().mockResolvedValue(null);
  const service = new RecommendationsController({
    resume: { findMany: async () => [], findFirst },
  } as never);
  await expect(
    service.list({ sub: 'person' }, { resumeId: 'foreign' }),
  ).rejects.toMatchObject({ status: 404 });
  expect(findFirst.mock.calls[0][0].where).toMatchObject({
    userId: 'person',
    id: 'foreign',
  });
});
it('handles missing structured resumes', async () => {
  const service = new RecommendationsController({
    resume: { findMany: async () => [] },
  } as never);
  expect((await service.list({ sub: 'person' }, {})).items).toEqual([]);
});
