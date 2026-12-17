"use client";

import {
  FormEvent,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { normalizeApiError } from "@/lib/api/api-error";
import { cn } from "cn";

import {
  useCandidateProfile,
  useCreateStructuredResume,
  useStructuredResume,
  useUpdateStructuredResume,
} from "../hooks";
import type {
  CandidateProfile,
  EmploymentType,
  ResumeSkill,
  StructuredResume,
  StructuredResumeInput,
  WorkFormat,
} from "../types";

interface ResumeEditorPageProps {
  id?: string;
}

export function ResumeEditorPage({ id }: ResumeEditorPageProps) {
  const router = useRouter();
  const resumeQuery = useStructuredResume(id ?? "");
  const profileQuery = useCandidateProfile(!id);
  const create = useCreateStructuredResume();
  const update = useUpdateStructuredResume(id ?? "");

  if ((id && resumeQuery.isPending) || (!id && profileQuery.isPending)) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Skeleton className="h-96 rounded-2xl" />
      </main>
    );
  }

  if ((id && resumeQuery.isError) || (!id && profileQuery.isError)) {
    const error = id ? resumeQuery.error : profileQuery.error;
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Card className="p-6" role="alert">
          <p className="text-sm text-destructive">
            {normalizeApiError(error).message}
          </p>
        </Card>
      </main>
    );
  }

  return (
    <ResumeEditorForm
      key={id ?? "new"}
      resumeId={id}
      resume={id ? resumeQuery.data : undefined}
      profile={!id ? profileQuery.data : undefined}
      saving={id ? update.isPending : create.isPending}
      onSave={async (input) => {
        try {
          const saved = id
            ? await update.mutateAsync(input)
            : await create.mutateAsync(input);
          toast.success(id ? "Резюме сохранено." : "Черновик создан.");
          router.push(`/candidate/resumes/${saved.id}`);
        } catch (error) {
          toast.error(normalizeApiError(error).message);
        }
      }}
    />
  );
}

