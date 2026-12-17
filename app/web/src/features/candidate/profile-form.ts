import type {
  CandidateProfile,
  CandidateProfileUpdateInput,
  CandidateProfileSectionsInput,
  EmploymentType,
  WorkFormat,
} from "./types";

export function profileValues(profile: CandidateProfile) {
  return {
    desiredPosition: profile.desiredPosition ?? "",
    city: profile.city ?? "",
    about: profile.about ?? "",
    employmentType: (profile.employmentType ?? "") as EmploymentType | "",
    workFormat: (profile.workFormat ?? "") as WorkFormat | "",
    readyToRelocate: profile.readyToRelocate,
    readyForTrips: profile.readyForTrips,
    isPublic: profile.isPublic,
    showContacts: profile.showContacts,
    hideFromEmployers: profile.hideFromEmployers,
  };
}

type Sections = Pick<CandidateProfile, keyof CandidateProfileSectionsInput>;
const technologies = (items: string[]) =>
  items.map((value) => value.trim()).filter(Boolean);

// GET includes ownership and audit fields. Each supplied array replaces its whole section.
export function profilePatch(
  profile: CandidateProfile,
  values: ReturnType<typeof profileValues>,
  sections: Sections,
): CandidateProfileUpdateInput {
  const patch: CandidateProfileUpdateInput = {};
  const before = profileValues(profile);
  for (const key of Object.keys(before) as (keyof typeof before)[]) {
    if (before[key] !== values[key])
      Object.assign(patch, { [key]: values[key] === "" ? null : values[key] });
  }
  const changed = (key: keyof Sections) =>
    sections[key] !== profile[key] &&
    JSON.stringify(sections[key]) !== JSON.stringify(profile[key]);
  if (changed("experiences"))
    patch.experiences = sections.experiences.map((item, sortOrder) => ({
      companyName: item.companyName.trim(),
      position: item.position.trim(),
      startDate: item.startDate,
      endDate: item.isCurrent ? null : item.endDate,
      isCurrent: item.isCurrent,
      description: item.description,
      achievements: item.achievements,
      technologies: technologies(item.technologies),
      sortOrder,
    }));
  if (changed("educations"))
    patch.educations = sections.educations.map((item, sortOrder) => ({
      institution: item.institution.trim(),
      faculty: item.faculty,
      specialization: item.specialization.trim(),
      degree: item.degree,
      startDate: item.startDate ?? "",
      endDate: item.isIncomplete ? null : item.endDate,
      isIncomplete: item.isIncomplete,
      description: item.description,
      sortOrder,
    }));
  if (changed("certifications"))
    patch.certifications = sections.certifications.map((item) => ({
      type: item.type,
      name: item.name.trim(),
      number: item.number,
      issuer: item.issuer,
      issuedAt: item.issuedAt,
      expiresAt: item.expiresAt,
    }));
  if (changed("languages"))
    patch.languages = sections.languages.map((item, sortOrder) => ({
      name: item.name.trim(),
      level: item.level,
      sortOrder,
    }));
  if (changed("portfolioLinks"))
    patch.portfolioLinks = sections.portfolioLinks.map((item, sortOrder) => ({
      title: item.title.trim(),
      description: item.description,
      url: item.url.trim(),
      technologies: technologies(item.technologies),
      sortOrder,
    }));
  return patch;
}
export function validateCandidateProfileSections({
  experiences = [],
  educations = [],
  certifications = [],
  languages = [],
  portfolioLinks = [],
}: CandidateProfileSectionsInput): string | null {
  if (
    !experiences.every(
      (item) =>
        item.companyName.trim() &&
        item.position.trim() &&
        item.startDate &&
        (!item.endDate || new Date(item.endDate) >= new Date(item.startDate)) &&
        (!item.isCurrent || !item.endDate),
    )
  ) {
    return "Заполните компанию, должность и корректный период работы.";
  }
  if (
    !educations.every(
      (item) =>
        item.institution.trim() &&
        item.specialization.trim() &&
        Boolean(item.startDate) &&
        (item.isIncomplete
          ? !item.endDate
          : Boolean(item.endDate) &&
            (!item.startDate ||
              new Date(item.endDate!) >= new Date(item.startDate))),
    )
  ) {
    return "Заполните учебное заведение, специальность и проверьте даты обучения.";
  }
  if (
    !certifications.every(
      (item) =>
        item.name.trim() &&
        (!item.issuedAt ||
          !item.expiresAt ||
          new Date(item.expiresAt) >= new Date(item.issuedAt)),
    )
  ) {
    return "Укажите название сертификата или курса и проверьте даты.";
  }
  if (
    !languages.every((item) => item.name.trim()) ||
    new Set(languages.map((item) => item.name.trim().toLowerCase())).size !==
      languages.length
  ) {
    return "Укажите языки и удалите дубликаты.";
  }
  if (
    !portfolioLinks.every((item) => {
      if (!item.title.trim()) return false;
      try {
        const url = new URL(item.url);
        return (
          /^https?:\/\//i.test(item.url) &&
          !/\s/.test(item.url) &&
          (url.hostname.includes(".") || url.hostname.startsWith("["))
        );
      } catch {
        return false;
      }
    })
  ) {
    return "Укажите название проекта и корректную ссылку, начинающуюся с http:// или https://.";
  }
  return null;
}
