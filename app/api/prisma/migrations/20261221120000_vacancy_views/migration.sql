CREATE TABLE "vacancy_views" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "vacancyId" TEXT NOT NULL,
  "firstViewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastViewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "viewsCount" INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "vacancy_views_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "vacancy_views_userId_vacancyId_key" ON "vacancy_views"("userId", "vacancyId");
CREATE INDEX "vacancy_views_userId_lastViewedAt_idx" ON "vacancy_views"("userId", "lastViewedAt");
ALTER TABLE "vacancy_views" ADD CONSTRAINT "vacancy_views_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "vacancy_views" ADD CONSTRAINT "vacancy_views_vacancyId_fkey" FOREIGN KEY ("vacancyId") REFERENCES "vacancies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