function ResumeEditorForm({
  resumeId,
  resume,
  profile,
  saving,
  onSave,
}: {
  resumeId?: string;
  resume?: StructuredResume;
  profile?: CandidateProfile;
  saving: boolean;
  onSave: (input: StructuredResumeInput) => Promise<void>;
}) {
  const update = useUpdateStructuredResume(resumeId ?? "");
  const [desiredPosition, setDesiredPosition] = useState(
    resume?.desiredPosition ?? profile?.desiredPosition ?? "",
  );
  const [specialization, setSpecialization] = useState(
    resume?.specialization ?? profile?.specialization ?? "",
  );
  const [summary, setSummary] = useState(
    resume?.summary ?? profile?.about ?? "",
  );
  const [desiredSalary, setDesiredSalary] = useState(
    resume?.desiredSalary?.toString() ?? "",
  );
  const [employmentType, setEmploymentType] = useState<EmploymentType | "">(
    resume?.employmentType ?? profile?.employmentType ?? "",
  );
  const [workFormat, setWorkFormat] = useState<WorkFormat | "">(
    resume?.workFormat ?? profile?.workFormat ?? "",
  );
  const [workSchedule, setWorkSchedule] = useState(
    resume?.workSchedule ?? profile?.preferredSchedule ?? "",
  );
  const [city, setCity] = useState(resume?.city ?? profile?.city ?? "");
  const [isPublic, setIsPublic] = useState(resume?.isPublic ?? true);

  const [skills, setSkills] = useState<ResumeSkill[]>(resume?.skills ?? []);
  const [skillDraft, setSkillDraft] = useState("");
  const currentValue = useMemo(
    () =>
      JSON.stringify({
        desiredPosition,
        specialization,
        summary,
        desiredSalary,
        employmentType,
        workFormat,
        workSchedule,
        city,
        isPublic,
        skills,
      }),
    [
      desiredPosition,
      specialization,
      summary,
      desiredSalary,
      employmentType,
      workFormat,
      workSchedule,
      city,
      isPublic,
      skills,
    ],
  );
  const initialValue = JSON.stringify({
    desiredPosition: resume?.desiredPosition ?? profile?.desiredPosition ?? "",
    specialization: resume?.specialization ?? profile?.specialization ?? "",
    summary: resume?.summary ?? profile?.about ?? "",
    desiredSalary: resume?.desiredSalary?.toString() ?? "",
    employmentType: resume?.employmentType ?? profile?.employmentType ?? "",
    workFormat: resume?.workFormat ?? profile?.workFormat ?? "",
    workSchedule: resume?.workSchedule ?? profile?.preferredSchedule ?? "",
    city: resume?.city ?? profile?.city ?? "",
    isPublic: resume?.isPublic ?? true,
    skills: resume?.skills ?? [],
  });
  const dirty = currentValue !== initialValue;

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const mainInput = (): StructuredResumeInput => ({
    desiredPosition,
    specialization,
    summary,
    desiredSalary: desiredSalary ? Number(desiredSalary) : null,
    employmentType: employmentType || null,
    workFormat: workFormat || null,
    workSchedule,
    city,
    isPublic,
  });

  const saveSection = async (input: StructuredResumeInput) => {
    if (!resumeId) {
      toast.info("Сначала сохраните основную информацию резюме.");
      return;
    }
    try {
      await update.mutateAsync(input);
      toast.success("Раздел сохранён.");
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    }
  };
  const skillInput = () =>
    skills.map(({ name, category, level }, sortOrder) => ({
      name,
      category,
      level,
      sortOrder,
    }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (
      desiredSalary &&
      (!Number.isSafeInteger(Number(desiredSalary)) ||
        Number(desiredSalary) < 1)
    ) {
      toast.error("Укажите целую сумму зарплаты больше нуля.");
      return;
    }
    void onSave({
      ...mainInput(),
      skills: skillInput(),
    });
  };

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-8 sm:px-6">
      <Link
        href="/candidate/resumes"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
      >
        К моим резюме
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>
            {resume ? "Редактирование резюме" : "Новое резюме"}
          </CardTitle>
          {dirty ? (
            <p className="text-sm text-amber-700">
              Есть несохранённые изменения
            </p>
          ) : null}
        </CardHeader>
        <CardContent>
          <form className="grid gap-5" onSubmit={submit}>
            <Field label="Профессия">
              <Input
                value={desiredPosition}
                maxLength={200}
                onChange={(event) =>
                  setDesiredPosition(event.currentTarget.value)
                }
              />
            </Field>
            <Field label="Специализация">
              <Input
                value={specialization}
                maxLength={300}
                onChange={(event) =>
                  setSpecialization(event.currentTarget.value)
                }
              />
            </Field>
            <Field label="Профессиональное описание">
              <Textarea
                value={summary}
                maxLength={10000}
                onChange={(event) => setSummary(event.currentTarget.value)}
              />
            </Field>
            <div className="max-w-sm">
              <Field label="Желаемая зарплата">
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    step={1}
                    value={desiredSalary}
                    onChange={(event) =>
                      setDesiredSalary(event.currentTarget.value)
                    }
                  />
                  <span className="text-sm text-muted-foreground">₽</span>
                </div>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Тип занятости">
                <select
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                  value={employmentType}
                  onChange={(event) =>
                    setEmploymentType(
                      event.currentTarget.value as EmploymentType | "",
                    )
                  }
                >
                  <option value="">Не указано</option>
                  <option value="SHIFT">Сменный график</option>
                  <option value="PERMANENT">Постоянная</option>
                  <option value="PROJECT">Проектная</option>
                  <option value="PART_TIME">Частичная</option>
                  <option value="TEMPORARY">Временная</option>
                </select>
              </Field>
              <Field label="Формат работы">
                <select
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                  value={workFormat}
                  onChange={(event) =>
                    setWorkFormat(event.currentTarget.value as WorkFormat | "")
                  }
                >
                  <option value="">Не указано</option>
                  <option value="ONSITE">Офис</option>
                  <option value="HYBRID">Гибридный</option>
                  <option value="REMOTE">Удалённый</option>
                </select>
              </Field>
              <Field label="Город">
                <Input
                  value={city}
                  maxLength={100}
                  onChange={(event) => setCity(event.currentTarget.value)}
                />
              </Field>
              <Field label="График работы">
                <Input
                  value={workSchedule}
                  maxLength={300}
                  onChange={(event) =>
                    setWorkSchedule(event.currentTarget.value)
                  }
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={isPublic}
                onCheckedChange={(checked) => setIsPublic(Boolean(checked))}
              />
              Показывать резюме работодателям
            </label>
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? "Сохраняем…" : "Сохранить основную информацию"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {resume?.completion ? (
        <Card>
          <CardHeader>
            <CardTitle>Заполненность резюме</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${resume.completion.percent}%` }}
                />
              </div>
              <strong>{resume.completion.percent}%</strong>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {resume.completion.sections.map((section) => (
                <div
                  key={section.key}
                  className="rounded-md border p-3 text-sm"
                >
                  {section.complete ? "✓ " : "○ "} {section.title}
                </div>
              ))}
            </div>
            {resume.completion.missing.length ? (
              <p className="mt-3 text-sm text-amber-700">
                Для публикации требуется: {resume.completion.missing.join(", ")}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {resume || profile ? (
        <ProfileSections source={resume ?? profile!} />
      ) : null}
      <SkillsSection
        items={skills}
        setItems={setSkills}
        draft={skillDraft}
        setDraft={setSkillDraft}
        onSave={() => saveSection({ skills: skillInput() })}
        pending={update.isPending}
      />
    </main>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

function ProfileSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {children.length ? (
          children
        ) : (
          <p className="text-muted-foreground">В профиле пока нет записей.</p>
        )}
      </CardContent>
    </Card>
  );
}

function period(start: string | null, end: string | null, ongoing?: string) {
  const format = (date: string) =>
    date.slice(0, 10).split("-").reverse().join(".");
  return [start && format(start), ongoing || (end && format(end))]
    .filter(Boolean)
    .join(" — ");
}

function ProfileSections({
  source,
}: {
  source: CandidateProfile | StructuredResume;
}) {
  return (
    <section
      aria-label="Данные из профиля"
      className="space-y-4 [overflow-wrap:anywhere]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Данные из профиля</h2>
        <Link
          className="text-sm underline underline-offset-4"
          href="/candidate/profile"
        >
          Редактировать профиль
        </Link>
      </div>
      <p className="text-sm text-muted-foreground">
        Изменения этих разделов в профиле появятся во всех электронных резюме и
        в новых откликах.
      </p>
      <ProfileSection title="Опыт работы">
        {source.experiences.map((item) => (
          <article key={item.id} className="space-y-1 whitespace-pre-line">
            <h3 className="font-medium">
              {item.position} · {item.companyName}
            </h3>
            <p className="text-muted-foreground">
              {period(
                item.startDate,
                item.endDate,
                item.isCurrent ? "по настоящее время" : undefined,
              )}
            </p>
            {item.description && <p>{item.description}</p>}
            {item.achievements && <p>{item.achievements}</p>}
            {item.technologies.length > 0 && (
              <p>{item.technologies.join(", ")}</p>
            )}
          </article>
        ))}
      </ProfileSection>
      <ProfileSection title="Образование">
        {source.educations.map((item) => (
          <article key={item.id} className="space-y-1 whitespace-pre-line">
            <h3 className="font-medium">{item.institution}</h3>
            <p>
              {[item.faculty, item.specialization, item.degree]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="text-muted-foreground">
              {period(
                item.startDate,
                item.endDate,
                item.isIncomplete ? "не завершено" : undefined,
              )}
            </p>
            {item.description && <p>{item.description}</p>}
          </article>
        ))}
      </ProfileSection>
      <ProfileSection title="Иностранные языки">
        {source.languages.map((item) => (
          <p key={item.id}>
            {item.name} · {item.level === "NATIVE" ? "Родной" : item.level}
          </p>
        ))}
      </ProfileSection>
      <ProfileSection title="Сертификаты и курсы">
        {source.certifications.map((item) => (
          <article key={item.id} className="space-y-1">
            <h3 className="font-medium">{item.name}</h3>
            {item.issuer && <p>{item.issuer}</p>}
            <p className="text-muted-foreground">
              {period(item.issuedAt, item.expiresAt)}
            </p>
          </article>
        ))}
      </ProfileSection>
      <ProfileSection title="Портфолио">
        {source.portfolioLinks.map((item) => (
          <article key={item.id} className="space-y-1 whitespace-pre-line">
            <h3 className="font-medium">{item.title}</h3>
            <p>{item.url}</p>
            {item.description && <p>{item.description}</p>}
            {item.technologies.length > 0 && (
              <p>{item.technologies.join(", ")}</p>
            )}
          </article>
        ))}
      </ProfileSection>
    </section>
  );
}

function SkillsSection({
  items,
  setItems,
  draft,
  setDraft,
  onSave,
  pending,
}: {
  items: ResumeSkill[];
  setItems: Dispatch<SetStateAction<ResumeSkill[]>>;
  draft: string;
  setDraft: Dispatch<SetStateAction<string>>;
  onSave: () => void;
  pending: boolean;
}) {
  const add = () => {
    const name = draft.trim();
    if (!name) return;
    if (items.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      toast.error("Такой навык уже добавлен.");
      return;
    }
    setItems((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        name,
        category: null,
        level: null,
        sortOrder: current.length,
      },
    ]);
    setDraft("");
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Навыки</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            value={draft}
            placeholder="Название навыка"
            onChange={(event) => setDraft(event.currentTarget.value)}
          />
          <Button type="button" onClick={add}>
            Добавить
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {items.map((item, index) => (
            <span
              key={item.id}
              className="flex items-center gap-2 rounded-full border px-3 py-1 text-sm"
            >
              {item.name}
              <select
                aria-label={`Уровень навыка ${item.name}`}
                className="h-7 rounded border bg-background px-1 text-xs"
                value={item.level ?? ""}
                onChange={(event) => {
                  const level = event.currentTarget.value || null;
                  setItems((current) =>
                    current.map((entry, itemIndex) =>
                      itemIndex === index
                        ? {
                            ...entry,
                            level,
                          }
                        : entry,
                    ),
                  );
                }}
              >
                <option value="">Уровень</option>
                <option value="BEGINNER">Начальный</option>
                <option value="INTERMEDIATE">Средний</option>
                <option value="ADVANCED">Продвинутый</option>
                <option value="EXPERT">Эксперт</option>
              </select>
              <button
                type="button"
                aria-label={`Удалить навык ${item.name}`}
                className="text-destructive"
                onClick={() =>
                  setItems((current) =>
                    current.filter((_, itemIndex) => itemIndex !== index),
                  )
                }
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="flex justify-end">
          <Button type="button" disabled={pending} onClick={onSave}>
            Сохранить навыки
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
