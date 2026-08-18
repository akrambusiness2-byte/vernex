-- Adds FinanceEntry.entryDate for monthly aggregation on the Finance
-- dashboard (bar chart, month selector, "best month" stat). Additive and
-- non-destructive: existing rows are backfilled from their `createdAt`
-- (a reasonable default — nothing better is known about them), not left
-- null or bunched onto "today".
--
-- This was applied directly against the production database ahead of this
-- migration file (via three sequential statements, since Neon's SQL runner
-- rejects multi-statement batches) — this file documents the same result
-- for anyone running `prisma migrate` / `db push` against a fresh database.

ALTER TABLE "FinanceEntry" ADD COLUMN "entryDate" TIMESTAMP(3);

UPDATE "FinanceEntry" SET "entryDate" = "createdAt" WHERE "entryDate" IS NULL;

ALTER TABLE "FinanceEntry" ALTER COLUMN "entryDate" SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "FinanceEntry" ALTER COLUMN "entryDate" SET NOT NULL;

CREATE INDEX "FinanceEntry_entryDate_idx" ON "FinanceEntry"("entryDate");
