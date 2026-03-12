
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const prisma = new PrismaClient();

async function debug() {
  const teachers = await prisma.teacher.findMany({
    include: { user: true }
  });

  let output = `Total Teachers in DB: ${teachers.length}\n`;
  teachers.forEach(t => {
    output += `- [ID: ${t.id}] teacher.name: "${t.name}" | user.name: "${t.user?.name || 'N/A'}" | username: "${t.user?.username || 'N/A'}"\n`;
  });

  fs.writeFileSync('debug_names.txt', output);
  console.log('Done. Check debug_names.txt');
}

debug()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
