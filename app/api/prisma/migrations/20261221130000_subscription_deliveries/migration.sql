ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'VACANCY_SUBSCRIPTION';
CREATE TYPE "SubscriptionFrequency" AS ENUM ('IMMEDIATE', 'DAILY', 'WEEKLY');
ALTER TABLE "subscriptions" ADD COLUMN "frequency" "SubscriptionFrequency" NOT NULL DEFAULT 'IMMEDIATE';
CREATE TABLE "subscription_deliveries" (
  "id" TEXT NOT NULL,
  "subscriptionId" TEXT NOT NULL,
  "vacancyId" TEXT NOT NULL,
  "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "subscription_deliveries_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "subscription_deliveries_subscriptionId_vacancyId_key" ON "subscription_deliveries"("subscriptionId", "vacancyId");
CREATE INDEX "subscription_deliveries_subscriptionId_sentAt_idx" ON "subscription_deliveries"("subscriptionId", "sentAt");
ALTER TABLE "subscription_deliveries" ADD CONSTRAINT "subscription_deliveries_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "subscription_deliveries" ADD CONSTRAINT "subscription_deliveries_vacancyId_fkey" FOREIGN KEY ("vacancyId") REFERENCES "vacancies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
