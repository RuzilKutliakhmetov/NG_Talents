-- Submission alerts formerly used SYSTEM. Preserve explicit opt-outs.
INSERT INTO "notification_preferences" ("id", "userId", "type", "channel", "enabled", "updatedAt")
SELECT gen_random_uuid()::text, "userId", 'VACANCY_SUBMITTED', "channel", false, CURRENT_TIMESTAMP
FROM "notification_preferences"
WHERE "type" = 'SYSTEM' AND "channel" = 'IN_APP' AND NOT "enabled"
ON CONFLICT ("userId", "type", "channel") DO NOTHING;
