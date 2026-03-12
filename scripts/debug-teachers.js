
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function debugTeachers() {
  const teachers = await prisma.teacher.findMany({
    include: {
      user: true
    }
  });

  console.log(`Total Teachers in DB: ${teachers.length}`);
  teachers.forEach(t => {
    console.log(`- [${t.id}] Name: "${t.name}" | UserID: ${t.userId || 'NULL'} | User.name: ${t.user?.name || 'N/A'}`);
  });
}

debugTeachers()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
