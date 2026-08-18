import { z } from 'zod';
import { Stage, Slot } from '@prisma/client';

// Shared password policy: reasonably strong, but not so strict it locks out
// real users. Enforced both client- and server-side.
export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .regex(/[a-z]/, 'Password must include a lowercase letter')
  .regex(/[A-Z]/, 'Password must include an uppercase letter')
  .regex(/[0-9]/, 'Password must include a number');

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Password is required'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  });

// --- CRM board ---

// Creates a single unassigned client directly in a stage column. This is
// the ONLY way a client comes into existence outside of
// POST /api/admin/batches/[id]/clients (adding one straight into an
// existing batch) — there is no automatic client or batch creation
// anywhere in the app.
export const createStandaloneClientSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
  publication: z.string().trim().max(200).optional().or(z.literal('')),
  stage: z.nativeEnum(Stage),
});

// A batch is only ever created manually, from clients the admin already
// created and explicitly selects (never typed fresh here) — see
// createStandaloneClientSchema above. The 5-client cap is enforced again
// server-side in the route, not just here.
export const createBatchSchema = z.object({
  clientIds: z.array(z.string().min(1)).max(5, 'A batch can hold at most 5 clients').optional(),
});

// Powers a single PATCH used for both moving a batch to a new stage and
// setting its feature type — both fields optional, at least one expected.
export const updateBatchSchema = z.object({
  stage: z.nativeEnum(Stage).optional(),
  featureType: z.string().trim().min(1, 'Feature type is required').max(120).optional(),
});

export const addClientSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
  publication: z.string().trim().max(200).optional().or(z.literal('')),
});

// All fields optional: this powers a single PATCH used for name/publication
// edits, the link attachment, the mutually-exclusive slot, moving an
// unassigned client between stages, and unassigning a client from its
// batch (batchId: null) independently.
export const updateClientSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  publication: z.string().trim().max(200).optional().or(z.literal('')),
  linkUrl: z.string().trim().url('Enter a valid URL').max(500).optional().or(z.literal('')),
  slot: z.nativeEnum(Slot).optional(),
  stage: z.nativeEnum(Stage).optional(),
  batchId: z.null().optional(),
});

// --- Finance ---

// `entryMonth` is "YYYY-MM" from an <input type="month">, kept as a plain
// string here (validated, not yet converted) so the route handler owns the
// one place that turns it into the stored Date (see routes under
// src/app/api/admin/finance/) — always the 1st of that month, UTC.
const entryMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use a valid month (YYYY-MM)')
  .optional();

export const financeEntrySchema = z.object({
  clientName: z.string().trim().min(1, 'Client name is required').max(200),
  publication: z.string().trim().min(1, 'Publication is required').max(200),
  totalPayment: z.coerce.number().min(0, 'Must be zero or more'),
  totalCost: z.coerce.number().min(0, 'Must be zero or more'),
  entryMonth: entryMonthSchema,
});
