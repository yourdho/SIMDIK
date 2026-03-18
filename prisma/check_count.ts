import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
  const studentCount = await prisma.student.count();
  const userCount = await prisma.user.count();
  const teacherCount = await prisma.teacher.count();
  const roleCount = await prisma.role.count();
  const jabatanCount = await prisma.jabatan.count();
  const rombelCount = await prisma.rombel.count();

  console.log('--- STATS ---');
  console.log('Students:', studentCount);
  console.log('Users:', userCount);
  console.log('Teachers/Staff:', teacherCount);
  console.log('Roles:', roleCount);
  console.log('Jabatan:', jabatanCount);
  console.log('Rombels:', rombelCount);

  console.log('\n--- SAMPLE USERS ---');
  const staff = await prisma.user.findMany({
    where: { username: { in: ['superadmin', 'admin', 'kepsek', 'bendahara'] } },
    include: { role: true, teacher: { include: { jabatan: true } } }
  });
  staff.forEach(u => {
    console.log(`User: ${u.username} | Role: ${u.role.name} | Jabatan: ${u.teacher?.jabatan?.name || 'N/A'}`);
  });
}
run().finally(() => prisma.$disconnect());
