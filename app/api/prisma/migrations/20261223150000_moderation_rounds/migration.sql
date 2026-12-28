-- CreateEnum
CREATE TYPE "ModerationOutcome" AS ENUM ('APPROVE', 'REJECT', 'RETURN_FOR_REVISION');

-- AlterEnum
ALTER TYPE "VacancyStatus" ADD VALUE 'UNPUBLISHED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "VacancyModerationAction" ADD VALUE 'SUBMIT';
ALTER TYPE "VacancyModerationAction" ADD VALUE 'RETURN_FOR_REVISION';
ALTER TYPE "VacancyModerationAction" ADD VALUE 'UNPUBLISH';
ALTER TYPE "VacancyModerationAction" ADD VALUE 'RELEASE';
ALTER TYPE "VacancyModerationAction" ADD VALUE 'REASSIGN';

-- AlterTable
ALTER TABLE "vacancy_moderation_audits" ADD COLUMN     "reasons" JSONB,
ADD COLUMN     "requestId" TEXT,
ADD COLUMN     "roundId" TEXT;

-- CreateTable
CREATE TABLE "moderation_rounds" (
    "id" TEXT NOT NULL,
    "vacancyId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "legacy" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3),
    "submittedById" TEXT,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "assignedToId" TEXT,
    "leaseUntil" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "outcome" "ModerationOutcome",
    "snapshot" JSONB,
    "employerReply" VARCHAR(2000),
    "checklistVersion" INTEGER NOT NULL DEFAULT 1,
    "answers" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "moderation_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "moderation_issues" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "startOffset" INTEGER NOT NULL,
    "endOffset" INTEGER NOT NULL,
    "quote" TEXT NOT NULL,
    "comment" TEXT NOT NULL,
    "visibleToEmployer" BOOLEAN NOT NULL DEFAULT false,
    "resolved" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "moderation_issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "moderation_notes" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "moderation_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vacancy_edits" (
    "id" TEXT NOT NULL,
    "vacancyId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "changes" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vacancy_edits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "moderation_rounds_assignedToId_leaseUntil_idx" ON "moderation_rounds"("assignedToId", "leaseUntil");

-- CreateIndex
CREATE INDEX "moderation_rounds_outcome_finishedAt_idx" ON "moderation_rounds"("outcome", "finishedAt");

-- CreateIndex
CREATE INDEX "moderation_rounds_finishedAt_submittedAt_idx" ON "moderation_rounds"("finishedAt", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "moderation_rounds_vacancyId_number_key" ON "moderation_rounds"("vacancyId", "number");

-- CreateIndex
CREATE INDEX "moderation_issues_roundId_idx" ON "moderation_issues"("roundId");

-- CreateIndex
CREATE UNIQUE INDEX "moderation_notes_roundId_authorId_key" ON "moderation_notes"("roundId", "authorId");

-- CreateIndex
CREATE INDEX "vacancy_edits_vacancyId_createdAt_idx" ON "vacancy_edits"("vacancyId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "vacancy_moderation_audits_requestId_key" ON "vacancy_moderation_audits"("requestId");

-- CreateIndex
CREATE INDEX "vacancy_moderation_audits_roundId_idx" ON "vacancy_moderation_audits"("roundId");

-- AddForeignKey
ALTER TABLE "vacancy_moderation_audits" ADD CONSTRAINT "vacancy_moderation_audits_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "moderation_rounds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_rounds" ADD CONSTRAINT "moderation_rounds_vacancyId_fkey" FOREIGN KEY ("vacancyId") REFERENCES "vacancies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_rounds" ADD CONSTRAINT "moderation_rounds_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_rounds" ADD CONSTRAINT "moderation_rounds_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_issues" ADD CONSTRAINT "moderation_issues_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "moderation_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_issues" ADD CONSTRAINT "moderation_issues_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_notes" ADD CONSTRAINT "moderation_notes_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "moderation_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_notes" ADD CONSTRAINT "moderation_notes_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vacancy_edits" ADD CONSTRAINT "vacancy_edits_vacancyId_fkey" FOREIGN KEY ("vacancyId") REFERENCES "vacancies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vacancy_edits" ADD CONSTRAINT "vacancy_edits_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Only one live review can exist, even if a client retries concurrently.
CREATE UNIQUE INDEX moderation_one_active ON moderation_rounds ("vacancyId") WHERE "finishedAt" IS NULL;
CREATE INDEX moderation_queue_order ON vacancies ("status", "createdAt", id);
ALTER TABLE moderation_issues ADD CONSTRAINT valid_quote_range CHECK ("startOffset" >= 0 AND "endOffset" > "startOffset");
ALTER TABLE moderation_rounds ADD CONSTRAINT valid_round CHECK (
  number > 0 AND (legacy OR ("submittedAt" IS NOT NULL AND snapshot IS NOT NULL))
  AND (("finishedAt" IS NULL) = (outcome IS NULL))
);
CREATE FUNCTION protect_moderation_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.snapshot IS DISTINCT FROM OLD.snapshot OR NEW."vacancyId" <> OLD."vacancyId"
 OR NEW.number <> OLD.number OR NEW."submittedAt" IS DISTINCT FROM OLD."submittedAt"
 OR NEW."employerReply" IS DISTINCT FROM OLD."employerReply" OR NEW.legacy <> OLD.legacy THEN
   RAISE EXCEPTION 'Immutable moderation submission';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER immutable_submission BEFORE UPDATE ON moderation_rounds
FOR EACH ROW EXECUTE FUNCTION protect_moderation_snapshot();

-- Backfill only live queue entries. Do not invent submission times or historic content.
DO $backfill$
DECLARE cursor_id text := ''; last_id text;
BEGIN
 LOOP
   WITH batch AS MATERIALIZED (
     SELECT id,status FROM vacancies WHERE id > cursor_id
       AND status IN ('PENDING_MODERATION','MODERATION')
       ORDER BY id LIMIT 500 FOR UPDATE
   ), inserted AS (
     INSERT INTO moderation_rounds (id,"vacancyId",number,legacy,"submittedAt","submittedById","startedAt","assignedToId")
     SELECT gen_random_uuid()::text,b.id,1+r.n,true,r.at,r.actor,
       CASE WHEN b.status='MODERATION' THEN s.at END,
       CASE WHEN b.status='MODERATION' THEN s.actor END
     FROM batch b
     CROSS JOIN LATERAL (
       SELECT count(*)::int n,max("createdAt") at,
         (array_agg("actorId" ORDER BY "createdAt" DESC,id DESC))[1] actor
       FROM vacancy_moderation_audits WHERE "vacancyId"=b.id AND action='RESUBMIT'
     ) r
     LEFT JOIN LATERAL (
       SELECT "createdAt" at,"actorId" actor FROM vacancy_moderation_audits
       WHERE "vacancyId"=b.id AND action='START_MODERATION' AND (r.at IS NULL OR "createdAt">=r.at)
       ORDER BY "createdAt" DESC,id DESC LIMIT 1
     ) s ON true
     ON CONFLICT DO NOTHING RETURNING id
   ) SELECT max(id) INTO last_id FROM batch;
   EXIT WHEN last_id IS NULL;
   cursor_id := last_id;
 END LOOP;
END $backfill$;
