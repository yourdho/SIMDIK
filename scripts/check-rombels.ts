
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkRombels() {
  const rombels = await prisma.rombel.findMany({ take: 10, select: { name: true } });
  console.log('Sample Rombel Names:', rombels);
}

checkRombels()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
