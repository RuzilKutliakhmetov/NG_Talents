CREATE TABLE "resume_views" (
"id" TEXT PRIMARY KEY, "resumeId" TEXT NOT NULL REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE CASCADE,
"employerId" TEXT NOT NULL, "viewerId" TEXT NOT NULL, "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
"day" TEXT NOT NULL, "source" TEXT NOT NULL DEFAULT 'APPLICATION');
CREATE UNIQUE INDEX "resume_views_resumeId_employerId_viewerId_day_key" ON "resume_views"("resumeId","employerId","viewerId","day");
CREATE INDEX "resume_views_resumeId_viewedAt_idx" ON "resume_views"("resumeId","viewedAt");
