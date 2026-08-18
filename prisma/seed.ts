/**
 * Seeds the database with one admin account and two starter batches (5
 * clients each) so the CRM board isn't empty on first load.
 *
 * Run with: npm run db:seed
 * Override the generated admin password via SEED_ADMIN_PASSWORD.
 */
import { PrismaClient, Stage } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const RECEIVED_CLIENTS = [
  { name: 'Priya Nathan', publication: 'Forbes' },
  { name: 'Marcus Webb', publication: 'TechCrunch' },
  { name: 'Elena Torres', publication: 'Fast Company' },
  { name: 'Devon Blake', publication: 'Inc.' },
  { name: 'Amara Odom', publication: 'Business Insider' },
];

const NOT_RECEIVED_CLIENTS = [
  { name: 'Jonah Whitfield', publication: 'Entrepreneur' },
  { name: 'Sana Iqbal', publication: 'Wired' },
  { name: 'Colton Reyes', publication: 'The Verge' },
  { name: 'Lucia Marchetti', publication: 'Bloomberg' },
  { name: 'Theo Andersson', publication: 'Axios' },
];

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe123!';

  const admin = await prisma.user.upsert({
    where: { email: 'admin@vernexpr.com' },
    update: {},
    create: {
      email: 'admin@vernexpr.com',
      name: 'Vernex Admin',
      passwordHash: await bcrypt.hash(adminPassword, 12),
    },
  });

  // Two named team admin accounts — full access, same as the seed admin
  // above (there's no role to branch on in this admin-only tool). Fixed
  // passwords as given by the team, not overridable via env var like the
  // seed admin, since these are specific real accounts.
  await prisma.user.upsert({
    where: { email: 'akram.aslam@vernex.com' },
    update: {},
    create: {
      email: 'akram.aslam@vernex.com',
      name: 'Akram Aslam',
      passwordHash: await bcrypt.hash('akram123', 12),
    },
  });
  await prisma.user.upsert({
    where: { email: 'haad.abbasi@vernex.com' },
    update: {},
    create: {
      email: 'haad.abbasi@vernex.com',
      name: 'Haad Abbasi',
      passwordHash: await bcrypt.hash('haad123', 12),
    },
  });

  const receivedBatch = await prisma.batch.upsert({
    where: { id: 'seed-batch-received' },
    update: {},
    create: {
      id: 'seed-batch-received',
      stage: Stage.QUESTIONNAIRE_RECEIVED,
      position: 0,
      label: 'Batch 1',
      featureType: 'MSN Features',
      clients: {
        create: RECEIVED_CLIENTS.map((c, i) => ({ ...c, position: i })),
      },
    },
  });

  const notReceivedBatch = await prisma.batch.upsert({
    where: { id: 'seed-batch-not-received' },
    update: {},
    create: {
      id: 'seed-batch-not-received',
      stage: Stage.QUESTIONNAIRE_NOT_RECEIVED,
      position: 0,
      label: 'Batch 2',
      featureType: 'MSN Features',
      clients: {
        create: NOT_RECEIVED_CLIENTS.map((c, i) => ({ ...c, position: i })),
      },
    },
  });

  // Spread across several months so the Finance dashboard's bar chart,
  // month selector, and "best month" stat all have something real to show
  // on first load rather than a single flat bar.
  const FINANCE_ENTRIES = [
    { id: 'seed-income-1', clientName: 'Priya Nathan', publication: 'Forbes', totalPayment: 8500, totalCost: 3200, month: 5 },
    { id: 'seed-income-2', clientName: 'Marcus Webb', publication: 'TechCrunch', totalPayment: 6000, totalCost: 2100, month: 5 },
    { id: 'seed-income-3', clientName: 'Elena Torres', publication: 'Fast Company', totalPayment: 7200, totalCost: 2600, month: 6 },
    { id: 'seed-income-4', clientName: 'Devon Blake', publication: 'Inc.', totalPayment: 5400, totalCost: 1800, month: 6 },
    { id: 'seed-income-5', clientName: 'Amara Odom', publication: 'Business Insider', totalPayment: 9800, totalCost: 3100, month: 7 },
    { id: 'seed-income-6', clientName: 'Jonah Whitfield', publication: 'Entrepreneur', totalPayment: 7100, totalCost: 2400, month: 7 },
    { id: 'seed-income-7', clientName: 'Sana Iqbal', publication: 'Wired', totalPayment: 6200, totalCost: 1900, month: 7 },
    { id: 'seed-income-8', clientName: 'Colton Reyes', publication: 'The Verge', totalPayment: 5000, totalCost: 1700, month: 8 },
    { id: 'seed-income-9', clientName: 'Lucia Marchetti', publication: 'Bloomberg', totalPayment: 4600, totalCost: 1500, month: 8 },
  ];
  for (const e of FINANCE_ENTRIES) {
    await prisma.financeEntry.upsert({
      where: { id: e.id },
      update: {},
      create: {
        id: e.id,
        clientName: e.clientName,
        publication: e.publication,
        totalPayment: e.totalPayment,
        totalCost: e.totalCost,
        entryDate: new Date(Date.UTC(2026, e.month - 1, 1)),
      },
    });
  }

  console.log('Seed complete.');
  console.log(`Admin login: admin@vernexpr.com / ${adminPassword}`);
  console.log(`(Admin id: ${admin.id})`);
  console.log(`Batches: ${receivedBatch.id}, ${notReceivedBatch.id}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
