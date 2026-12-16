CREATE TABLE "storage_cleanup" (
  "id" TEXT NOT NULL,
  "target" TEXT NOT NULL,
  "storageKey" TEXT NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "storage_cleanup_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "storage_cleanup_target_availableAt_idx" ON "storage_cleanup"("target","availableAt");
CREATE INDEX "resumes_storageKey_idx" ON "resumes"("storageKey");
CREATE INDEX "candidate_documents_storageKey_idx" ON "candidate_documents"("storageKey");
