-- CRM Board revamp: this is admin-only from here on. Client logins and the
-- entire placement/questionnaire/draft lifecycle are removed and replaced
-- with a batch-based pipeline (Batch/Client) plus a standalone income
-- ledger (IncomeEntry).
--
-- THIS IS DESTRUCTIVE: it deletes any CLIENT-role user and drops the old
-- Placement/Questionnaire/Draft/RevisionRequest/PublishedLink tables and
-- their data. Do not run this against a database whose old-model data you
-- still need.

-- 1. Remove client logins entirely (no client role exists going forward,
--    so these rows must not be silently treated as admins once the `role`
--    column disappears below).
DELETE FROM "User" WHERE "role" = 'CLIENT';

-- 2. Drop old tables, respecting foreign key dependency order.
DROP TABLE IF EXISTS "RevisionRequest";
DROP TABLE IF EXISTS "PublishedLink";
DROP TABLE IF EXISTS "Draft";
DROP TABLE IF EXISTS "Questionnaire";
DROP TABLE IF EXISTS "Placement";

-- 3. Drop enums that were only used by the tables above.
DROP TYPE IF EXISTS "PlacementStatus";
DROP TYPE IF EXISTS "DraftStatus";

-- 4. Simplify User down to admin-only fields.
ALTER TABLE "User" DROP COLUMN IF EXISTS "role";
ALTER TABLE "User" DROP COLUMN IF EXISTS "company";
ALTER TABLE "User" DROP COLUMN IF EXISTS "phone";
DROP TYPE IF EXISTS "Role";

-- 5. New pipeline stage enum.
CREATE TYPE "Stage" AS ENUM (
  'QUESTIONNAIRE_RECEIVED',
  'QUESTIONNAIRE_NOT_RECEIVED',
  'DRAFTING_IN_PROCESS',
  'DRAFT_READY',
  'SENT_TO_CLIENTS',
  'CHANGES_REQUIRED',
  'READY_FOR_PUBLISHING',
  'PUBLISHED'
);

-- 6. Batch: the atomic unit that moves through stages together.
CREATE TABLE "Batch" (
  "id" TEXT NOT NULL,
  "stage" "Stage" NOT NULL DEFAULT 'QUESTIONNAIRE_RECEIVED',
  "position" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Batch_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Batch_stage_idx" ON "Batch"("stage");

-- 7. Client: up to 5 per batch (enforced in the API layer, not the schema).
CREATE TABLE "Client" (
  "id" TEXT NOT NULL,
  "batchId" TEXT NOT NULL,
  "position" INTEGER NOT NULL DEFAULT 0,
  "name" TEXT NOT NULL,
  "publication" TEXT,
  "slot1" BOOLEAN NOT NULL DEFAULT false,
  "slot2" BOOLEAN NOT NULL DEFAULT false,
  "linkUrl" TEXT,
  "imageKey" TEXT,
  "imageName" TEXT,
  "documentKey" TEXT,
  "documentName" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Client_batchId_idx" ON "Client"("batchId");

ALTER TABLE "Client"
  ADD CONSTRAINT "Client_batchId_fkey"
  FOREIGN KEY ("batchId") REFERENCES "Batch"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- 8. Income Statement ledger.
CREATE TABLE "IncomeEntry" (
  "id" TEXT NOT NULL,
  "publication" TEXT NOT NULL,
  "totalPayment" DOUBLE PRECISION NOT NULL,
  "costForPublishing" DOUBLE PRECISION NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "IncomeEntry_pkey" PRIMARY KEY ("id")
);
