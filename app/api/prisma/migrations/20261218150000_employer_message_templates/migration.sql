CREATE TABLE "employer_message_templates" (
  "id" TEXT NOT NULL,
  "employerId" TEXT NOT NULL,
  "createdById" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" VARCHAR(5000) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "employer_message_templates_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "employer_message_templates_employerId_updatedAt_idx" ON "employer_message_templates"("employerId", "updatedAt");
ALTER TABLE "employer_message_templates" ADD CONSTRAINT "employer_message_templates_employerId_fkey" FOREIGN KEY ("employerId") REFERENCES "employers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "employer_message_templates" ADD CONSTRAINT "employer_message_templates_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
