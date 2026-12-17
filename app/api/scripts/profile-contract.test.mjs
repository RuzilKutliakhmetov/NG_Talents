// Run from app/api after npm run build with Node 22.23+.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ValidationPipe } from '@nestjs/common';
import { UpdateCandidateProfileDto } from '../dist/candidate/dto/update-candidate-profile.dto.js';
import {
  profileValues,
  profilePatch,
  validateCandidateProfileSections,
} from '../../web/src/features/candidate/profile-form.ts';

const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});
const validate = (body) =>
  pipe.transform(JSON.parse(JSON.stringify(body)), {
    type: 'body',
    metatype: UpdateCandidateProfileDto,
  });
const row = {
  id: 'row',
  candidateProfileId: 'owner',
  createdAt: '2024-01-01',
  updatedAt: '2024-01-02',
  futureField: true,
};
const profile = {
  city: 'Уфа',
  isPublic: true,
  experiences: [
    {
      ...row,
      companyName: 'Co',
      position: 'Dev',
      startDate: '2020-01-01T00:00:00.000Z',
      isCurrent: true,
      technologies: ['JS'],
    },
  ],
  educations: [
    {
      ...row,
      institution: 'Uni',
      specialization: 'IT',
      startDate: '2014-09-01',
      endDate: '2019-06-30',
    },
  ],
  certifications: [{ ...row, name: 'Course', type: 'COURSE' }],
  languages: [{ ...row, name: 'English', level: 'B1' }],
  portfolioLinks: [
    { ...row, title: 'Site', url: 'https://example.com', technologies: [] },
  ],
};
const values = profileValues(profile);
test('GET rows can be edited and submitted through the strict PATCH DTO', async () => {
  const edited = structuredClone(profile);
  edited.experiences[0].technologies = ['JS', ' TS ', ''];
  edited.educations[0].faculty = 'Engineering';
  edited.certifications[0].number = '123';
  edited.languages[0].level = 'B2';
  edited.portfolioLinks[0].title = 'Project';
  const patch = profilePatch(profile, values, edited);
  assert.equal(validateCandidateProfileSections(patch), null);
  assert.equal(Object.keys(patch).length, 5);
  for (const [section, items] of Object.entries(patch)) {
    for (const field of Object.keys(row)) assert.ok(!(field in items[0]));
    await assert.rejects(validate({ [section]: edited[section] }), {
      status: 400,
    });
  }
  const result = await validate(patch);
  assert.deepEqual(result.experiences[0].technologies, ['JS', 'TS']);
  assert.equal(result.educations[0].faculty, 'Engineering');
  assert.equal(result.certifications[0].number, '123');
  assert.equal(result.languages[0].level, 'B2');
  assert.equal(result.portfolioLinks[0].title, 'Project');
});
test('omission preserves sections, [] clears only the selected section', async () => {
  assert.deepEqual(profilePatch(profile, values, profile), {});
  const patch = profilePatch(
    profile,
    { ...values, city: '', isPublic: false },
    { ...profile, languages: [] },
  );
  assert.deepEqual(patch, { city: null, isPublic: false, languages: [] });
  await validate(patch);
});
test('invalid input cannot trigger a replacement', async () => {
  for (const data of [
    { experiences: null },
    { educations: [[]] },
    { isPublic: null },
    { certifications: [{ type: 'COURSE', name: '   ' }] },
    { languages: [{ name: ' ', level: 'A1' }] },
    { portfolioLinks: [{ title: 'Site', url: 'ftp://example.com' }] },
  ])
    await assert.rejects(validate(data), { status: 400 });
  assert.ok(
    validateCandidateProfileSections({
      languages: [{ name: 'English' }, { name: ' english ' }],
    }),
  );
  assert.ok(
    validateCandidateProfileSections({
      educations: [
        {
          institution: 'Uni',
          specialization: 'IT',
          startDate: '2024-01-01',
          endDate: '2023-01-01',
        },
      ],
    }),
  );
});
