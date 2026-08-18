-- Batch display labels + feature type, and Income Statement rebuild.
-- Non-destructive: adds columns and renames one column; no data is dropped.

CREATE SEQUENCE IF NOT EXISTS "Batch_label_seq";

ALTER TABLE "Batch" ADD COLUMN "label" TEXT;
ALTER TABLE "Batch" ADD COLUMN "featureType" TEXT NOT NULL DEFAULT 'MSN Features';

-- Backfill existing batches with a sequential label in creation order.
UPDATE "Batch" b
SET "label" = 'Batch ' || sub.rn
FROM (
  SELECT id, row_number() OVER (ORDER BY "createdAt") AS rn FROM "Batch"
) sub
WHERE b.id = sub.id;

ALTER TABLE "Batch" ALTER COLUMN "label" SET NOT NULL;

-- Point the sequence past every label already assigned so new batches
-- (created via nextval() in the API) continue counting up from here.
SELECT setval('"Batch_label_seq"', (SELECT COUNT(*) FROM "Batch"), true);

-- Income Statement rebuild: add clientName, rename the cost field to match
-- the new "Total Cost" wording used throughout the UI.
ALTER TABLE "IncomeEntry" ADD COLUMN "clientName" TEXT NOT NULL DEFAULT '';
ALTER TABLE "IncomeEntry" RENAME COLUMN "costForPublishing" TO "totalCost";
