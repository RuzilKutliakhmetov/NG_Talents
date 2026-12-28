ALTER TABLE "moderation_rounds" ADD COLUMN IF NOT EXISTS "hintsVersion" INTEGER;
CREATE TABLE IF NOT EXISTS "moderation_hints" (
  "id" TEXT PRIMARY KEY,
  "roundId" TEXT NOT NULL REFERENCES "moderation_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "rulesVersion" INTEGER NOT NULL,
  "type" TEXT NOT NULL,
  "severity" TEXT NOT NULL,
  "field" TEXT NOT NULL,
  "startOffset" INTEGER NOT NULL,
  "endOffset" INTEGER NOT NULL,
  "quote" TEXT NOT NULL,
  "message" TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS "moderation_hints_roundId_idx" ON "moderation_hints"("roundId");
