-- Manual-only client/batch creation, plus mutually-exclusive slots.
--
-- All existing data is preserved: slot1/slot2 are backfilled into the new
-- `slot` enum before being dropped, and `stage` is backfilled from each
-- client's current batch before the FK is loosened. Nothing is deleted.

-- 1. Clients can now exist unassigned (added to a stage before any batch
--    exists), so batchId must allow NULL.
ALTER TABLE "Client" ALTER COLUMN "batchId" DROP NOT NULL;

-- 2. Give every client its own `stage` column. Only meaningful once
--    unassigned, but backfilled from the parent batch's stage now so an
--    unassign later lands the client back where it visually was.
ALTER TABLE "Client" ADD COLUMN "stage" "Stage" NOT NULL DEFAULT 'QUESTIONNAIRE_NOT_RECEIVED';

UPDATE "Client" c
SET "stage" = b."stage"
FROM "Batch" b
WHERE c."batchId" = b."id";

-- 3. Deleting a batch should unassign its clients, not delete them (the
--    API sets their `stage` to the batch's stage immediately before the
--    delete, so this FK's SET NULL is the safety net / actual mechanism).
ALTER TABLE "Client" DROP CONSTRAINT "Client_batchId_fkey";
ALTER TABLE "Client"
  ADD CONSTRAINT "Client_batchId_fkey"
  FOREIGN KEY ("batchId") REFERENCES "Batch"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- 4. Replace the slot1/slot2 booleans with a single mutually-exclusive
--    `slot` enum — the type itself now guarantees a client can't hold both
--    slots at once, instead of relying on application code to reconcile
--    two independent flags.
CREATE TYPE "Slot" AS ENUM ('NONE', 'SLOT1', 'SLOT2');

ALTER TABLE "Client" ADD COLUMN "slot" "Slot" NOT NULL DEFAULT 'NONE';

UPDATE "Client"
SET "slot" = CASE
  WHEN "slot1" THEN 'SLOT1'::"Slot"
  WHEN "slot2" THEN 'SLOT2'::"Slot"
  ELSE 'NONE'::"Slot"
END;

ALTER TABLE "Client" DROP COLUMN "slot1";
ALTER TABLE "Client" DROP COLUMN "slot2";

CREATE INDEX "Client_stage_idx" ON "Client"("stage");

-- 5. New batches default into the corrected first pipeline stage.
ALTER TABLE "Batch" ALTER COLUMN "stage" SET DEFAULT 'QUESTIONNAIRE_NOT_RECEIVED';
