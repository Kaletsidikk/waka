import { PrismaClient, RoleName, UserStatus } from '@prisma/client';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function main() {
  console.log('Seeding EOTC database...');

  // 1. Seed Roles
  const rolesData = [
    { name: RoleName.SUPER_ADMIN, description: 'Full system control' },
    { name: RoleName.SCHOOL_ADMIN, description: 'School management and scheduling' },
    { name: RoleName.TEACHER, description: 'Conduct lessons and view assigned students' },
    { name: RoleName.STUDENT, description: 'Attend lessons and access materials' },
  ];

  for (const r of rolesData) {
    await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description },
      create: r,
    });
  }

  // 2. Seed EOTC Departments
  const departmentsData = [
    { name: 'Zema', description: 'Liturgical chant and sacred music' },
    { name: 'Akuakuam', description: 'Liturgical movement, staff rhythm, and choral coordination' },
    { name: 'Kine', description: 'Sacred poetry and Ge\'ez literature' },
    { name: 'Kidase', description: 'Liturgy and divine service' },
    { name: 'Yekal Timhert', description: 'Oral scripture and theological studies' },
    { name: 'Instruments', description: 'Traditional sacred instruments (Begena, Kebero, Tsenatsil)' },
  ];

  for (const dept of departmentsData) {
    await prisma.department.upsert({
      where: { name: dept.name },
      update: { description: dept.description },
      create: dept,
    });
  }

  // 3. Seed Initial Super Admin (only if not present)
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@eotc-school.org';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMeNow123!';

  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const superAdminRole = await prisma.role.findUniqueOrThrow({
      where: { name: RoleName.SUPER_ADMIN },
    });

    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: hashPassword(adminPassword),
        fullName: 'System Super Administrator',
        status: UserStatus.ACTIVE,
        userRoles: {
          create: {
            roleId: superAdminRole.id,
          },
        },
      },
    });
    console.log(`Created initial Super Admin: ${adminEmail}`);
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
