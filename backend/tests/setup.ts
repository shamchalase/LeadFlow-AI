import { prisma } from '../src/config/database';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_min_32_characters_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_min_32_characters_long';
process.env.ENABLE_REDIS = 'false';
process.env.BILLING_MODE = 'demo';
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

beforeAll(async () => {
  await prisma.$connect();
});

afterEach(async () => {
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.message.deleteMany(),
    prisma.conversationParticipant.deleteMany(),
    prisma.conversation.deleteMany(),
    prisma.emailLog.deleteMany(),
    prisma.whatsAppLog.deleteMany(),
    prisma.task.deleteMany(),
    prisma.leadActivity.deleteMany(),
    prisma.lead.deleteMany(),
    prisma.pipeline.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.subscription.deleteMany(),
    prisma.integration.deleteMany(),
    prisma.invitation.deleteMany(),
    prisma.user.deleteMany(),
    prisma.organization.deleteMany(),
  ]);
});

afterAll(async () => {
  await prisma.$disconnect();
});
