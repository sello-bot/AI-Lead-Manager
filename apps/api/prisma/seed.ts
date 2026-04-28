import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

// Simple password hashing for seed data
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminPasswordHash = hashPassword('Admin123!');
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      passwordHash: adminPasswordHash,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
    },
  });

  console.log('✅ Admin user created:', admin.email);

  // Create sales manager
  const managerPasswordHash = hashPassword('Manager123!');
  const manager = await prisma.user.upsert({
    where: { email: 'manager@example.com' },
    update: {},
    create: {
      email: 'manager@example.com',
      passwordHash: managerPasswordHash,
      firstName: 'Sales',
      lastName: 'Manager',
      role: 'SALES_MANAGER',
    },
  });

  console.log('✅ Sales manager created:', manager.email);

  // Create sales rep
  const repPasswordHash = hashPassword('Rep123!');
  const rep = await prisma.user.upsert({
    where: { email: 'rep@example.com' },
    update: {},
    create: {
      email: 'rep@example.com',
      passwordHash: repPasswordHash,
      firstName: 'Sales',
      lastName: 'Rep',
      role: 'SALES_REP',
    },
  });

  console.log('✅ Sales rep created:', rep.email);

  // Create sample leads
  const sampleLeads = [
    {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@techcorp.com',
      phone: '+1234567890',
      company: 'Tech Corp',
      jobTitle: 'CTO',
      source: 'WEB_FORM',
      status: 'NEW',
      priority: 'HIGH',
    },
    {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@startup.io',
      phone: '+1987654321',
      company: 'Startup.io',
      jobTitle: 'CEO',
      source: 'REFERRAL',
      status: 'CONTACTED',
      priority: 'URGENT',
      assignedToId: rep.id,
    },
    {
      firstName: 'Bob',
      lastName: 'Johnson',
      email: 'bob.j@enterprise.com',
      phone: '+1555666777',
      company: 'Enterprise Co',
      jobTitle: 'VP of Sales',
      source: 'WEB_FORM',
      status: 'QUALIFIED',
      priority: 'HIGH',
      assignedToId: rep.id,
    },
    {
      firstName: 'Alice',
      lastName: 'Williams',
      email: 'alice.w@innovate.com',
      company: 'Innovate Inc',
      jobTitle: 'Marketing Director',
      source: 'API',
      status: 'NEW',
      priority: 'MEDIUM',
    },
    {
      firstName: 'Charlie',
      lastName: 'Brown',
      email: 'charlie@smallbiz.com',
      phone: '+1444555666',
      company: 'Small Business LLC',
      jobTitle: 'Owner',
      source: 'MANUAL',
      status: 'PROPOSAL',
      priority: 'LOW',
      assignedToId: rep.id,
    },
  ];

  for (const leadData of sampleLeads) {
    const lead = await prisma.lead.create({
      data: leadData as any,
    });
    console.log(`✅ Lead created: ${lead.firstName} ${lead.lastName}`);
  }

  // Create tags
  const tags = [
    { name: 'Hot Lead', color: '#ef4444' },
    { name: 'Enterprise', color: '#8b5cf6' },
    { name: 'SMB', color: '#3b82f6' },
    { name: 'Demo Scheduled', color: '#10b981' },
    { name: 'Follow Up', color: '#f59e0b' },
  ];

  for (const tagData of tags) {
    await prisma.tag.create({
      data: tagData,
    });
  }

  console.log('✅ Tags created');

  // Create sample activities
  const leads = await prisma.lead.findMany({ take: 3 });
  
  for (const lead of leads) {
    await prisma.activity.create({
      data: {
        leadId: lead.id,
        userId: rep.id,
        type: 'lead_created',
        description: 'Lead was created',
      },
    });

    if (lead.assignedToId) {
      await prisma.activity.create({
        data: {
          leadId: lead.id,
          userId: rep.id,
          type: 'assignment',
          description: 'Lead assigned to sales rep',
        },
      });
    }
  }

  console.log('✅ Sample activities created');

  // Create API key for testing
  const apiKey = 'lm_test_' + crypto.randomBytes(16).toString('hex');
  await prisma.apiKey.create({
    data: {
      key: apiKey,
      name: 'Test API Key',
      userId: admin.id,
    },
  });

  console.log('✅ Test API key created:', apiKey);

  // Create settings
  await prisma.settings.create({
    data: {
      key: 'notification_settings',
      value: {
        emailEnabled: true,
        slackEnabled: false,
        highValueThreshold: 80,
      },
    },
  });

  console.log('✅ Settings created');

  console.log('');
  console.log('🎉 Seeding complete!');
  console.log('');
  console.log('📝 Test Credentials:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Admin:   admin@example.com / Admin123!');
  console.log('Manager: manager@example.com / Manager123!');
  console.log('Rep:     rep@example.com / Rep123!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');
  console.log('🔑 Test API Key:', apiKey);
  console.log('');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });