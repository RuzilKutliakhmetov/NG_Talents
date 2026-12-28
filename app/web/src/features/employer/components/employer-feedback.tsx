import type { ManagedVacancy } from "../types";
const labels = {
  APPROVE: "Вакансия опубликована",
  REJECT: "Вакансия отклонена",
  RETURN_FOR_REVISION: "Вернули на доработку",
  UNPUBLISH: "Сняли с публикации",
};
const fields: Record<string, string> = {
  title: "Название",
  description: "Описание",
  responsibilities: "Обязанности",
  requirementsText: "Требования",
  conditions: "Условия",
  schedule: "График",
  locationAddress: "Адрес",
};
export function EmployerFeedback({ vacancy }: { vacancy: ManagedVacancy }) {
  const feedback = vacancy.feedback;
  if (!feedback && !vacancy.moderationComment) return null;
  return (
    <section className="mb-4 grid min-w-0 gap-3 rounded-xl border bg-card p-4 text-sm wrap-anywhere">
      <h2 className="font-semibold">
        {feedback ? labels[feedback.action] : "Комментарий модератора"}
      </h2>
      {feedback && (
        <p className="text-muted-foreground">
          {feedback.round && "Раунд " + feedback.round + " · "}
          {new Date(feedback.decidedAt).toLocaleString("ru-RU")}
        </p>
      )}
      {feedback?.reasons.length ? (
        <div className="flex flex-wrap gap-2">
          {feedback.reasons.map((reason) => (
            <span
              className="rounded-lg bg-amber-50 px-2 py-1 text-amber-900"
              key={reason.code}
            >
              {reason.label}
            </span>
          ))}
        </div>
      ) : null}
      <p className="whitespace-pre-wrap">
        {feedback?.comment ?? vacancy.moderationComment}
      </p>
      {feedback?.issues.map((issue, i) => (
        <div key={i} className="rounded-lg bg-muted p-3">
          <b>{fields[issue.field] || issue.field}</b>
          <blockquote className="my-2 border-l-2 border-amber-500 pl-3 whitespace-pre-wrap">
            {issue.quote}
          </blockquote>
          <p className="whitespace-pre-wrap">{issue.comment}</p>
        </div>
      ))}
    </section>
  );
}
