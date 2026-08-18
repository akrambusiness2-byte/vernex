import type { Stage, Slot } from '@prisma/client';

// Prisma models as they arrive after JSON round-tripping (server component ->
// client component), i.e. all Date fields become ISO strings.

export type SerializedClient = {
  id: string;
  batchId: string | null;
  // Only meaningful when batchId is null — an assigned client's displayed
  // stage is always its batch's stage.
  stage: Stage;
  position: number;
  name: string;
  publication: string | null;
  slot: Slot;
  linkUrl: string | null;
  imageKey: string | null;
  imageName: string | null;
  documentKey: string | null;
  documentName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SerializedBatch = {
  id: string;
  stage: Stage;
  position: number;
  label: string;
  featureType: string;
  createdAt: string;
  updatedAt: string;
  clients: SerializedClient[];
};

export type SerializedFinanceEntry = {
  id: string;
  clientName: string;
  publication: string;
  totalPayment: number;
  totalCost: number;
  // Always the 1st of the month, UTC — see src/lib/finance.ts.
  entryDate: string;
  createdAt: string;
  updatedAt: string;
};
