const { PrismaClient } = require('./src/generated/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findFirst({
    where: { 
      OR: [
        { username: 'ranran' },
        { name: { contains: 'Ranran' } }
      ]
    },
    include: {
      role: true
    }
  });

  if (!user) {
    console.log('User ranran not found');
    return;
  }

  console.log('User found:', { id: user.id, username: user.username, role: user.role.name });

  const teacher = await prisma.teacher.findUnique({
    where: { userId: user.id }
  });

  if (teacher) {
    console.log('Teacher profile found:', { id: teacher.id, name: teacher.name });
    const rombelsAsHomeroom = await prisma.rombel.findMany({
      where: { homeroomTeacherId: teacher.id }
    });
    console.log('Rombels as Homeroom:', rombelsAsHomeroom.map(r => ({ id: r.id, name: r.name })));
  } else {
    console.log('No teacher profile found for this userId');
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
