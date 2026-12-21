CREATE TABLE "hidden_vacancies" (
  "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "vacancyId" TEXT NOT NULL REFERENCES "vacancies"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  PRIMARY KEY ("userId", "vacancyId")
);
CREATE INDEX "hidden_vacancies_vacancyId_idx" ON "hidden_vacancies"("vacancyId");
