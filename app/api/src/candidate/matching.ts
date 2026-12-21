import type { Prisma } from '../generated/prisma/client.js';

export const resumeData = {
  skills: true,
  candidateProfile: {
    include: { experiences: true, certifications: true, educations: true },
  },
} satisfies Prisma.ResumeInclude;
export const vacancyData = {
  requirements: true,
  certifications: true,
  employer: { select: { shortName: true, legalName: true } },
} satisfies Prisma.VacancyInclude;
type Resume = Prisma.ResumeGetPayload<{ include: typeof resumeData }>;
type Job = Prisma.VacancyGetPayload<{ include: typeof vacancyData }>;
const norm = (s?: string | null) =>
  s?.trim().toLowerCase().replaceAll('ё', 'е') ?? '';
const words = (s: string) => new Set(norm(s).match(/[\p{L}\d+#.]+/gu) ?? []);

export function match(r: Resume, v: Job) {
  const p = r.candidateProfile;
  const reasons: string[] = [],
    missing: string[] = [];
  let score = 0;
  function add(points: number, label: string) {
    if (points > 0) {
      score += points;
      reasons.push(label);
    }
  }
  const title = words(
    r.desiredPosition ||
      p.desiredPosition ||
      r.specialization ||
      p.specialization ||
      r.title,
  );
  const target = words(v.title);
  const overlap = [...title].filter((x) => target.has(x) && x.length > 1);
  if (overlap.length)
    add(
      Math.round((50 * overlap.length) / (title.size + target.size)),
      'Должность · ' + overlap.join(', '),
    );
  const skills = new Set(
    [
      ...r.skills.map((x) => x.name),
      ...p.experiences.flatMap((x) => x.technologies),
    ].map(norm),
  );
  const years = r.experienceYears ?? p.experienceYears;
  const valid = p.certifications.filter(
    (c) => !c.expiresAt || c.expiresAt >= new Date(),
  );
  const requirements = v.requirements.map((q) => {
    const name = norm(q.name);
    const duration = name.match(/^(?:от\s+)?(\d+)\s*(?:год|года|лет)\+?$/u);
    const ok =
      q.type === 'SKILL'
        ? skills.has(name)
        : q.type === 'EXPERIENCE'
          ? !!duration && years != null && years >= Number(duration[1])
          : q.type === 'EDUCATION'
            ? p.educations.some(
                (e) => !e.isIncomplete && norm(e.specialization) === name,
              )
            : ['LICENSE', 'CERTIFICATE', 'SAFETY'].includes(q.type) &&
              valid.some((c) => norm(c.name) === name);
    return { ...q, ok };
  });
  const certs = v.certifications.map((q) => ({
    ...q,
    name: q.name || q.type,
    ok: valid.some((c) =>
      q.name
        ? norm(c.name) === norm(q.name)
        : q.type !== 'OTHER' && c.type === q.type,
    ),
  }));
  for (const q of [...requirements, ...certs])
    if (q.required && !q.ok) missing.push(q.name);
  function group(items: { name: string; ok: boolean }[], weight: number) {
    const hits = items.filter((q) => q.ok);
    if (hits.length)
      add(
        Math.round((weight * hits.length) / items.length),
        hits.map((q) => q.name).join(', '),
      );
  }
  group(
    requirements.filter((q) => q.type === 'SKILL'),
    25,
  );
  group(
    requirements.filter(
      (q) => q.type === 'EXPERIENCE' || q.type === 'EDUCATION',
    ),
    15,
  );
  group(
    [
      ...certs,
      ...requirements.filter((q) =>
        ['LICENSE', 'CERTIFICATE', 'SAFETY'].includes(q.type),
      ),
    ],
    10,
  );
  if (v.locationCity && norm(v.locationCity) === norm(r.city || p.city))
    add(10, 'Город');
  else if (!v.locationCity && norm(p.region) === norm(v.locationRegion))
    add(10, 'Регион');
  if (
    r.salaryCurrency === v.currency &&
    r.desiredSalaryMin != null &&
    (v.salaryMax ?? v.salaryMin ?? -1) >= r.desiredSalaryMin
  )
    add(10, 'Зарплата');
  if ((r.workFormat ?? p.workFormat) === v.workFormat) add(3, 'Формат работы');
  if ((r.employmentType ?? p.employmentType) === v.employmentType)
    add(2, 'Занятость');
  return { score, reasons, missing };
}
